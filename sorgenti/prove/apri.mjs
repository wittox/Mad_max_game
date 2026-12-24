// Apre il gioco in un browser vero e dà alle prove gli attrezzi comuni.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright'), PAGINA = new URL('../../index.html', import.meta.url).href;

export async function apri(nome, larg, alt, { tocco = false, qualita = 0, prima } = {}) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const x = await b.newContext({ viewport: { width: larg, height: alt }, deviceScaleFactor: 1, isMobile: tocco, hasTouch: tocco }), p = await x.newPage(), err = [], rete = []; let ko = 0;
  p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && err.push(m.text().slice(0, 500))); p.on('request', r => /^https?:/.test(r.url()) && rete.push(r.url()));
  await p.addInitScript(q => { window.__fermaScala = true; if (!localStorage.getItem('ruggine.impostazioni')) localStorage.setItem('ruggine.impostazioni', JSON.stringify({ qualita: q })); }, qualita);
  if (prima) await p.addInitScript(prima); await p.goto(PAGINA); await p.waitForSelector('#avvio.pronto', { timeout: 90000 });
  const g = {
    p, x, rete, w: ms => p.waitForTimeout(ms), S: () => p.evaluate(() => window.__gioco.stato()), imp: () => p.evaluate(() => JSON.parse(localStorage.getItem('ruggine.impostazioni'))),
    ok(n, v, s) { if (!v) ko++; console.log(v ? 'ok ' : 'KO ', `${nome}: ${n}`, s ?? ''); },
    // Senza scheda video disegnare è lentissimo e il gioco va al rallentatore: finché si guida e basta si spegne il disegno, il resto gira normale.
    disegna: si => p.evaluate(si => { const r = window.__gioco.ren; r.__render ??= r.render; r.render = si ? r.__render : () => {}; }, si),
    async foto(file) { await g.disegna(true); await p.evaluate(() => new Promise(r => { const R = window.__gioco.ren.info.render, f = R.frame, w = () => R.frame > f + 1 ? r() : setTimeout(w, 30); w(); })); await p.screenshot({ path: file }); await g.disegna(false); },
    async finche(cond, ms = 12000) { const t = Date.now(); let s; do { s = await g.S(); if (cond(s)) break; await g.w(80); } while (Date.now() - t < ms); return s; },
    riquadri: ids => p.evaluate(ids => Object.fromEntries(ids.map(k => { const r = document.getElementById(k).getBoundingClientRect(); return [k, [r.left, r.top, r.right, r.bottom]]; })), ids),
    async fine() { if (err.length) console.log(`ERRORI ${nome}: ` + err.join('\n')); await b.close(); return ko + err.length; } };
  return g;
}

/** Fa girare insieme le parti di una prova; con i nomi come argomenti ne sceglie solo alcune. */
export async function parti(tutte, scelte) {
  const n = await Promise.all(Object.entries(tutte).filter(([k]) => !scelte.length || scelte.includes(k)).map(([k, f]) => f().catch(e => { console.log(`KO  ${k}: la prova si è fermata`, e.message.slice(0, 600)); return 1; })));
  const ko = n.reduce((a, b) => a + b, 0); console.log(ko ? `${ko} PROBLEMI` : 'tutto bene, nessun errore'); process.exit(ko ? 1 : 0);
}
