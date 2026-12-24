// Quanti triangoli e quante chiamate costa un quadro, ombre comprese, nei posti peggiori. Divide per materiale.
// Non disegna davvero (senza scheda video sarebbe lentissimo): conta soltanto. Con --foto disegna anche.
// node prove/peso.mjs <qualità 0-2> [scene...] [--foto cartella]
import { apri } from './apri.mjs';
const arg = process.argv.slice(2), iF = arg.indexOf('--foto'), out = iF >= 0 ? arg.splice(iF, 2)[1] : null, q = +(arg.shift() || 0), TUTTI = ['partenza', 'viaggio', 'dune', 'cava', 'citta', 'viadotto', 'raffineria', 'arena', 'diga', 'portale', 'vetta', 'distributore'];
const g = await apri('peso', 900, 420, { qualita: q, prima: () => { localStorage.setItem('ruggine.garage', JSON.stringify({ visto: true, sceso: true, trovati: ['ruggine'], ora: 'ruggine' })); } }), { p, w } = g;
await p.evaluate(() => { document.getElementById('avvio').style.display = 'none'; const R = __gioco.ren, V = R.renderBufferDirect; R.info.autoReset = false; window.__conta = null; R.renderBufferDirect = function (c, s, geo, m, o, gr) { const i = R.info.render, t = i.triangles, n = i.calls; V.call(this, c, s, geo, m, o, gr); const C = window.__conta; if (C) { const k = (s ? '' : 'ombra ') + ((o.material.customProgramCacheKey?.() || o.material.type) + '').slice(0, 14), e = C[k] ||= [0, 0]; e[0] += i.triangles - t; e[1] += i.calls - n; } }; const L = R.getContext(), VERI = {}; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { VERI[k] = L[k]; L[k] = function (...a) { if (window.__disegna || !window.__conta) VERI[k].apply(this, a); }; } const F = R.render; R.render = function (s, c) { if (s !== __gioco.scena) return F.call(this, s, c); window.__conta = {}; F.call(this, s, c); window.__ultimo = window.__conta; window.__conta = null; window.__quadri = (window.__quadri || 0) + 1; }; });
const quadri = n => p.evaluate(n => new Promise(r => { const f = (window.__quadri || 0) + n, k = () => window.__quadri >= f ? r() : setTimeout(k, 40); k(); }), n);
const [ini] = await p.$$('#avvio button'); void ini; await p.evaluate(() => { const b = document.querySelector('#avvio button'); b && b.click(); });
for (const s of arg.length ? arg : TUTTI) {
  const [nome, ora] = s.split(':'), notte = ora === 'notte' || nome === 'portale';
  await p.evaluate(async ([nome, notte]) => { const G = __gioco, t = G.terreno; G.ora(notte ? 1 : 0); let x, z, r; const lungo = (n, k) => { const S = t.strade.find(s => s.nome === n).pt, q = S[Math.floor(S.length * k)]; return [q.x, q.z, Math.atan2(q.tx, q.tz)]; };
    if (nome === 'partenza') { const P = t.percorso[8]; [x, z, r] = [P.x, P.z, Math.atan2(P.tx, P.tz)]; } else if (nome === 'viaggio') [x, z, r] = lungo('grande', .3); else if (nome === 'dune') [x, z, r] = lungo('grande', .12);
    else { const P = t.posti.find(o => o.id === nome), D = Math.min(P.raggio * .9, 60); x = P.x + Math.sin(P.rot) * D; z = P.z + Math.cos(P.rot) * D; r = P.rot + Math.PI; }
    G.monta('ruggine', x, z, r); G.tel.subito(); G.auto.pos[0] = x; G.auto.pos[2] = z;
    if (nome === 'arena') { G.livelli.aperti = () => new Set(['rottami']); await G.livelli.scegli('rottami'); } else if (G.livelli.attivo) G.livelli.esci?.();
  }, [nome, notte]);
  await w(nome === 'arena' ? 9000 : 3000); await p.waitForFunction(() => __gioco.posti.lista.every(q => Math.hypot(q.x - __gioco.cam.position.x, q.z - __gioco.cam.position.z) > 300 || q.graf || q.guasto || __gioco.posti.trovati.has(q.mezzo)), null, { timeout: 20000 }).catch(() => console.log('mezzo parcheggiato non arrivato')); await quadri(20); if (out) { await p.evaluate(() => { window.__disegna = true; }); await quadri(3); }
  const C = await p.evaluate(() => window.__ultimo), T = Object.values(C).reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  console.log(s.padEnd(13), String(Math.round(T[0] / 1000)).padStart(5) + ' mila', String(T[1]).padStart(4) + ' chiamate  ', Object.entries(C).sort((a, b) => b[1][0] - a[1][0]).filter(e => e[1][0] > 4000).map(([k, v]) => `${k} ${Math.round(v[0] / 1000)}/${v[1]}`).join(', '));
  if (out) await p.screenshot({ path: `${out}/${nome}${notte ? '_n' : ''}.png` }); await p.evaluate(() => { window.__disegna = false; });
}
await g.fine();
