// Il pilota che si vede: una pelle sola che segue le ossa, mosse da Mosse.
import * as T from 'three';
import { OSSA, OSSO, OCCHI } from './pilota/scheletro.js';
import { Mosse, impugna, nellaMano } from './pilota/mosse.js';
import { INMANO } from './armi/forme.js';
import { materialePilota as LAMIERA } from './pilota/lamiera_materiale.js';

for (const id in INMANO) impugna(id, INMANO[id]);
const UNO = new T.Vector3(1, 1, 1), _p = new T.Vector3(), _q = new T.Quaternion(), _m = new T.Matrix4();
/** Il posto di guida di un mezzo: dove va l'origine del pilota (gli occhi stanno dove li mette la visuale interna) e lo stato da dare a Mosse */
export function postoDi(def) {
  const m = def.vista.siede; if (m && m.moto) return { r: [0, 0, 0], S: { dt: 0, bici: { ...m, perno: def.manubrio ? def.manubrio.perno : m.perno, inc: def.manubrio ? def.manubrio.inc : m.inc }, sterzo: 0, piega: 0, v: 0, vy: 0, aTerra: true, siede: 1, testa: [0, 0], suolo: null, volante: null } }; // in sella: le coordinate del pilota sono quelle della moto
  const e = def.vista.dentro, q = def.vista.siede || {}, v = def.volante, r = [e[0] - OCCHI[0], e[1] - OCCHI[1] - (q.giu || 0), e[2] - OCCHI[2]];
  return { r, S: { dt: 0, v: 0, aTerra: true, siede: 1, giro: 0, testa: [0, 0], suolo: null, schiena: q.schiena ?? .2, pedali: q.piedi && [q.piedi[0] - r[1], q.piedi[1] - r[2]], volante: v ? { c: v.p.map((x, i) => x - r[i]), inc: v.inc ?? .42, r: .172 * (v.s || 1), giro: 0 } : null } };
}

export class PilotaGrafica {
  /** G: il risultato di corpo(); ao: ombre di contatto (Uint8Array) o null */
  constructor(G, tex, scena, ao, M = Mosse, materiale) {
    const n = G.p.length / 3, g = new T.BufferGeometry(), at = (nome, a, k, norm = false) => g.setAttribute(nome, new T.BufferAttribute(a, k, norm)); at('position', G.p, 3); at('normal', G.n, 3); at('aCol', G.c, 3); at('aMat', G.m, 4); at('skinIndex', G.o, 4); at('skinWeight', G.w, 4); at('aZaino', G.z || new Uint8Array(n), 1); at('aAo', ao && ao.length === n ? ao : new Uint8Array(n).fill(210), 1, true); g.setIndex(new T.BufferAttribute(G.i, 1));
    this.g = new T.Group(); this.mat = materiale(tex); this.svela = { value: 1 }; this.seduto = { value: 0 }; { const m = this.mat, prima = m.onBeforeCompile; m.onBeforeCompile = s => { prima(s); s.uniforms.uSvela = this.svela; s.uniforms.uSeduto = this.seduto; s.vertexShader = 'attribute float aZaino; uniform float uSeduto;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n if (aZaino * uSeduto > .5) gl_Position = vec4(0., 0., -2., 1.);'); s.fragmentShader = 'uniform float uSvela;\n' + s.fragmentShader.replace('void main() {', 'void main() {\n if (uSvela < 1.) { vec2 q = floor(mod(gl_FragCoord.xy, 4.)); if (fract((q.x * 5. + q.y * 11.) * .0625 + .03) >= uSvela) discard; }'); }; } // con la telecamera addosso si dissolve, invece di riempire lo schermo
    const m = this.m = new T.SkinnedMesh(g, this.mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    this.ossa = OSSA.map(o => { const b = new T.Bone(), q = o.padre < 0 ? [0, 0, 0] : OSSA[o.padre].p; b.name = o.nome; b.position.set(o.p[0] - q[0], o.p[1] - q[1], o.p[2] - q[2]); return b; }); OSSA.forEach((o, i) => { if (o.padre < 0) m.add(this.ossa[i]); else this.ossa[o.padre].add(this.ossa[i]); });
    this.base = this.ossa[0].position.clone(); m.updateMatrixWorld(true); m.bind(new T.Skeleton(this.ossa)); this.g.add(m); this.scena = scena; scena.add(this.g); this.grosso = materiale === LAMIERA; this.mosse = new M();
  }
  /** S: vedi Mosse.passo */
  muovi(S) {
    const m = S.moto, g = this.g.parent; if (m && g) { const p = g.position, o = this.prima, h = Math.max(S.dt || 0, .004); m.q = [g.quaternion.x, g.quaternion.y, g.quaternion.z, g.quaternion.w]; m.vel = o ? [(p.x - o[0]) / h, (p.y - o[1]) / h, (p.z - o[2]) / h] : [0, 0, 0]; if (m.vel.some(x => Math.abs(x) > 90)) m.vel = [0, 0, 0]; this.prima = [p.x, p.y, p.z]; } // per quando la moto è per terra: come sta nel mondo e quanto striscia
    this.mosse.grosso = this.grosso; const a = this.mosse.passo(S); this.applica(a); this.giu = !!(this.mosse.cad && this.mosse.cad.w > .3); return a;
  }
  /** Dove la mano destra tiene l'arma, nel mondo: l'origine è la presa, +Z la canna, +Y l'alto. id: di quale arma (se manca, quella impugnata adesso) */
  mano(id, m = this._mano ||= new T.Matrix4()) { const k = nellaMano(id || (this.mosse.K && this.mosse.K.id)), o = this.ossa[OSSO.manoD]; o.updateWorldMatrix(true, false); return m.multiplyMatrices(o.matrixWorld, _m.compose(_p.set(...k.p), _q.set(...k.q), UNO)); }
  /** Come mano(), ma già pronta per il modello di INMANO: basta darla all'oggetto (matrixAutoUpdate = false) */
  arma(id, m = this._arma ||= new T.Matrix4()) { const k = nellaMano(id || (this.mosse.K && this.mosse.K.id)); return m.copy(this.mano(id)).multiply(_m.makeTranslation(-k.presa[0], -k.presa[1], -k.presa[2])); }
  applica(a) { const q = a.q; this.ossa.forEach((b, i) => b.quaternion.set(q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3])); this.ossa[0].position.set(this.base.x + a.radice[0], this.base.y + a.radice[1], this.base.z + a.radice[2]); }
  /** Dagli occhi del pilota la sua testa non si deve vedere (ma quando la moto è per terra si guarda da fuori) */
  testa(si) { si = si || this.giu; for (const b of this.ossa) if (b.name === 'testa' || b.name === 'collo') b.scale.setScalar(si ? 1 : .001); }
  elimina() { this.g.removeFromParent(); setTimeout(() => { this.m.geometry.dispose(); this.m.skeleton.dispose(); this.mat.dispose(); }, 2500); }
}
