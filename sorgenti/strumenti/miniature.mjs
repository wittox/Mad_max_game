// Ritratti dei mezzi per il garage: node strumenti/miniature.mjs [id ...] -> dati/mini_<id>.webp (due alla volta)
import { spawn } from 'child_process'; import { fileURLToPath } from 'url'; import { MEZZI } from '../src/mezzi/tutti.js';
const qui = fileURLToPath(new URL('..', import.meta.url)), ids = process.argv.slice(2).length ? process.argv.slice(2) : MEZZI.map(m => m.id); let ko = 0;
const uno = id => new Promise(r => { const p = spawn('node', ['prove/studio.mjs', id, '/tmp', 'tre', '--w', '1200', '--h', '800', '--ritratto', `dati/mini_${id}.webp`], { cwd: qui }); let o = ''; p.stdout.on('data', d => { o += d; }); p.on('close', c => { if (c) ko++; console.log(c ? 'KO' : 'ok', o.split('\n').filter(l => /webp|ERR/.test(l)).join(' ')); r(); }); });
const giri = [0, 1].map(async k => { for (let i = k; i < ids.length; i += 2) await uno(ids[i]); }); await Promise.all(giri); process.exit(ko ? 1 : 0);
