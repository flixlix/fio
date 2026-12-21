# Changesets

Each pull request that changes what people see in fio adds a changeset:

```sh
pnpm changeset
```

Pick `web`, choose the bump, and write one line for the changelog. Internal `@workspace/*` packages are not versioned.

On `main`, the Release workflow keeps a `chore: version packages` pull request open. Merging it bumps `apps/web/package.json` and writes `apps/web/CHANGELOG.md`. Nothing is published to npm.
