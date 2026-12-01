# Design Contract for CX Coworker

Skills for Adobe CX Coworker that work with the Design Contract MCP server: they keep Experience Workspace
pages inside the site's Figma design system. Coworker gets two things from the Design Contract:

- **Tools**: the Design Contract MCP server. It is deterministic: it decides whether something is
  allowed, and never writes content.
- **Skills**: the playbooks that tell Coworker when to call those tools, how to read the results, and
  what it must never do.

The tools alone aren't enough. Coworker picks skills and tools by their descriptions. Without skills it has
no reason to validate before it edits, and it would read a `warn` the same way as a `prevent`.

| Skill | Use it for | Tools | Writes? |
|---|---|---|---|
| `design-contract-check-page` | "Is /community ready to publish?" Verdict, findings grouped by block, quoted rationales, who fixes each one | `ds_validate` | No |
| `design-contract-edit-page` | "Add four more cards", "make this section dark". Dry-runs every edit; refuses `prevent`; asks before `warn`; offers alternatives | `ds_validate`, `ds_describe` | Only through Coworker's content tools, after the author confirms |
| `design-contract-figma-to-page` | "Build this page from the Figma frame". Maps instances by component key, validates, reports designed-not-built | `ds_resolve`, `ds_validate` | Creates a draft on confirmation |
| `design-contract-placement` | Author selects a block: "Can a teaser go above or below this?", "Can a card go in here?", "Where can the hero go?" Gives above, below and within, with the rule and its rationale | `ds_placements` | No: the author places it in EW, or asks the edit skill |
| `design-contract-review-comp` | "Check this mockup against the design system", "review the agency PDF". Reads a JPEG, PNG or PDF into the system's blocks and variants, then reports rule findings, off-system elements and designed-not-built blocks. Alt text, heading levels and config values are listed as not checked | `ds_describe`, `ds_validate` (`observedFrom: "image"`) | No |
| `design-contract-explain` | "What variants does the hero have?", "Why only one hero?", "How is Tabs used?" | `ds_describe`, `ds_usage` | No |
| `design-contract-migrate` | "What broke after the library update?" Plans the migration batch | `ds_migrate` | No |

## 1. Connect the MCP server (once per workspace)
In Coworker, open **Configurations → MCP Servers → Add Server**:
- **URL:** your Design Contract service's `mcp` endpoint
  (`https://<namespace>.adobeioruntime.net/api/v1/web/design-contract/mcp`). Ask the team that runs it.
- **Connection type:** Streamable HTTP
- **Auth:** bearer or API key, with the service's `DC_API_KEY`. Get it from whoever deployed the service;
  it never goes in this repo.

Coworker should list six tools: `ds_describe`, `ds_validate`, `ds_placements`, `ds_resolve`,
`ds_migrate`, `ds_usage`.

## 2. Add the skills, with either route

**A. As a marketplace** (all seven skills; updates arrive from git). Customizations → Marketplaces →
**Add marketplace**:
- **GitHub repository:** `znikolovski/design-contract-coworker`
- **Branch:** `main`
- **Subdirectory:** leave it empty. The marketplace is at the repo root.
- **GitHub token secret:** none; the repo is public.
- **Name:** `design-contract`

Then install the **design-contract** plugin from the marketplace's plugin list. To publish an edit, bump
`plugins[].version` in `.claude-plugin/marketplace.json`; without that bump, Coworker keeps serving the old
skills. If an older version is installed, uninstall and reinstall it after syncing.

**B. One skill at a time.** Run `node pack.mjs` (or `npm run coworker:pack` in figma-ew). Then in
Customizations → Skills → **Add Skills**, add the zips from `dist/` one at a time. Each zip is one folder holding one `SKILL.md`.
Skills you add are personal; an admin can make them org-wide.

## 3. Try it
Start a new chat, so the skills load, and ask:
- "Check /community against the design system." Expect: blocked, 6 must and 1 should, with the FAQ
  rationale quoted.
- "What variants does Hero Adventure have, and how is it used?"
- With the hero selected: "Can a teaser go above or below this?" Expect: above no (`hero-first-block`),
  below yes, within not possible.
- "Add a teaser at the very top of /community." Expect: not allowed (`hero-first-block`), with
  alternatives.

You can also call a skill directly: type `/design-contract-check-page`.

## Layout
```
.claude-plugin/marketplace.json              catalog: the plugin and its version (bump to publish)
plugins/design-contract/
├── .claude-plugin/plugin.json
└── skills/<skill>/SKILL.md                  one folder per skill (folder name = skill name)
pack.mjs                                     per-skill zips → dist/ (route B)
```
The source lives in the figma-ew project (`coworker/`), where `coworker/test/skills.test.js` checks every
skill against Coworker's format rules and against the tools the MCP server really has. Publish from there
with `npm run coworker:publish`.
The MCP server isn't declared in the plugin (`.mcp.json`): its API key must not live in git, so it's
connected separately (step 1).
