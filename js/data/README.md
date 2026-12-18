# AMO published list data

Each `amo-*-YYYY-data.js` file powers a static medal-list page under `amo/{round}/{year}/`.

| File | Page | Source |
|------|------|--------|
| `amo-preliminary-2026-data.js` | `/amo/preliminary/2026/` | `js/finals-2026-data.js` (248 rows) |
| `amo-finals-2025-data.js` | `/amo/finals/2025/` | Backend `data/amo-finals.json` |
| `amo-finals-2026-data.js` | (lookup export) | Backend `data/amo-finals.json` (all rows) |
| `amo-finals-2026-winners-data.js` | `/amo/finals/2026/` | `data/amo-finals-2026-winners.json` (public winner list) |

## Regenerate Finals lists from the backend

From the site repo root (sibling `backend` folder by default):

```bash
node scripts/build-amo-list-data.mjs
node scripts/build-amo-list-data.mjs --backend /path/to/backend
```

This does **not** change `amo-finals.json` or `amo-preliminary.json` in the backend. It only exports JSON rows into compact JS arrays for the site.

## Adding 2027 or later

1. Append the year in `js/amo-editions.js`.
2. Add backend Finals rows with `year: 2027`, run the build script.
3. Copy `amo/finals/2026/index.html` to `amo/finals/2027/`, update copy and `AMO_LIST_PAGE.dataVar`.
4. Add a nav submenu link on each page template (or rerun the page generator).

Row shape: `[categoryCode, awardCode, rank, fullName, school, grade, country, score, finalistFlag]`  
Category codes: `NK`, `OK`, `NS`, `OS`. Award codes: `G`, `S`, `B`, `H`, `P`.