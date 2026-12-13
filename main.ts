// Stillwater Ledger — hand-in program.
//
// The grader runs this file twice in a sandbox where the repository sits
// read-only and only the output directory is writable. Both runs must
// produce identical bytes, so everything below is a plain copy plus the
// dossier the kit library builds from the copied tree: no clocks, no
// randomness, no environment data in the output.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const here = new URL('.', import.meta.url).pathname;
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });

for (const part of ['game', 'screenshots']) {
  cpSync(join(here, part), join(outDir, part), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);

// The gate refuses a dossier past 1.5 MiB; fail here, loudly and early,
// rather than handing the grader a file it must reject.
const DOSSIER_CAP = 1572864;
if (dossier.length > DOSSIER_CAP) {
  throw new Error(`dossier.json is ${dossier.length} bytes, over the ${DOSSIER_CAP}-byte cap`);
}
console.log(`dossier.json written: ${dossier.length} bytes (cap ${DOSSIER_CAP})`);
