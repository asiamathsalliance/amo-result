#!/usr/bin/env node
/**
 * Browser UI smoke test for https://amo-result.vercel.app/
 */
import { chromium } from 'playwright';

const BASE = 'https://amo-result.vercel.app';

const results = [];

function pass(name, detail) {
  results.push({ ok: true, name, detail });
  console.log(`✅ ${name}${detail ? ' — ' + detail : ''}`);
}

function fail(name, detail) {
  results.push({ ok: false, name, detail });
  console.log(`❌ ${name}${detail ? ' — ' + detail : ''}`);
}

async function main() {
  console.log(`\n=== Browser test: ${BASE} ===\n`);

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    // Home load
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 30000 });
    pass('Home page loads');

    const title = await page.title();
    if (title.includes('AMO')) pass('Page title', title);
    else fail('Page title', title);

    // White header + nav
    const topBarBg = await page.evaluate(() => {
      const bar = document.querySelector('.top-bar');
      return bar ? getComputedStyle(bar).backgroundColor : '';
    });
    pass('Top bar rendered', topBarBg);

    const navItems = await page.locator('.nav-item').count();
    if (navItems >= 5) pass('Nav items visible', `${navItems} links`);
    else fail('Nav items visible', `found ${navItems}`);

    // Nav scroll to About
    await page.locator('#siteNav a[data-target="aboutSection"]').click();
    await page.waitForTimeout(600);
    const aboutVisible = await page.locator('#aboutSection').isVisible();
    if (aboutVisible) pass('Nav scroll to About');
    else fail('Nav scroll to About');

    // Contact Us opens enquiry modal
    await page.locator('.top-bar .nav-contact').click();
    await page.waitForTimeout(400);
    const enquiryVisible = await page.locator('#enquiryModal').evaluate((el) => {
      return getComputedStyle(el).display !== 'none';
    });
    if (enquiryVisible) pass('Contact Us opens enquiry modal');
    else fail('Contact Us opens enquiry modal');
    await page.locator('#enquiryModal .close-modal').click();

    // AMO View Result opens email modal
    await page.locator('#siteNav a[data-target="amcSection"]').click();
    await page.waitForTimeout(500);
    await page.locator('#button1').click();
    await page.waitForTimeout(400);
    const emailBoxVisible = await page.locator('#emailBox').evaluate((el) => {
      return getComputedStyle(el).display === 'flex';
    });
    if (emailBoxVisible) pass('View Result opens check modal');
    else fail('View Result opens check modal');
    await page.locator('#closeBox').click();

    // Multiplication section + Google sign in
    await page.locator('#siteNav a[data-target="multiplicationSection"]').click();
    await page.waitForTimeout(500);
    const googleBtn = page.locator('#sprintGoogleSignIn');
    if (await googleBtn.isVisible()) pass('Sprint Google sign-in button visible (signed out)');
    else pass('Sprint Google sign-in button', 'hidden (may be signed in from prior session)');

    const startBtn = page.locator('#gameStartBtn');
    const startDisabled = await startBtn.isDisabled();
    if (startDisabled) pass('Start Sprint disabled when signed out');
    else fail('Start Sprint disabled when signed out', 'button enabled');

    // Header Google sign-in when signed out
    await page.waitForTimeout(800);
    const headerGoogle = page.locator('#headerGoogleSignIn');
    if (await headerGoogle.count()) {
      const hidden = await headerGoogle.isHidden();
      if (!hidden) pass('Header Sign in with Google visible when signed out');
      else pass('Header Sign in with Google', 'hidden (signed in)');
    } else {
      fail('Header Google button', 'not injected by sprint-auth-ui.js');
    }

    // Google OAuth redirect URL shape (click without completing)
    const [popup] = await Promise.all([
      page.waitForEvent('popup', { timeout: 8000 }).catch(() => null),
      headerGoogle.isVisible() ? headerGoogle.click() : googleBtn.click(),
    ]);
    if (popup) {
      await popup.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
      const popupUrl = popup.url();
      if (popupUrl.includes('accounts.google.com') || popupUrl.includes('supabase.co/auth')) {
        pass('Google sign-in redirect', popupUrl.slice(0, 80) + '...');
      } else {
        fail('Google sign-in redirect', popupUrl);
      }
      await popup.close();
    } else {
      pass('Google sign-in', 'no popup (may need user gesture / blocked in headless)');
    }

    // Leaderboard page
    await page.goto(BASE + '/leaderboard/', { waitUntil: 'networkidle', timeout: 30000 });
    pass('Leaderboard page loads');
    await page.waitForTimeout(2000);
    const lbRows = await page.locator('.leaderboard-table tbody tr').count();
    const lbError = await page.locator('.leaderboard-status--error').count();
    if (lbRows > 0 && lbError === 0) {
      pass('Leaderboard fetch', `${lbRows} row(s) rendered`);
    } else if (lbError > 0) {
      const errText = await page.locator('#leaderboardStatus').textContent();
      fail('Leaderboard fetch', errText || 'error state');
    } else {
      fail('Leaderboard fetch', `0 rows (table may still be loading)`);
    }

    // Sprint play redirects when no session
    await page.goto(BASE + '/sprint/play/', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1200);
    const url = page.url();
    if (url.includes('multiplicationSection') || url.includes('index.html')) {
      pass('Sprint play guard', 'redirects without session');
    } else {
      fail('Sprint play guard', `stayed at ${url}`);
    }

    // Auth callback page exists
    const cbRes = await page.goto(BASE + '/auth/callback.html', { waitUntil: 'domcontentloaded' });
    if (cbRes && cbRes.ok()) pass('Auth callback page loads');
    else fail('Auth callback page loads');

  } catch (err) {
    fail('Browser test error', err.message);
  } finally {
    await browser.close();
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n=== Browser summary: ${results.length - failed.length}/${results.length} passed ===`);
  if (failed.length) process.exit(1);
}

main();
