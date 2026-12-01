---
name: design-contract-migrate
description: >
  Plans the content migration after the Figma design-system library changes: what changed between contract
  versions (renamed or removed variants, tightened rules), which pages fell out of contract, which can be
  fixed automatically and which need an author. Plans only; writes nothing.
  Use when the user says: "what broke after the library update", "which pages use the old hero variant",
  "plan the migration to the new design system version", "how many pages are out of contract".
  Out of scope: checking one page → design-contract-check-page; applying a single change →
  design-contract-edit-page; general usage questions → design-contract-explain.
metadata:
  version: "0.1.0"
  lifecycle: experimental
  author: design-contract
  dependencies:
    tools:
      - ds_migrate
---

# Plan a design-system migration

Plans only, and writes nothing. Each page patch is applied separately, by an author or reviewer, through
`design-contract-edit-page` and EW's review.

## Tools
- `ds_migrate { site, limit }` (Design Contract MCP server). Diffs the previous contract version against
  the current one, then plans per-page patches. Returns:
  - `diff.changes[]`: `kind` (rename, removal, tightening, additive), `summary`, `breaking`.
  - `diff.migrationMap`: old class → new class, and `auto`.
  - `pagesScanned`, `outOfContract`, `autoResolvable`, `needsReview`.
  - `batch[]`: each page's `path`, `patches` (`beforeClass` → `afterClass`, `auto`), `resolves`, and
    `residual` (findings a class patch can't fix, such as a title now too long).
- Do NOT apply patches here.

## When NOT to use
- "Fix this one page" → `design-contract-edit-page`.
- "How is X used today?" → `design-contract-explain`.

## Workflow
1. **Site.** The EW site name from context; ask once if missing.
2. Call `ds_migrate` with `limit: 25`.
3. **Summarise the change**: each `diff.changes` entry in one line, breaking ones first.
4. **Size the work**: out of contract, fixable automatically (renames), and needs an author (removals,
   tightened content rules), from the counts.
5. **List the batch**: pages needing an author first, with their `residual` findings. Then the automatic
   ones as a count, with up to 10 example paths.
6. Offer to start on a page through `design-contract-edit-page`. Never claim pages were migrated.

## Error handling
| Condition | Action |
|---|---|
| "No previous contract version to diff against" | The server was deployed without the previous contract. Say a migration plan needs the earlier version to be deployed alongside the current one; stop. |
| `outOfContract` is 0 | Say the library change needs no content migration, and list the changes. |
| 401 / 403 | The Design Contract connection's key is wrong. Stop and tell the user. |

## Guardrails
- Read-only. One `ds_migrate` call per turn (it scans the whole site snapshot).
- A class rename is "automatic" only where `auto` is true. Content rules (`residual`) always need a person.

## Output format
"Library 1.0.0 → 1.1.0: 2 renames, 1 tightened rule. 214 pages out of contract: 190 automatic, 24 need an
author." Then the needs-author table (path, finding), at most 25 rows. No closing summary.
