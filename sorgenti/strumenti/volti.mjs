// Ritratti di chi guida per il garage: node strumenti/volti.mjs [id ...] -> dati/volto_<id>.webp (112 x 112)
import { spawnSync } from 'child_process'; import { createRequire } from 'module'; import { fileURLToPath } from 'url'; import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'fs'; import { tmpdir } from 'os'; import { join } from 'path';
import { PILOTI } from '../src/pilota/tutti.js';
const { chromium } = createRequire(import.meta.url)('playwright'), qui = fileURLToPath(new URL('..', import.meta.url)), ids = process.argv.slice(2).length ? process.argv.slice(2) : PILOTI.map(p => p.id), tmp = mkdtempSync(join(tmpdir(), 'volti-')), VISTA = { polvere: 'fermo@cam:-.62,1.72,1.02,0,1.62,.02,26', lamiera: 'fermo@cam:.62,1.72,1.02,0,1.62,.02,26' }; let ko = 0;
const b = await chromium.launch(), p = await b.newPage();
for (const id of ids) {
  const r = spawnSync('node', ['prove/studio_pilota.mjs', tmp, VISTA[id] || VISTA.lamiera, '--chi', id, '--w', '448', '--h', '448'], { cwd: qui, encoding: 'utf8' }), f = r.stdout.split('\n').find(l => l.endsWith('.png')); if (r.status || !f) { ko++; console.log('KO', id, r.stdout, r.stderr); continue; }
  const d = await p.evaluate(async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 112; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 112, 112); return c.toDataURL('image/webp', .88); }, 'data:image/png;base64,' + readFileSync(f).toString('base64'));
  writeFileSync(new URL(`../dati/volto_${id}.webp`, import.meta.url), Buffer.from(d.split(',')[1], 'base64')); console.log('ok', id);
}
await b.close(); rmSync(tmp, { recursive: true }); process.exit(ko ? 1 : 0);
