// Packs each skill as its own zip (coworker/dist/<skill>.zip, the skill folder at the zip root) for
// adding skills one at a time. The marketplace route needs no packing: Coworker reads this folder from git.
//   node coworker/pack.mjs     (npm run coworker:pack)
import { readdirSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const HERE = new URL('./', import.meta.url).pathname;
const SKILLS = `${HERE}plugins/design-contract/skills/`;
const OUT = `${HERE}dist/`;
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const name of readdirSync(SKILLS)) {
  execFileSync('zip', ['-qr', `${OUT}${name}.zip`, name], { cwd: SKILLS });
  console.log(`coworker/dist/${name}.zip`);
}
