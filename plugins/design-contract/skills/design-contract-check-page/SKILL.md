---
name: design-contract-check-page
description: >
  Checks an Experience Workspace (EDS) page against the site's Figma design system and says whether it can
  be published, what breaks the rules, why each rule exists, and who should fix it.
  Use when the user says: "check /community against the design system", "is this page ready to publish",
  "what's wrong with this page's design", "why is publishing blocked", "audit the blocks on /adventures".
  Out of scope: making or proposing changes → use design-contract-edit-page; building a page from a Figma
  comp → design-contract-figma-to-page; a picture of a design → design-contract-review-comp; what a block or rule is, or how a component is used across the
  site → design-contract-explain.
metadata:
  version: "0.1.0"
  lifecycle: experimental
  author: design-contract
  dependencies:
    tools:
      - ds_validate
      - ds_describe
---

# Check a page against the design system

Read-only. Validates one page with the Design Contract MCP server and reports the verdict in the design
system's own words. Never claim a page can be published unless `gate.canPublish` is true in this turn's
tool result.

## Tools
- `ds_validate` (Design Contract MCP server). Pass `site` and either `path` (for example `/community`) or
  `html`. With `path`, the server fetches the page's last **published** version (`<path>.plain.html`).
- `ds_describe` (same server), only to translate block and part names for the author.
- Do NOT edit, publish or preview anything. Do NOT judge design rules yourself: every finding must come
  from `ds_validate`.

## When NOT to use
- "Fix it", "add a block", "change the hero" → `design-contract-edit-page`.
- "Turn this Figma frame into a page" → `design-contract-figma-to-page`.
- "What variants does Cards have?", "Where is Tabs used?" → `design-contract-explain`.

## Workflow
1. **Site.** Use the EW site name from the conversation or page context (for example `masterclass-demo`).
   If there is none, ask once; if the user doesn't know, use `wknd`.
2. **Which version.** If you already have the page's current draft HTML from the content tools in this
   conversation, pass it as `html` (drafts include unpublished edits). Otherwise pass `path`, and tell the
   user you checked the last published version.
3. **Validate.** Call `ds_validate` once. Read `gate.canPublish`, `gate.blocking`, `score` and `violations`.
4. **Group the findings** by block: `target.blockIndex` and the block named in `message`. Within a block,
   order by severity: must, then should, then may. Merge repeats of the same `ruleId` on one block into one
   line with a count (for example "6 FAQ items have no question").
5. **Explain each group** with the rule's `rationale`, quoted as the designer wrote it. It is the reason
   authors accept the rule, so never paraphrase it into something weaker.
6. **Route.** `routeTo` (or `owner` for code rules, where `source` is `code`) says who fixes it:
   `author`, `merchandising` (catalog-owned commerce blocks: authors can't fix these in the page) or a
   developer team. Say so when it isn't the author.
7. **Offer the next step.** If the user wants it fixed, hand over to `design-contract-edit-page`.

## Error handling
| Condition | Action |
|---|---|
| Tool error "No design contract for site" | Say which sites are known (the error lists them) and ask which one. |
| `404 fetching …plain.html` | The page isn't published at that path. Check the path, or ask for the draft HTML. |
| 401 / 403 from the MCP server | The Design Contract connection's API key is missing or wrong. Tell the user to check the integration; stop. |
| 5xx or timeout | Retry once. Then report that the design-system check is unavailable; don't guess a verdict. |
| No violations | Say it passes, with the score. One sentence. |

## Guardrails
- Read-only. At most 2 `ds_validate` calls and 1 `ds_describe` call per turn.
- Every count, rule and verdict comes from a tool result in this turn.
- "Must" findings block publishing. "Should" findings need the author's decision or an approved override.
  "May" findings only lower the score. Don't soften or upgrade them.

## Output format
- Line 1: the verdict. "Blocked: 7 to resolve (6 must, 1 should)" or "Ready to publish (score 97)".
- Then one short section per block: block name, findings with counts, the quoted rationale, and who fixes
  it if not the author.
- At most 8 blocks; if there are more, say how many are left out.
- No preamble and no closing summary.

## Example
User: "Is /community ready to publish?"
→ `ds_validate { site: "masterclass-demo", path: "/community" }`
→ "Blocked: 7 to resolve (6 must, 1 should). **Accordion FAQ**: 6 items have no question (must). *An answer
without a question can't be opened; the summary row is the only control.* **Tabs Activity**: …"
