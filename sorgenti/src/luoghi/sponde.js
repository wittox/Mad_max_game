// Le ringhiere che fermano chi cammina: lastre sottili lungo gli stessi punti con cui si disegnano. Non sono fra i blocchi del luogo: fermano le persone, non le ruote e nemmeno la telecamera.
import { V } from '../attrezzi.js';
/** Una lastra per tratto. pt: i punti al piede della ringhiera; h: alta quanto si vede; giu: quanto scende sotto il pavimento; tagli = [tratto, da, a]: lì i correnti non ci sono più e si passa (si può anche cadere) */
export function sponde(pt, { h = 1.05, giu = .1, tagli } = {}) {
  const lastra = (a, b) => { const d = V.n([b[0] - a[0], 0, b[2] - a[2]]), u = [-d[2] * .04, 0, d[0] * .04]; return [a, b].flatMap(p => [-1, 1].flatMap(s => [-giu, h].map(y => [p[0] + u[0] * s, p[1] + y, p[2] + u[2] * s]))); }, o = [];
  for (let q = 1; q < pt.length; q++) { const a = pt[q - 1], b = pt[q]; if (tagli && tagli[0] === q) o.push(lastra(a, V.mix(a, b, tagli[1])), lastra(V.mix(a, b, tagli[2]), b)); else o.push(lastra(a, b)); } return o;
}
