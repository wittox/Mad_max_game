// Calcola le ombre di contatto e le salva in dati/ao_<nome>.bin: node strumenti/genera_ao.mjs [nome ...]   (due processi alla volta)
// Nomi: gli id dei mezzi, gli id dei luoghi, ogg_<nome> per gli oggetti, pil_<id> per chi guida. Senza nomi li rifà tutti.
// Va rifatto ogni volta che cambia la forma di qualcosa (il gioco avvisa se non combaciano). Poi riscrive src/dati.js.
import { readdirSync, writeFileSync, existsSync } from 'fs'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url'; import { calcolaAO } from './ao.mjs';
import { MEZZI } from '../src/mezzi/tutti.js'; import { LUOGHI, OGGETTI } from '../src/luoghi/tutti.js'; import { CORPI } from '../src/pilota/corpi.js';
const dati = new URL('../dati/', import.meta.url), cosa = { ...Object.fromEntries(MEZZI.map(m => [m.id, [m, 96, 2.2]])), ...Object.fromEntries(Object.values(LUOGHI).map(l => [l.id, [l, 64, 4.5]])), ...Object.fromEntries(Object.entries(OGGETTI).map(([k, o]) => ['ogg_' + k, [o, 64, 3]])), ...Object.fromEntries(Object.entries(CORPI).map(([k, corpo]) => ['pil_' + k, [{ corpo }, 96, .6]])) }, arg = process.argv.slice(2);
if (arg[0] === '--uno') { const [def, K, lontano] = cosa[arg[1]], t = performance.now(), o = calcolaAO(def, K, true, lontano); writeFileSync(new URL(`ao_${arg[1]}.bin`, dati), o); console.log('AO', arg[1], o.length, 'vertici, media', (o.reduce((a, b) => a + b, 0) / o.length / 255).toFixed(2), ((performance.now() - t) / 1000).toFixed(1) + ' s'); process.exit(0); }
const nomi = arg.length ? arg : Object.keys(cosa); let ko = 0; for (const n of nomi) if (!cosa[n]) { console.log('KO non conosco', n); process.exit(1); }
const uno = n => new Promise(r => spawn('node', [fileURLToPath(import.meta.url), '--uno', n], { stdio: 'inherit' }).on('close', c => { if (c) ko++; r(); })); await Promise.all([0, 1].map(async k => { for (let i = k; i < nomi.length; i += 2) await uno(nomi[i]); }));
// src/dati.js: l'elenco dei file, così la pagina li contiene tutti
const ci = (pre, est) => readdirSync(dati).filter(f => f.startsWith(pre) && f.endsWith(est)).map(f => f.slice(pre.length, -est.length)), ao = ci('ao_', '.bin').filter(n => cosa[n]), mini = ci('mini_', '.webp').filter(n => cosa[n]), volti = ci('volto_', '.webp').filter(n => cosa['pil_' + n]);
writeFileSync(new URL('../src/dati.js', import.meta.url), `// Scritto da strumenti/genera_ao.mjs: ombre di contatto e ritratti già calcolati, dentro la pagina.
${ao.map(n => `import a_${n} from '../dati/ao_${n}.bin';`).join('\n')}
${mini.map(n => `import m_${n} from '../dati/mini_${n}.webp';`).join('\n')}
${volti.map(n => `import v_${n} from '../dati/volto_${n}.webp';`).join('\n')}
const b = a => new Uint8Array(a);
/** Ombre di contatto per nome: mezzi, luoghi, oggetti ('ogg_' + nome), chi guida ('pil_' + id). */
export const OMBRE = { ${ao.map(n => `${n}: b(a_${n})`).join(', ')} };
/** Ritratti dei mezzi per il garage, con lo sfondo trasparente. */
export const RITRATTI = { ${mini.map(n => `${n}: m_${n}`).join(', ')} };
/** Volti di chi guida. */
export const VOLTI = { ${volti.map(n => `${n}: v_${n}`).join(', ')} };
`); const manca = Object.keys(cosa).filter(n => !ao.includes(n)); if (manca.length) console.log('senza ombre di contatto:', manca.join(' ')); void existsSync; process.exit(ko ? 1 : 0);
