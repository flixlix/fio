# 0013: Every version keeps the whole site document

Status: Accepted, 2026-12-26

## Context

Members want to see what changed in a home, when and by whom, and go back to an earlier point. [0002](0002-site-document-and-op-log.md) expected to rebuild old versions by replaying ops. That doesn't work: iPhones and imports save whole sites, which are logged without ops, and an op type that is later removed can no longer be replayed.

## Decision

- Each `site_ops` row also stores `doc`, the site after that version. Versions saved before this change have none, except the last one, which the next write fills in.
- The history compares two stored documents and describes the difference in plain words (`describeChanges`). It never reads ops.
- Versions one member saves with gaps of up to 10 minutes are one entry. Saves that change nothing are left out.
- Going back writes the old document as a new version with `restored_from`, so it can be undone the same way.
- History is kept until the site is deleted. When someone deletes their account, their entries stay without a name.

## Consequences

- Any client can take part, including ones that only save whole sites.
- `parseSite` must keep accepting documents stored earlier, or upgrade them.
- Each version costs one compressed copy of the document. If that grows too large, old documents can be thinned out without losing the current site.
