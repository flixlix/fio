export const help = `fio-web: run the web app in Chromium, compare it with a base ref, and give one verdict.

Usage: pnpm fio-web <command> [options]

Commands:
  changed   Run the flows that the diff against --base touches, before and after   (exit 0 Accept, 1 Refuse)
  compare   Run flows on --base and on the working tree and compare
  run       Run flows on the working tree only; any finding refuses
  flows     List the flows

Options:
  --base <ref>         Base to compare with (default origin/main), built in a git worktree under .fio/web/base
  --flows <a,b>        Flows to run (default all; changed picks them from the diff)
  --all                With changed: run every other flow after the affected ones
  --variants <list>    phone-light, phone-dark, desktop-light, desktop-dark (default all)
  --url <url>          Use a running app for the working tree instead of building one
  --no-build           Serve the existing apps/web/dist without rebuilding
  --db                 Start local Postgres (PGlite, pnpm dev:db) per side, sign up a test user, put
                       site_seed on /api/v1, and run the signed-in flows (sign-in, synced)
  --tolerance <ratio>  Share of pixels that may differ before a screen counts as changed (default 0)
  --publish            Upload changed screens to the R2 bucket and print image links
  --out <dir>          Report folder (default .fio/web/runs/<time>)
  --json               Print the whole result as JSON

Refuse when the working tree adds a console error, a failed request, horizontal overflow,
layout shift above 0.1, a serious or critical axe violation, a broken link, or a flow step
that fails. Changed pixels alone do not refuse; they are the evidence.

Env: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and FIO_EVIDENCE_URL (the bucket's
public URL) are needed for --publish; FIO_EVIDENCE_BUCKET defaults to fio-evidence.
FIO_WEB_CHROMIUM sets the Chromium binary (default /opt/pw-browsers/chromium when present).`
