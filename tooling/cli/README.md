# @workspace/fio-cli (`fio`)

Read and change fio sites from the command line, without a browser. Every command goes through `@workspace/core` (`applyOps`, `opsSchema`, `searchSite`, `siteIssues`, the repositories), so the CLI behaves exactly like the app.

Run it from the repo root:

```sh
pnpm fio <command> [arguments] [--json] [--target <spec>]
pnpm -w fio ...                       # from any subfolder
tooling/cli/bin/fio ...               # without pnpm
```

`pnpm` echoes the command on stderr; stdout carries only the CLI's output, so `pnpm fio ... --json | jq` works.

`pnpm fio --help` and `pnpm fio <command> --help` describe every command, option and exit code. That help is the reference; this page is the overview.

## Commands

| Command                              | What it does                                                                     |
| ------------------------------------ | -------------------------------------------------------------------------------- |
| `list`                               | Sites in the target, newest first                                                |
| `show <site>`                        | Floors, rooms, panel rows, ports and issue counts                                |
| `create <name>`                      | Empty site with one panel and one cabinet (`--no-panel`, `--no-cabinet`, `--id`) |
| `seed`                               | Save core's example site (`site_seed`), or `--scenario <file>`                   |
| `import <file\|->` / `export <site>` | `{ "format": "fio.site", "site": … }` files and bare sites                       |
| `remove <site>`                      | Delete a site (asks for `--yes` only in a terminal)                              |
| `apply <site> [ops\|-]`              | Apply ops validated with `opsSchema` (`--file`, `--dry-run`, `--mutation-id`)    |
| `propose <site> <text>`              | Mock AI editor: sentence → ops (`--apply`)                                       |
| `which <site> <query>`               | Which breaker feeds a room, light, socket or appliance                           |
| `port <site> <n>`                    | Where a patch port leads                                                         |
| `search <site> <query>`              | Strict search over switches and ports (`--loose`)                                |
| `ask <site> <question>`              | The assistant's answer (deterministic mock)                                      |
| `validate [<site>]`                  | `siteIssues`; `--file` checks a file, `--strict` fails on warnings               |
| `schema <ops\|site\|scenario>`       | JSON Schema; `schema ops` lists each op type and its fields                      |
| `storage <site...\|all>`             | localStorage entries that load sites into the web app                            |

`<site>` is an id, a name (case-insensitive) or `last` (most recently updated).

## Output and exit codes

Text output is plain (no colours, no prompts unless stdin is a terminal). With `--json` every command prints one object:

```json
{ "ok": true, "command": "which", "exitCode": 0, "data": { … } }
{ "ok": false, "command": "apply", "exitCode": 4, "error": { "code": "invalid", "message": "…", "details": ["0.panelId: …"] } }
```

| Exit | Meaning                                                                                    |
| ---- | ------------------------------------------------------------------------------------------ |
| 0    | ok                                                                                         |
| 1    | ran, but the answer is a failure (validate found errors, remove not confirmed, HTTP error) |
| 2    | usage: unknown command or option, wrong number of arguments                                |
| 3    | site, port or search result not found                                                      |
| 4    | invalid input: ops, scenario or site file does not match its schema                        |
| 5    | conflict: ops do not apply to the current site                                             |
| 6    | target unreachable (HTTP)                                                                  |

## Targets

One `SiteRepository` interface, several backends, picked with `--target` or `FIO_TARGET`:

- `file` (default): JSON files in `.fio/state/` at the repo root (gitignored; `FIO_STATE_DIR` moves it). Built with core's `createRepository` over a file `SiteStore`, so versions, conflicts and `clientMutationId` work as in the app.
- `file:<dir>`: a file store somewhere else, e.g. a temp dir per test.
- `memory`: core's memory repository; lives for one process (useful from code, see below).
- `http://host:port`: a running app's REST API under `/api/v1` (`GET/PUT/DELETE /sites/:id`, `GET /sites`, `POST /sites/:id/ops` answering 409 with `{ conflict }`). `FIO_TOKEN` is sent as a bearer token. The API is still being built (ADR 0004); `src/http-target.ts` follows that plan and will be adjusted when the endpoints land.
- The browser: `fio storage <site>` prints the localStorage keys core's localStorage repository writes (`fio:sites`, `fio:site:<id>`). The web probe sets them before the page loads.

`--now <iso>` (or `FIO_NOW`) fixes the clock for writes, so `updatedAt` is stable in screenshots and snapshots.

## Scenarios

A scenario describes a home by name instead of ids, in YAML or JSON. Ids are derived from names (`room_kitchen`, `sw_f1`, `thing_f1-fridge`), so the same scenario always gives the same site. Example: [`scenarios/small-flat.yaml`](scenarios/small-flat.yaml).

```yaml
name: Small flat
floors:
  - name: Flat
    rooms: [Hall, Kitchen]
panels:
  - name: Flat panel
    rows:
      - - FI1
        - code: F1
          label: Kitchen sockets
          fedBy: FI1
          things:
            - { name: Counter sockets, kind: socket, room: Kitchen }
        - F2-F4
cabinets:
  - portCount: 8
    ports:
      - { n: 1, room: Kitchen, jack: Wall, device: Fridge screen, poe: true }
```

Each panel row is a list of switches: a code string (`"F2-F4"` expands like the editor's bulk entry) or an object with `code`, `type`, `rating`, `label`, `slots`, `fedBy` (code of the switch that feeds it, same panel first) and `things`. `fio schema scenario` prints the full schema. Unknown rooms or switches fail with exit 4 and a list of what is wrong.

## Verify my change

```sh
export FIO_STATE_DIR=$(mktemp -d)                       # isolated state
pnpm fio seed --scenario tooling/cli/scenarios/small-flat.yaml
pnpm fio apply last '{"type":"thing.add","panelId":"panel_flat-panel","switchId":"sw_f6","things":[{"id":"thing_oven","name":"Oven","kind":"appliance","roomId":"room_kitchen"}]}'
pnpm fio which last oven --json                         # did the change land where the viewer will look?
pnpm fio validate last --strict                         # no new issues
pnpm fio storage last > /tmp/storage.json               # load the same state into the browser
```

For an op you are unsure about, run it with `--dry-run` first; a conflict exits 5 and nothing is saved.

## Use from code

```ts
import {
  loadScenario,
  localStorageSnapshot,
  openTarget,
} from "@workspace/fio-cli"
```

`main(argv, io)` runs a command with an injected `Io`, which is how the tests drive the CLI. `src/testing.ts` has the harness and `src/fake-api.ts` a minimal `/api/v1` server for HTTP target tests.

## Tests

```sh
pnpm --filter @workspace/fio-cli test
```
