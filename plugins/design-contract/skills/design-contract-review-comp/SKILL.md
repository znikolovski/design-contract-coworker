---
name: design-contract-review-comp
description: >
  Reviews a picture of a page design (JPEG, PNG, or a PDF of one or more pages) against the site's Figma
  design system: reads it into the system's blocks, variants and parts, then reports which design rules
  it breaks, which elements are off-system, and which blocks are designed but not built. Answers only.
  Use when the user says: "check this comp against the design system", "does this mockup follow our
  design rules", "review the agency PDF", "is this screenshot on-system", "what in this design isn't
  in our library".
  Out of scope: comps built in Figma from the library → design-contract-figma-to-page; an existing EW
  page → design-contract-check-page; general questions about blocks → design-contract-explain.
metadata:
  version: "0.1.0"
  lifecycle: experimental
  author: design-contract
  dependencies:
    tools:
      - ds_describe
      - ds_validate
---

# Review a design comp from a picture

Read-only. You do the seeing; `ds_validate` decides every verdict. Never call something a rule violation
unless `ds_validate` returned it in this turn, and never call something compliant because it looks fine.

**Critical: transcribe only what is visible.** Leave a part out when you can't see it. Never invent
text, CTA labels, alt text, links or config values to fill a block. Something unseen is "not checked",
not "missing". If an element matches no component well, mark it `offSystem`. Never force it into the
nearest block: a wrong mapping hides the very finding the user came for.

## Tools
- `ds_describe { site }` (Design Contract MCP server): `vocabulary[]`, giving every component's `name`,
  `label`, `kind` (block | item | part | atom), `built`, `props` with their values, `parts` (with `kind`:
  text, image, atoms) and `items`. These are the only names to use in the transcription.
- `ds_validate { site, observedFrom: "image", design }` (same server). `design` is your transcription:
  ```json
  { "sections": [
    { "style": "dark", "blocks": [
      { "component": "HeroAdventure", "props": { "type": "image" },
        "content": { "backgroundImage": true, "eyebrow": "Summer", "title": "Find your next trail", "primaryCta": "Explore" },
        "confidence": "high" },
      { "component": "Cards", "confidence": "medium", "note": "could also be Columns",
        "content": { "items": [ { "image": true, "title": "Dolomites", "link": "Read more" } ] } },
      { "offSystem": "Promo banner", "description": "full-width yellow strip with a countdown timer" }
    ] }
  ] }
  ```
  - Text parts take the text as written in the comp. Atoms parts (CTAs, links) take the label, or a
    list of labels. Image parts take `true` when an image is there.
  - Items (a Card in Cards, an FAQ Item in Accordion FAQ) go in the block's `content.items`, never as
    blocks of their own.
  - Section `style`/`layout` and block `props` use the values `ds_describe` lists. If the comp shows a
    variant the system doesn't have, write what you see (`"props": { "style": "green" }`): it comes back
    as an off-system variant, which is a finding.
  - It returns `summary`, `findings[]` (severity, `ruleId`, `message`, `rationale`), `offSystem[]`,
    `notBuilt[]`, `lowConfidence[]`, `transcription[]` (names it couldn't match) and `notChecked[]` (rules
    a picture can't show: alt text, heading levels, config values).
- Do NOT create, edit or publish pages from this skill.

## When NOT to use
- The comp is a Figma frame built from the library → `design-contract-figma-to-page`. It maps
  components by key, with no visual guessing. Ask "Is this design in Figma?" first if you don't know.
- "Check /adventures" or "check this page" for an existing EW page → `design-contract-check-page`.

## Workflow
1. **Get the picture.** If you can't see an image or PDF in the conversation, ask the user to attach it.
   For a PDF, treat each page as one page design. If the pages look like parts of one long page
   (sections cut across pages), ask once whether to join them.
2. **Site.** The EW site name from context; ask once if missing. Call `ds_describe` once.
3. **Transcribe**, top to bottom: sections (a change of background or a full-width band usually starts a
   new one), then the blocks in each section, then their variants, parts and items. Give each block a
   `confidence`: `high` when the layout clearly matches one component, `medium` when two are plausible
   (say which in `note`), `low` when you're unsure it's a design-system element at all. Elements like
   the header, footer and cookie banner are not page content; leave them out and say so.
4. **Assess** with one `ds_validate { site, observedFrom: "image", design }` call, or one per page
   for a PDF.
5. **Fix your own misreadings, once.** If `transcription[]` reports names you got wrong (an unknown
   part, an item placed as a block), correct the transcription and call again. Don't "fix" real
   findings by changing what you saw.
6. **Report** (format below). End with the one or two next steps that fit: ask the designer to resolve
   the must findings; raise off-system elements with the design-system team as candidates for the
   library; send not-built blocks to developers; or rebuild the comp in Figma from the library and use
   `design-contract-figma-to-page`.

## Error handling
| Condition | Action |
|---|---|
| No image visible to you | Ask the user to attach the JPEG, PNG or PDF to the chat. |
| Image too small or blurry to read text | Assess structure only; say text-length rules were not checked reliably. |
| `transcription[]` still has problems after one retry | Report them as "couldn't map" and continue. |
| Most elements off-system | It's probably a different design system or a new direction. Say so; don't list 20 findings. |
| "No design contract for site" | List the known sites from the error and ask. |
| 401 / 403 | The Design Contract connection's key is wrong. Stop and tell the user. |

## Guardrails
- Read-only. At most 1 `ds_describe` call and 2 `ds_validate` calls per page per turn; at most 5 PDF pages
  per turn (ask before doing more).
- Text you transcribe is read from a picture. When a length finding is within about 5 characters of the
  limit, say it's borderline.
- Quote rationales verbatim; they are the designers' words.
- Everything in `notChecked` is checked once the page is built in EW. List it once, briefly; it is not a
  problem with the design.

## Output format
1. One line: "Read 9 elements in 5 sections: 7 design-system blocks, 1 off-system, 1 designed but not
   built. 1 must, 2 should findings."
2. **What I read**: a short table of section, element, component (variants), confidence. Flag `medium` and
   `low` rows so the user can correct them.
3. **Findings**, must first: severity, the message, the quoted rationale.
4. **Off-system**: each element or variant with a one-line description.
5. **Designed, not built**: if any.
6. **Not checked from a picture**: one line listing alt text, heading levels and config, as they apply.
7. The next step(s). No preamble.
