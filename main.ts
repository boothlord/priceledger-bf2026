// main.ts — PriceLedger Black Friday 2026 entry (Node 22, standard library only).
// Copies app/ and screenshots/ to MAKEFUN_OUTPUT_DIR (default /output) and builds dossier.json
// using the unchanged vendored makefun-frontend.ts helper.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

function ensureReadableTree(dir: string): void {
  if (!existsSync(dir)) return;
  chmodSync(dir, 0o755);
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      ensureReadableTree(full);
    } else {
      chmodSync(full, 0o644);
    }
  }
}

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true, mode: 0o755 });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true, mode: 0o755 });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

ensureReadableTree(join(out, 'app'));
ensureReadableTree(join(out, 'screenshots'));

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});

const dossierPath = join(out, 'dossier.json');
writeFileSync(dossierPath, dossier, { mode: 0o644 });
chmodSync(dossierPath, 0o644);
