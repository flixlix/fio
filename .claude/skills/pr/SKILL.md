---
name: pr
description: Write or update a fio pull request, and verify web changes with fio-web first. Use when opening a PR, editing its body, or wrapping up a session's work.
---

# PR

## 1. Verify last

When the diff reaches `apps/web` or `packages/ui`, run this after your final commit:

```bash
pnpm fio-web changed --base origin/main --publish
```

- **Refuse**: fix the cause and run it again. Never open or update a PR on a Refuse.
- **Accept**: paste the evidence block it prints, as printed. It shows the one or two screens that changed most, cropped to the change, and lists the other changed screens by name. Images go to the R2 bucket `fio-evidence`, so `--publish` needs `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`.

For any other change, the evidence is the test or command that failed before and passes now.

## 2. Names

The PR title and every commit message use Conventional Commits: `type(scope): subject`, where type is one of feat, fix, perf, refactor, style, test, docs, build, ci, chore, revert. The `.vite-hooks/commit-msg` hook (installed by `pnpm install`) and the Names workflow reject anything else. The merge commit takes the PR title.

## 3. Body

```markdown
## Summary

<one visual: diff sketch, call tree, component tree, file tree or mermaid>

## Evidence

**fio-web: Accept** · `main@1a2b3c4..feat@5d6e7f8`

|            | Before   | After    |
| ---------- | -------- | -------- |
| phone /s/x | ![](...) | ![](...) |

Also changed (3 screens): desktop /s/x, phone dark /s/x, desktop dark /s/x

console 0 · requests 0 · overflow 0 · layout shift 0 · a11y 0 · 14 screens unchanged

## Merge danger

**Door:** two-way
**Blast radius:** viewer: breaker list on phones
```

## Summary visuals

Choose the smallest one that makes the thing:

```diff
 <SitePage>
   <BreakerList>
+    <FeedsBadge />
```

```diff
 applyOps
   validate
+  checkVersion
   persist
```

```text
packages/db/
├── schema.ts      tables
└── store.ts       versioned writes
```

## Rules

- No preamble. Drop any sentence that a visual already says.
- Evidence shows only the screens that changed; give the unchanged ones as a count.
- At most two before/after pairs: the main change. Other changed screens are named, not shown.
- One-way doors are migrations, data deletes, public URLs, auth and anything already shipped. Name it and say why.
- Use the domain words from GLOSSARY.md: site, panel, switch, breaker, RCD, thing, cabinet, port, share link.
