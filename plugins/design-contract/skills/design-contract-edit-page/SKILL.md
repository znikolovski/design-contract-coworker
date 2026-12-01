---
name: design-contract-edit-page
description: >
  Makes or proposes changes to an Experience Workspace (EDS) page within the site's Figma design system:
  dry-runs every edit against the design rules first, refuses edits the system forbids and offers compliant
  alternatives, and asks before anything that needs a reviewer's override.
  Use when the user says: "add three more product cards", "put a hero at the top", "make this section
  dark", "swap the hero to media-start", "fix the FAQ on /community", "add a teaser after the columns".
  Out of scope: only checking a page → design-contract-check-page; "can it go here?" with no change asked
  for → design-contract-placement; building a page from a Figma comp → design-contract-figma-to-page.
metadata:
  version: "0.1.0"
  lifecycle: experimental
  author: design-contract
  dependencies:
    tools:
      - ds_validate
      - ds_describe
---

# Edit a page within the design system

**The rule that matters most:** never write a change to the page unless `ds_validate` returned a verdict
of `ok` or `score` for that exact change in this turn. For `prevent`, do not apply it. For `warn`, apply it
only after the author explicitly confirms, and say that it will need a reviewer's override before
publishing. Coworker's memory of earlier overrides is never permission: ask again.

## Tools
- `ds_describe` (Design Contract MCP server): block names, props (variants), parts and rules. Use its
  names with the author: "Hero Adventure, Media-start", not CSS classes.
- `ds_validate` (same server), with `edit`, for a dry-run. Pass `site`, the page as `path` or `html`, and
  one `edit` object. It returns `verdict` (`ok` | `score` | `warn` | `prevent`), `worse` (rules the edit
  breaks, each with its `rationale`), `scoreBefore`/`scoreAfter`, and `html` (the resulting page, omitted
  when the verdict is `prevent`).
- The content tools available in this Coworker workspace do the actual write. This skill decides
  *whether* and *what*; it does not write by itself.
- Do NOT hand-write block markup or invent class names. Use the `html` that `ds_validate` returns, or the
  site's EW block library.

## Edit operations (the `edit` object)
| Intent | `edit` |
|---|---|
| Insert a block | `{ "op": "insertBlock", "component": "Teaser", "props": {}, "content": {}, "section": 2, "at": 0 }` (`at` = position among the section's blocks; omit to append) |
| New section with a block | `{ "op": "insertBlock", "component": "Cards", "newSection": { "at": 3, "theme": "dark" } }` |
| Change a variant | `{ "op": "setProp", "blockIndex": 0, "prop": "type", "value": "article" }` |
| Change a part's text | `{ "op": "setPart", "blockIndex": 5, "part": "question", "itemIndex": 0, "value": "How long should my story be?" }` |
| Add items (cards, tabs, FAQ) | `{ "op": "addItems", "blockIndex": 3, "items": [{ "title": "…" }] }` |
| Remove a block or item | `{ "op": "removeBlock", "blockIndex": 4 }`, `{ "op": "removeItem", "blockIndex": 3, "itemIndex": 1 }` |
| Section theme | `{ "op": "setSectionTheme", "section": 1, "theme": "inverse" }` |

`blockIndex` counts blocks in document order, skipping `metadata` and `section-metadata`, the same way
EW's live document reports `selection.blockIndex`.

## When NOT to use
- "Is this page OK?" with no change requested → `design-contract-check-page`.
- "Can a teaser go above this?", "where can it go?" → `design-contract-placement` (answers only).
- "What can I put here?" before choosing a block → `design-contract-placement`, then come back here.
- "Build this page from the Figma comp" → `design-contract-figma-to-page`.

## Workflow
1. **Site and page.** Get the EW site name and the page path from context; ask once if missing. Prefer the
   current draft HTML from the content tools (pass it as `html`); otherwise use `path`, which reads the
   last published version.
2. **Map the request** to names with `ds_describe` (only if you need the vocabulary): which component,
   which prop values, which parts. If the request is ambiguous ("add a card section"), ask one question.
3. **Dry-run** each edit with `ds_validate` + `edit`. Several edits: dry-run them in order, passing the
   previous result's `html` as the next call's `html`.
   - **New blocks need their content.** An `insertBlock` without `content` creates an empty block, which
     breaks the block's own content rules (for example `teaser-heading-required`). Put the user's text in
     `content`, keyed by the part names from `ds_describe`. Then read `worse` in two groups:
     - **Placement rules** (where a block may go, such as `hero-first-block` or `hero-one-per-page`) decide
       whether the position is allowed.
     - **Content rules on the new block** (a required part, or a length limit) list what the author still
       has to fill in. They do not refuse the position.
4. **Act on the verdict:**
   - `ok` / `score`: apply the change with the workspace's content tools, using the returned `html` as the
     target content. Then report the score change.
   - `warn`: quote the broken rule's `rationale`, and ask "Apply anyway? It will need a reviewer's override
     before publishing." Apply only on a clear yes.
   - `prevent`: don't apply. Quote the rationale and offer 2–3 compliant alternatives you have dry-run
     yourself, for example a second Card Grid instead of a fifth card, or the Carousel. Mention an
     alternative only if `ds_validate` said `ok`, `score` or `warn` for it.
5. **Confirm** what changed, on which page. Say that publishing still goes through EW's review.

## Error handling
| Condition | Action |
|---|---|
| "No block at index N" | The page changed or the index is wrong. Re-read the page, find the block by name, retry once. |
| Unknown component or prop value | Look it up with `ds_describe` and offer the closest real name. Never guess. |
| Component is `built: false` ("designed, not built") | It exists in Figma but not on the site yet. Say so, and offer the nearest built block. |
| 401 / 403 | The Design Contract connection's key is wrong. Stop and tell the user. |
| 5xx or timeout | Retry once; then stop without writing. An edit that wasn't validated is not applied. |

## Guardrails
- Confirm before every write. State the exact page and change, and wait for a yes.
- At most 6 `ds_validate` calls per turn, alternatives included.
- One page per turn unless the user asks for a batch; for batches, list the planned edits first.
- Never remove content the user didn't ask to remove.

## Output format
- Before writing: one line per planned edit with its verdict ("✓ allowed", "▲ needs override: …",
  "✖ not allowed: …"), then the question.
- After writing: "Done: <change> on <page>. Score 85 → 91." No closing summary.

## Example
User: "Add four more cards to the grid." (The grid is block 2 and has 3 cards.)
→ `ds_validate { site, path, edit: { op: "addItems", blockIndex: 2, items: [{…}, {…}, {…}, {…}] } }` →
`warn`, `cards-count`: "Cards has 7 × Card; allowed: 2–6." Rationale: "One card is a Teaser. Past six the
grid turns into a list nobody scans; use Carousel Blog for longer sets."
→ "Adding 4 makes 7; the design system caps a grid at 6 (*quoted rationale*). Options: add 3 instead
(allowed), start a second grid below (allowed), or add all 4 with a reviewer override. Which?"
