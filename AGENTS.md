# fio

Read a linked doc only when the task touches it.

## Where code goes

- `packages/core`: the domain model and `applyOps`. No React, no UI. Put logic here so it is tested.
- `packages/ui`: generic components. Knows nothing about fio.
- `packages/illustrations`: every drawing, for web, landing and iOS.
- `packages/api`, `auth`, `db`, `client`, `photo`, `translate`, `print`: server routes, sign-in, Postgres, sync client, panel photos, label translation, PDF labels.
- `apps/web`: routes and screens. `apps/ios`: the iOS app, with `FioKit` for its logic.
- `tooling`: the `fio` CLI, `fio-web` screenshots and flows, lint rules.

## Done means

- `pnpm check` and `pnpm test` pass. Lint enforces the code rules; don't restate them.
- Web or UI changes: run `pnpm fio-web changed --base origin/main --publish`.
- PRs and commits: [.claude/skills/pr/SKILL.md](.claude/skills/pr/SKILL.md). Conventional Commits, merge commits only, no AI attribution.
- User-visible changes add a changeset: [.changeset/README.md](.changeset/README.md).

## Docs

- Setup, bindings, deploy: [README.md](README.md)
- Decisions: [docs/adr/README.md](docs/adr/README.md)
- Words for things in fio: [GLOSSARY.md](GLOSSARY.md)
- Domain and op fixtures: [packages/core/README.md](packages/core/README.md)
- iOS: [apps/ios/README.md](apps/ios/README.md)
- CLI: [tooling/cli/README.md](tooling/cli/README.md), screenshots: [tooling/fio-web/README.md](tooling/fio-web/README.md)
