// Apre il gioco in Chromium, guida un po' e fotografa.
// node prove/foto.mjs <cartella> [--w 1280] [--h 720] [--q 1] [--mezzo ruggine] scene...
// scene: un nome qui sotto; posto:<id>[:distanza[:altezza]] (arrivando dalla strada); aria:x,z,alto,mx,mz (dall'alto verso un punto); cam:x,y,z,mx,my,mz[,fov] (y dal terreno); garage; strada:<nome>:<metri>
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright'), arg = process.argv.slice(2), out = arg.shift(), opz = { w: 1280, h: 720, q: 1, mezzo: 'ruggine', trovati: '' }, sc = []; while (arg.length) { const a = arg.shift(); if (a.startsWith('--')) opz[a.slice(2)] = arg.shift(); else sc.push(a); }
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +opz.w, height: +opz.h } }); const err = [];
p.on('pageerror', e => err.push('ERR ' + e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall')) err.push(m.type() + ' ' + m.text().slice(0, 1800)); });
await p.addInitScript(o => { window.__fermaScala = true; localStorage.setItem('ruggine.impostazioni', JSON.stringify({ qualita: +o.q, ora: +(o.ora || 0) })); localStorage.setItem('ruggine.garage', JSON.stringify({ trovati: [o.mezzo, ...o.trovati.split(',')], ora: o.mezzo })); }, opz);
const t0 = Date.now(); await p.goto(new URL('../../index.html', import.meta.url).href); await p.waitForSelector('#avvio.pronto, #errore:not([hidden])', { timeout: 110000 }).catch(() => err.push('NON PRONTO')); console.log('caricato in', Date.now() - t0, 'ms');
if (err.length) console.log(err.join('\n').slice(0, 6000));
const scene = { // indice sul percorso, comandi, secondi simulati, camera libera [dx,dy,dz,mx,my,mz], velocità iniziale
  partenza: [8, {}, .3], corsa: [120, { gas: 1 }, 5], terra: [760, { gas: .8 }, 2.2, null, 16], sabbia: [1500, { gas: 1 }, 2.5, null, 14], roccia: [2010, { gas: .6 }, 2, null, 14], dentro: [200, { gas: .5 }, 2, 'dentro', 15],
  tre: [60, {}, .3, [3.6, 1.5, 4.6, 0, .6, 0]], fianco: [60, {}, .3, [5.6, 1.0, .1, 0, .65, 0]], dietro: [60, {}, .3, [-3.4, 1.7, -4.6, 0, .6, 0]], burnout: [60, { gas: 1, freno: 1 }, 2.5, [4.5, 1.3, -4.5, 0, .5, -1]], derapata: [780, { gas: 1, sterzo: 1 }, 1.7, [7, 1.6, 6, 0, .5, 0], 17] };
await p.click('#avvio'); await p.waitForTimeout(300); await p.evaluate(() => { document.getElementById('titolo').style.display = 'none'; });
for (const n of sc.length ? sc : ['partenza', 'corsa']) {
  if (n === 'garage') { await p.click('#officina'); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/garage.png` }); await p.click('#esci'); console.log('garage'); continue; }
  const [tipo, ...r] = n.split(':'), def = scene[n] || null;
  const st = await p.evaluate(async ([tipo, r, def]) => {
    const G = window.__gioco, t = G.terreno, a = G.auto, H = (x, z) => t.altezza(x, z); G._tel ??= G.tel.aggiorna; G.tel.aggiorna = G._tel; G.tel.dentro = false;
    const libera = (P, M, fov = 50) => { G.tel.aggiorna = function () { const k = this.c; k.near = .15; k.fov = fov; k.up.set(0, 1, 0); k.position.set(...P); k.position.y = Math.max(k.position.y, H(P[0], P[2]) + .4); k.lookAt(...M); k.updateProjectionMatrix(); k.updateMatrixWorld(); }; };
    const metti = (x, z, rot) => { a.reset(x, z, rot); for (let i = 0; i < 60; i++) { a.passo(1 / 120, { sterzo: 0, gas: 0, freno: 1 }); G.fisica.avanza(1 / 120); } a.leggi(); };
    if (def) {
      const [i, com, sec, cam, v0] = def, q = t.percorso[i % t.percorso.length], c = { sterzo: 0, gas: 0, freno: 0, ...com }, s = G.def.vista.dist / 5.7; a.reset(q.x, q.z, Math.atan2(q.tx, q.tz)); if (v0) { a._f.Set(q.tx * v0, 0, q.tz * v0); a.corpo.SetLinearVelocity(a._f); for (const o of a.ruote) o.omega = v0 / o.r; a.marcia = 2; }
      G._agg ??= G.cmd.aggiorna; G.cmd.aggiorna = function () { G._agg.call(this, 0); Object.assign(this, c); }; G.tel.dentro = cam === 'dentro'; G.tel.subito();
      const N = Math.round(sec * 120), cor = t.percorso; for (let k = 0; k < N; k++) { if (!('sterzo' in com) && a.kmh > 5) { let m = 1e9, j = 0; for (let z = 0; z < cor.length; z += 3) { const d = (cor[z].x - a.pos[0]) ** 2 + (cor[z].z - a.pos[2]) ** 2; if (d < m) { m = d; j = z; } } const w = cor[(j + 14) % cor.length], dx = w.x - a.pos[0], dz = w.z - a.pos[2], lat = dx * a.R[0] + dz * a.R[2]; c.sterzo = Math.max(-1, Math.min(1, -lat * .25)); } a.passo(1 / 120, c); G.fisica.avanza(1 / 120); a.leggi(); if (k % 2 === 0) { G.cam.updateMatrixWorld(); G.ag.g.position.set(...a.pos); G.ag.g.quaternion.set(...a.quat); G.eff.aggiorna(1 / 60, a, G.cam, G.fisica.urti); G.fisica.urti.length = 0; if (!Array.isArray(cam)) G._tel.call(G.tel, 1 / 60, G.ag.g, a, 0); } }
      if (Array.isArray(cam)) G.tel.aggiorna = function () { const o = G.ag.g.position, k = this.c, d = k.position.constructor, f = (x, y, z) => new d(x * s, y * s, z * s).applyQuaternion(G.ag.g.quaternion).add(o); k.near = .1; k.fov = 42; k.position.copy(f(cam[0], cam[1], cam[2])); k.position.y = Math.max(k.position.y, H(k.position.x, k.position.z) + .4); k.lookAt(f(cam[3], cam[4], cam[5])); k.updateProjectionMatrix(); k.updateMatrixWorld(); };
    } else if (tipo === 'posto') { const P = t.posti.find(o => o.id === r[0]), D = +r[1] || P.raggio * 1.5, y = +r[2] || 3, c = Math.cos(P.rot), s = Math.sin(P.rot), x = P.x + s * D, z = P.z + c * D; metti(x, z, P.rot + Math.PI); G.tel.subito(); libera([x + s * 9 + c * 2, H(x + s * 9, z + c * 9) + y, z + c * 9 - s * 2], [P.x, P.y + 3, P.z], 55); }
    else if (tipo === 'aria') { const [x, z, y, mx, mz] = r[0].split(',').map(Number); metti(mx, mz, 0); libera([x, H(x, z) + y, z], [mx, H(mx, mz), mz], 55); }
    else if (tipo === 'cam') { const [x, y, z, mx, my, mz, f] = r[0].split(',').map(Number); metti(x, z, Math.atan2(mx - x, mz - z)); G.ag.g.visible = false; libera([x, H(x, z) + y, z], [mx, H(mx, mz) + my, mz], f || 55); }
    else if (tipo === 'strada') { const S = t.strade.find(s => s.nome === r[0]).pt, m = +r[1] || 0, q = S[Math.min(S.length - 1, m)]; metti(q.x, q.z, Math.atan2(q.tx, q.tz)); G.tel.subito(); }
    else throw new Error('scena sconosciuta: ' + tipo);
    if (tipo !== 'cam') G.ag.g.visible = true; for (const p of G.posti.lista) if (Math.hypot(p.x - a.pos[0], p.z - a.pos[2]) < 430 && !p.graf && !p.inCorso && !G.posti.trovati.has(p.mezzo)) await G.posti.parcheggia(p);
    const f0 = G.ren.info.render.frame; await new Promise(r => { const w = () => G.ren.info.render.frame > f0 + 9 ? r() : setTimeout(w, 40); w(); }); return G.stato();
  }, [tipo, r, def]);
  const file = n.replace(/[^a-z0-9-]+/gi, '_'); await p.screenshot({ path: `${out}/${file}.png` }); console.log(file, JSON.stringify(st, (k, v) => typeof v === 'number' ? +v.toFixed(1) : v));
}
console.log(err.length ? [...new Set(err)].join('\n').slice(0, 5000) : 'nessun errore'); await b.close();
