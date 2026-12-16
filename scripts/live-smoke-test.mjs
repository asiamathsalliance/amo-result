#!/usr/bin/env node
/**
 * Live smoke test for https://amo-result.vercel.app/
 */
const BASE = 'https://amo-result.vercel.app';
const SUPABASE_URL = 'https://jfabsdvuzdyfwzxfnoem.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpmYWJzZHZ1emR5Znd6eGZub2VtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQwODQxMDEsImV4cCI6MjA5OTY2MDEwMX0.HRd0irSWPO12ACGYjFcQNZjHo26EywsgEt8X2qL2pBA';

const pages = [
  '/',
  '/index.html',
  '/leaderboard/',
  '/sprint/play/',
  '/auth/callback.html',
  '/css/styles.css',
  '/js/main.js',
  '/js/home-nav.js',
  '/js/sprint-play.js',
  '/js/sprint-utils.js',
  '/js/supabase-config.js',
  '/js/supabase-auth.js',
  '/js/sprint-auth-ui.js',
];

const results = [];

function pass(name, detail) {
  results.push({ name, ok: true, detail });
  console.log(`✅ ${name}${detail ? ' — ' + detail : ''}`);
}

function fail(name, detail) {
  results.push({ name, ok: false, detail });
  console.log(`❌ ${name}${detail ? ' — ' + detail : ''}`);
}

async function checkUrl(path) {
  const url = BASE + path;
  try {
    const res = await fetch(url, { redirect: 'follow' });
    const text = await res.text();
    if (!res.ok) {
      fail(`GET ${path}`, `HTTP ${res.status}`);
      return null;
    }
    pass(`GET ${path}`, `HTTP ${res.status}, ${text.length} bytes`);
    return text;
  } catch (err) {
    fail(`GET ${path}`, err.message);
    return null;
  }
}

async function supabaseGet(table, query) {
  const url = `${SUPABASE_URL}/rest/v1/${table}?${query}`;
  const res = await fetch(url, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      Accept: 'application/json',
    },
  });
  const text = await res.text();
  return { ok: res.ok, status: res.status, text };
}

async function supabaseRpc(name) {
  const url = `${SUPABASE_URL}/rest/v1/rpc/${name}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: '{}',
  });
  const text = await res.text();
  return { ok: res.ok, status: res.status, text };
}

async function main() {
  console.log(`\n=== Live smoke test: ${BASE} ===\n`);

  // 1. Static pages & assets
  console.log('--- Pages & assets ---');
  const homeHtml = await checkUrl('/');
  for (const p of pages.slice(1)) {
    await checkUrl(p);
  }

  if (homeHtml) {
    const checks = [
      ['home-nav.js', homeHtml.includes('home-nav.js')],
      ['sprint-auth-ui.js', homeHtml.includes('sprint-auth-ui.js')],
      ['supabase-config.js', homeHtml.includes('supabase-config.js')],
      ['Multiplication Sprint section', homeHtml.includes('multiplicationSection')],
      ['Sign in with Google button', homeHtml.includes('sprintGoogleSignIn')],
      ['white top-bar styles linked', homeHtml.includes('css/styles.css')],
    ];
    for (const [label, ok] of checks) {
      ok ? pass(`Home HTML: ${label}`) : fail(`Home HTML: ${label}`, 'missing');
    }
  }

  // 2. Supabase connectivity
  console.log('\n--- Supabase API ---');

  const lb = await supabaseGet(
    'sprint_leaderboard',
    'select=alias,score,correct_count,created_at,user_id&order=correct_count.desc&limit=5'
  );
  if (lb.ok) {
    try {
      const rows = JSON.parse(lb.text);
      pass('Leaderboard SELECT', `${rows.length} row(s) returned`);
      if (rows.length) {
        console.log('   sample:', JSON.stringify(rows[0]));
      }
    } catch (e) {
      fail('Leaderboard SELECT', 'invalid JSON');
    }
  } else {
    fail('Leaderboard SELECT', `HTTP ${lb.status}: ${lb.text.slice(0, 120)}`);
  }

  const profiles = await supabaseGet(
    'multiplication_profiles',
    'select=id,username,country,grade&limit=3'
  );
  if (profiles.ok) {
    try {
      const rows = JSON.parse(profiles.text);
      pass('multiplication_profiles SELECT', `${rows.length} profile(s) readable`);
    } catch (e) {
      fail('multiplication_profiles SELECT', 'invalid JSON');
    }
  } else if (profiles.status === 401 || profiles.status === 403) {
    fail('multiplication_profiles SELECT', `HTTP ${profiles.status} — RLS may block anon read (expected if no public policy)`);
  } else {
    fail('multiplication_profiles SELECT', `HTTP ${profiles.status}: ${profiles.text.slice(0, 120)}`);
  }

  // Auth health endpoint
  try {
    const authHealth = await fetch(`${SUPABASE_URL}/auth/v1/health`, {
      headers: { apikey: SUPABASE_ANON_KEY },
    });
    if (authHealth.ok) {
      pass('Supabase Auth health', `HTTP ${authHealth.status}`);
    } else {
      fail('Supabase Auth health', `HTTP ${authHealth.status}`);
    }
  } catch (err) {
    fail('Supabase Auth health', err.message);
  }

  // Google provider settings (public info)
  try {
    const settings = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_ANON_KEY },
    });
    if (settings.ok) {
      const data = await settings.json();
      const googleEnabled = data.external && data.external.google;
      if (googleEnabled) {
        pass('Google OAuth provider', 'enabled in Supabase');
      } else {
        fail('Google OAuth provider', 'not enabled in Supabase settings');
      }
    } else {
      fail('Supabase auth settings', `HTTP ${settings.status}`);
    }
  } catch (err) {
    fail('Supabase auth settings', err.message);
  }

  // 3. Leaderboard page content
  console.log('\n--- Leaderboard page ---');
  const lbHtml = await fetch(BASE + '/leaderboard/').then((r) => r.text());
  if (lbHtml.includes('sprint-leaderboard.js')) {
    pass('Leaderboard page scripts');
  } else {
    fail('Leaderboard page scripts', 'sprint-leaderboard.js missing');
  }

  // 4. Sprint play guard
  console.log('\n--- Sprint play page ---');
  const playHtml = await fetch(BASE + '/sprint/play/').then((r) => r.text());
  if (playHtml.includes('sprint-play.js') && playHtml.includes('sprintCountdown')) {
    pass('Sprint play page assets');
  } else {
    fail('Sprint play page assets', 'missing expected scripts/markup');
  }

  // 5. Backend AMO result API (optional)
  console.log('\n--- AMO result backend ---');
  try {
    const health = await fetch('https://competition-backend-1-zd68.onrender.com/health', {
      signal: AbortSignal.timeout(8000),
    });
    if (health.ok) {
      pass('AMO backend health', `HTTP ${health.status}`);
    } else {
      fail('AMO backend health', `HTTP ${health.status}`);
    }
  } catch (err) {
    fail('AMO backend health', err.message + ' (Render cold start possible)');
  }

  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok);
  console.log(`\n=== Summary: ${passed}/${results.length} passed ===`);
  if (failed.length) {
    console.log('\nFailures:');
    failed.forEach((f) => console.log(`  - ${f.name}: ${f.detail || ''}`));
    process.exit(1);
  }
}

main();
