// Apre il gioco in Chromium, guida un po' e fotografa. node prove/foto.mjs <cartella> [largo] [alto] [scene...]
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright'); const [out, W = '1280', H = '720', ...sc] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +W, height: +H } }); const err = [];
p.on('pageerror', e => err.push('ERR ' + e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall')) err.push(m.type() + ' ' + m.text().slice(0, 1800)); });
await p.addInitScript(() => { window.__fermaScala = true; localStorage.setItem('ruggine.impostazioni', JSON.stringify({ qualita: 1 })); });
const t0 = Date.now(); await p.goto(new URL('../../index.html', import.meta.url).href); await p.waitForSelector('#avvio.pronto, #errore:not([hidden])', { timeout: 90000 }).catch(() => err.push('NON PRONTO')); console.log('caricato in', Date.now() - t0, 'ms');
if (err.length) console.log(err.join('\n').slice(0, 6000));
const scene = { // indice sul percorso, comandi, secondi simulati, camera libera [dx,dy,dz,mx,my,mz]
  partenza: [8, {}, .3], corsa: [120, { gas: 1 }, 5], terra: [760, { gas: .8 }, 2.2, null, 16], sabbia: [1500, { gas: 1 }, 2.5, null, 14], roccia: [2010, { gas: .6 }, 2, null, 14], dentro: [200, { gas: .5 }, 2, 'dentro', 15], dentro2: [1180, { gas: .5 }, 1.5, 'dentro', 12], dentro3: [1700, { gas: .5 }, 1.5, 'dentro', 12],
  tre: [60, {}, .3, [3.6, 1.5, 4.6, 0, .6, 0]], fianco: [60, {}, .3, [5.6, 1.0, .1, 0, .65, 0]], dietro: [60, {}, .3, [-3.4, 1.7, -4.6, 0, .6, 0]], alto: [60, {}, .3, [-2.2, 4.2, 4.0, 0, .5, 0]], vicino: [60, {}, .3, [2.3, 1.0, 2.6, .5, .6, 1.2]], panorama: [900, {}, .3, [20, 26, -40, -60, 0, 90]], burnout: [60, { gas: 1, freno: 1 }, 2.5, [4.5, 1.3, -4.5, 0, .5, -1]], derapata: [780, { gas: 1, sterzo: 1 }, 1.7, [7, 1.6, 6, 0, .5, 0], 17] };
await p.click('#avvio'); await p.waitForTimeout(300);
for (const n of sc.length ? sc : Object.keys(scene)) {
  const [i, com, sec, cam, v0] = scene[n];
  const st = await p.evaluate(async ([i, com, sec, cam, v0]) => {
    const G = window.__gioco, t = G.terreno, q = t.percorso[i % t.percorso.length], a = G.auto, c = { sterzo: 0, gas: 0, freno: 0, ...com }; a.reset(q.x, q.z, Math.atan2(q.tx, q.tz)); if (v0) { a._f.Set(q.tx * v0, 0, q.tz * v0); a.corpo.SetLinearVelocity(a._f); for (const o of a.ruote) o.omega = v0 / .345; a.marcia = 2; }
    const agg = G.cmd.aggiorna; G.cmd.aggiorna = function () { agg.call(this, 0); Object.assign(this, c); }; G.tel.dentro = cam === 'dentro'; G.tel.subito(); if (G._tel) G.tel.aggiorna = G._tel; G._tel = G.tel.aggiorna;
    const N = Math.round(sec * 120), cor = G.terreno.percorso; for (let k = 0; k < N; k++) { if (!('sterzo' in com) && a.kmh > 5) { let m = 1e9, j = 0; for (let z = 0; z < cor.length; z += 3) { const d = (cor[z].x - a.pos[0]) ** 2 + (cor[z].z - a.pos[2]) ** 2; if (d < m) { m = d; j = z; } } const w = cor[(j + 14) % cor.length], dx = w.x - a.pos[0], dz = w.z - a.pos[2], lat = dx * a.R[0] + dz * a.R[2]; c.sterzo = Math.max(-1, Math.min(1, -lat * .25)); } a.passo(1 / 120, c); G.fisica.avanza(1 / 120); a.leggi(); if (k % 2 === 0) { G.cam.updateMatrixWorld(); G.eff.aggiorna(1 / 60, a, G.cam, G.fisica.urti); G.fisica.urti.length = 0; G.ag.g.position.set(...a.pos); G.ag.g.quaternion.set(...a.quat); if (cam === null || cam === undefined || cam === 'dentro') G._tel.call(G.tel, 1 / 60, G.ag.g, a, 0); } }
    if (Array.isArray(cam)) G.tel.aggiorna = function () { const o = G.ag.g.position, k = this.c, d = k.position.constructor, f = (x, y, z) => new d(x, y, z).applyQuaternion(G.ag.g.quaternion).add(o); k.near = .1; k.fov = 42; k.position.copy(f(cam[0], cam[1], cam[2])); k.position.y = Math.max(k.position.y, t.altezza(k.position.x, k.position.z) + .4); k.lookAt(f(cam[3], cam[4], cam[5])); k.updateProjectionMatrix(); k.updateMatrixWorld(); };
    const f0 = G.ren.info.render.frame; await new Promise(r => { const w = () => G.ren.info.render.frame > f0 + 2 ? r() : setTimeout(w, 40); w(); }); return G.stato();
  }, [i, com, sec, cam, v0]);
  await p.screenshot({ path: `${out}/${n}.png` }); console.log(n, JSON.stringify(st, (k, v) => typeof v === 'number' ? +v.toFixed(1) : v));
}
console.log(err.length ? err.join('\n').slice(0, 5000) : 'nessun errore'); await b.close();
