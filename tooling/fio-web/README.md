# @workspace/fio-web (`fio-web`)

Runs the web app in Chromium before and after your change and ends in one verdict.

```sh
pnpm fio-web changed --base origin/main --publish
```

```
fio-web: 3 changed file(s) → viewer, find-breaker, crawl
**fio-web: Accept** · `main@06b1f32..feat/x@14180bb`

| | Before | After |
| --- | --- | --- |
| phone /s/site_seed/panel | ![](…before.png) | ![](…after.png) |
| desktop dark /s/site_seed/panel | ![](…) | ![](…) |

console 0 · requests 0 · overflow 0 · layout shift 0 · a11y 0 · links 0 · 78 screens unchanged
```

Exit 0 is **Accept**, 1 is **Refuse**, 2 means fio-web itself failed. Paste the block into the PR.

## Commands

|           |                                                                 |
| --------- | --------------------------------------------------------------- |
| `changed` | flows the diff touches, base vs working tree                    |
| `compare` | chosen flows (`--flows a,b`, default all), base vs working tree |
| `run`     | working tree only; any finding refuses                          |
| `flows`   | list flows                                                      |

`pnpm fio-web --help` has every option.

## Signed in (`--db`)

```sh
pnpm fio-web changed --base origin/main --db
```

Each side gets its own local Postgres (PGlite via `pnpm dev:db`, data under the run folder), the app runs with `DATABASE_URL`, `BETTER_AUTH_*` and email+password sign-in, a test account `fio-web@fio.test` is signed up and `site_seed` is created through `POST /api/v1/sites`. Without `--db` the `sign-in` and `synced` flows are skipped.

## Refuse

Only what the working tree adds:

|              |                                            |
| ------------ | ------------------------------------------ |
| console      | `console.error` or uncaught error          |
| requests     | failed request or status ≥ 400             |
| overflow     | page wider than the viewport               |
| layout shift | CLS > 0.1                                  |
| a11y         | serious or critical axe rule (WCAG 2 A/AA) |
| links        | same-origin link answering ≥ 400           |
| flows        | a step that fails (selector gone, timeout) |

Changed pixels never refuse; they are the evidence. The report shows the two screens that changed most and folds the rest into a collapsed `<details>`.

## How

```
origin/main ─ git worktree (.fio/web/base/<sha>) ─ build ─ vp preview ─┐
working tree ───────────────────────────────────── build ─ vp preview ─┤
                                                                         ├─ fio storage site_seed → localStorage
   flows × phone/desktop × light/dark ─ screenshot + probes ─────────────┘
   pixelmatch (tolerance 0) → report in .fio/web/runs/<time>/{index.html,report.md,summary.json}
   --publish → main 1–2 pairs, 2x, cropped to the change → orphan branch `evidence/<branch>`
```

Screens are deterministic (fixed clock, seeded state, reduced motion), so unchanged screens match pixel for pixel.

## Flows

| flow         | screens                                                     |
| ------------ | ----------------------------------------------------------- |
| home         | `/`                                                         |
| manage-sites | `/` → right-click a site → rename it from its menu → delete |
| viewer       | site, panel, `/b/F7`, `/r/kitchen`                          |
| example-home | `/s/demo`, the landing page's example                       |
| find-breaker | search "dishwasher" → open F2                               |
| setup        | name, size, presets, pick a switch → ready page             |
| sign-in      | `/sign-in` → email + password → "Synced as" (`--db`)        |
| synced       | signed in: viewer and editor from `/api/v1` (`--db`)        |
| panel-list   | `/panel?view=list`                                          |
| edit-panel   | panel → Edit panel → rename F11 → pick what FI1 feeds       |
| edit-labels  | panel → Edit labels → rename F11 → Capitalize → save        |
| labels       | editor → Data → measure a row → Download labels             |
| backup       | Settings: download a backup → restore it → delete question  |
| label-link   | signed in: download twice, one share link → stop (`--db`)   |
| crawl        | every same-origin link from `/` (phone, light)              |

Flows live in `src/flows.ts` and use roles and labels only. `src/changed.ts` maps paths to flows; `packages/ui`, `packages/core`, styles and the lockfile run everything.

## Chromium

`FIO_WEB_CHROMIUM=/path/to/chrome`, else `/opt/pw-browsers/chromium` when present, else Playwright's own (`npx playwright@1.63.0 install chromium` on a Mac).
