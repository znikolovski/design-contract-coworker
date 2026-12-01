---
name: design-contract-explain
description: >
  Answers questions about the site's design system using the Figma-defined contract: which blocks exist,
  their variants and parts, the rules and the designer's reasons, and how a component is actually used
  across the live site (pages, variant mix, failing rules, approved overrides).
  Use when the user says: "what variants does the hero have", "what blocks can I use", "why can't I have
  two heroes", "how is Tabs Activity used", "which variants are never used", "is anyone using Cards dark".
  Out of scope: checking one page → design-contract-check-page; changing a page → design-contract-edit-page;
  where a block may go on a page → design-contract-placement; impact of a library change → design-contract-migrate.
metadata:
  version: "0.1.0"
  lifecycle: experimental
  author: design-contract
  dependencies:
    tools:
      - ds_describe
      - ds_usage
---

# Explain the design system

Read-only. Answers in the design system's vocabulary (Figma names), quoting the designers' rationales.
Every fact comes from `ds_describe` or `ds_usage` in this turn.

## Tools
- `ds_describe { site }` (Design Contract MCP server): `vocabulary[]` (name, label, kind, `built`,
  description, props with values, parts, items) and `rules[]` (id, severity, summary, rationale).
- `ds_usage { site, component }`: pages and instances, `pageShare`, variant distribution (`props`), and
  per-rule outcomes (`violations`, `pages`, override counts, top override reasons). `component` is the
  contract name from `ds_describe`, for example `HeroAdventure`, not "Hero".
- Do NOT read or edit pages.

## When NOT to use
- One page's problems → `design-contract-check-page`.
- "Change…", "add…" → `design-contract-edit-page`.
- "What breaks if we rename media-left?" → `design-contract-migrate`.

## Workflow (classify, then answer)
1. **Site.** The EW site name from context; ask once if missing.
2. **Classify the question:**
   - *Vocabulary* ("what blocks", "what variants", "what parts"): call `ds_describe`, then answer from
     `vocabulary`. Mark `built: false` components as "designed, not built yet".
   - *Rules* ("why can't I…", "what's the limit on…"): call `ds_describe`, find the rules by subject, and
     give each rule's summary plus its quoted rationale.
   - *Usage* ("how is X used", "unused variants", "is anyone using…"): call `ds_describe` to get the exact
     component name, then `ds_usage`. Report pages and instances, the variant mix, values with zero use,
     and failing rules, worst first.
3. If the user names a component loosely ("hero"), pick the match from `ds_describe` and say which one you
   used. If two match, ask.

## Error handling
| Condition | Action |
|---|---|
| Unknown component in `ds_usage` | Re-check names with `ds_describe`; offer the closest. |
| "No design contract for site" | List the known sites from the error and ask. |
| 401 / 403 | The Design Contract connection's key is wrong. Stop and tell the user. |

## Guardrails
- Read-only. At most 1 `ds_describe` and 3 `ds_usage` calls per turn.
- Usage comes from the site snapshot the server was deployed with. Say "as of the last scan" and don't
  present it as real-time.
- Quote rationales verbatim; they are the designers' words.

## Output format
- Vocabulary: a compact list of variants and parts per component; no more than 10 components unless asked.
- Rules: severity, summary and the quoted rationale, one line each.
- Usage: one sentence of totals, then a small variant table, then failing rules. No preamble.
