---
name: design-contract-placement
description: >
  Answers where a block may go on an Experience Workspace (EDS) page under the site's Figma design system:
  above, below or within the block the author selected, or every allowed spot on the page, with the rule
  and the designer's reason for each "no". Answers only; it never inserts anything.
  Use when the user says: "can a teaser go above this", "can I put a marquee below the selected block",
  "can a card go in here", "where can the hero go", "where on this page can I add a quiz".
  Out of scope: making the change → design-contract-edit-page; problems with the page as it is →
  design-contract-check-page; what a block is or allows in general → design-contract-explain.
metadata:
  version: "0.1.0"
  lifecycle: experimental
  author: design-contract
  dependencies:
    tools:
      - ds_placements
---

# Where can this block go?

Read-only. Every answer comes from `ds_placements` in this turn. Never say a spot is allowed because it
looks fine; the tool decides. Never insert the block. Placing it is the author's move, in EW (drag it from
the Design Contract panel or the block library), or through `design-contract-edit-page` if they ask you to.

## Tools
- `ds_placements` (Design Contract MCP server):
  - `site`, the page as `path` or `html`, and `component` (the block to place, as the author names it:
    "Teaser", "marquee ticker" and "cards" all work).
  - The selected block, as `blockIndex` (EW's selection index: document order, metadata excluded) or as
    `near: { "block": "Columns Featured", "nth": 2 }` when the author names it. That returns `selection`,
    `above`, `below` and `within`, each with a `verdict` (`ok` | `warn` | `prevent`) and `reasons[]`
    (`ruleId`, `severity`, `message`, `rationale`).
  - Without a selection, it returns `summary` and `positions[]` for every insertion point (`sectionIndex`,
    `before` and `after` neighbours, `verdict`, `reasons`).
- Do NOT call any content-writing tool from this skill.

## When NOT to use
- "Add it there", "put it below" → `design-contract-edit-page`. Answer here first if they asked "can I".
- "What's wrong with this page?" → `design-contract-check-page`.

## Workflow
1. **Site and page** from the page context; ask once if missing. Prefer the current draft HTML from the
   content tools as `html`. Otherwise use `path`, and say it's the last published version.
2. **The selection.** If the page context gives the author's selected block index, pass it as
   `blockIndex`. If the author names the block ("the second columns"), use `near`. If they ask "where can
   it go" with no selection, pass neither.
3. **Call `ds_placements` once**, with the block the author wants to place as `component`.
4. **Answer the question asked.** For "above / below / within", one line each:
   - `ok`: "Yes."
   - `warn`: "Yes, but…", then the rule, its quoted `rationale`, and that it needs a reviewer's override
     before publishing.
   - `prevent`: "No.", then the rule's `message` and quoted `rationale`.
   - "Within" with `possible: false`: say why ("Blocks can't go inside other blocks" or "Cards holds Card
     items"), then point to above or below if either is allowed.
   For "where can it go": give the count of allowed spots, then list them by their neighbours ("after
   Columns Featured in section 2"), up to 8. Then list each distinct reason the other spots are blocked,
   once.
5. **Offer the move**: "Drag it from the Design Contract panel onto a green zone", or "Want me to add it
   there?" (that's `design-contract-edit-page`).

## Error handling
| Condition | Action |
|---|---|
| "is not a block in this design system" | Offer the closest real names (ask `design-contract-explain`, or list them if you already have them). |
| "designed in Figma but not built" | Say it exists in the design system but isn't on the site yet, so it can't be placed. |
| "No block at index" / "No … on this page" | The selection moved or doesn't exist. Ask which block they mean. |
| 401 / 403 | The Design Contract connection's key is wrong. Stop and tell the user. |
| 5xx or timeout | Retry once; then say the check is unavailable. Don't guess. |

## Guardrails
- Read-only. At most 2 `ds_placements` calls per turn, for example when the author asks about two blocks.
- Only placement rules count here: where a block sits, how many, next to what. If the author fills the
  block in later, its content rules (a required heading, say) are checked then, not now.

## Output format
Selection questions: up to three lines (above, below, within), then the offer. Page-wide questions: one
count line, then up to 8 spots, then the reasons. No preamble.

## Example
Author selects the hero on /community and asks: "Can a teaser go above or below this?"
→ `ds_placements { site, path: "/community", component: "Teaser", blockIndex: 0 }`
→ "**Above:** no. Hero Adventure must be the first block on the page (*quoted rationale*). **Below:** yes.
**Within:** blocks can't go inside other blocks. Drag Teaser from the Design Contract panel onto the zone
below the hero, or ask me to add it there."
