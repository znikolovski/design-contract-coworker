---
name: design-contract-figma-to-page
description: >
  Turns a Figma page comp built from the site's design-system library into an Experience Workspace draft:
  maps every component instance to its EW block by component key (no visual guessing), validates the
  assembled page, and reports what couldn't be mapped.
  Use when the user says: "build this page from the Figma frame", "turn this comp into an EW page",
  "import the homepage design from Figma", "which of these Figma components exist on the site".
  Out of scope: editing an existing page → design-contract-edit-page; checking a page → design-contract-check-page;
  a picture of a design (JPEG, PNG, PDF) → design-contract-review-comp.
metadata:
  version: "0.1.0"
  lifecycle: experimental
  author: design-contract
  dependencies:
    tools:
      - ds_resolve
      - ds_validate
---

# Figma comp → EW page

Assembly only: maps components, never redesigns. Every mapping comes from `ds_resolve`. If a component
can't be mapped, report it; never approximate it with a different block.

## Tools
- The Figma tools available in this workspace (for example the Figma MCP's metadata/design-context
  tools) to read the frame: node `id`, `name`, `type`, `componentKey`, `componentProperties`
  (`{ "<Prop>": { "value": "…" } }`), `children`, and image fills.
- `ds_resolve` (Design Contract MCP server):
  - `{ site, frame }` with the whole frame tree → `{ html, report[], validation }`. `report` has one row
    per instance: `status` `mapped` | `not-built` | `unknown`, plus `warnings`. Top-level children that
    are `Section` instances become EW sections with their Style/Layout.
  - `{ site, instance }` for one node → one report row.
- `ds_validate` (same server) with `html`, to re-check after you change anything.
- The workspace's content tools, to create the draft page. Only after the user confirms.

## When NOT to use
- Changing a page that already exists → `design-contract-edit-page`.
- "Is this page OK?" → `design-contract-check-page`.
- A JPEG, PNG or PDF of the design, not the Figma frame → `design-contract-review-comp`.

## Workflow
1. **Read the frame** with the Figma tools. Keep `componentKey` and `componentProperties` on every
   instance, and keep the nesting: sections → blocks → items.
2. **Resolve** with `ds_resolve { site, frame }`. Use the EW site name from context; ask if missing.
3. **Report the mapping** as a table: Figma layer, EW block (with variants), status. For each problem:
   - `not-built`: "designed in Figma, not on the site yet". A developer task; the page can be drafted
     without it.
   - `unknown`: a detached or local component, not from the library. Ask the designer to swap in the
     library component.
   - `renamed-value` warnings: the comp uses an older library version. Suggest updating the library in
     Figma.
4. **Show the validation** from the result: `validation.canPublish`, then must and should findings with
   their rationales, the same way `design-contract-check-page` reports them.
5. **Create the draft** on the user's yes, at the path they choose, with the returned `html`, using the
   workspace's content tools. Never publish.

## Error handling
| Condition | Action |
|---|---|
| Frame has no instances | It isn't built from the library (flattened or detached). Say so; stop. |
| Every instance `unknown` | Probably the wrong library or file. Ask which Figma library the comp uses. |
| 401 / 403 | The Design Contract connection's key is wrong. Stop and tell the user. |
| Figma tools unavailable | Ask the user to connect Figma, or to paste the frame JSON. |

## Guardrails
- Confirm the target path before creating anything. One draft per request.
- At most 1 `ds_resolve` frame call and 3 `ds_validate` calls per turn.
- Image `alt` text comes only from the comp (`pluginData.ew.alt`). If it's missing, leave the alt empty
  and list the image under "needs alt text". Never invent alt text.

## Output format
1. "Mapped 9 of 11 instances; 1 designed-not-built, 1 unknown."
2. Mapping table, at most 20 rows.
3. Validation verdict and findings.
4. The question: "Create the draft at /…?"
