// Lo scheletro del pilota. Posa di costruzione: in piedi, piedi a terra (y = 0), guarda verso +Z, braccia aperte in giù a 45 gradi.
// Metri. +X è la SUA sinistra (nomi che finiscono in S), le ossa di destra (D) sono lo specchio. Nella posa di costruzione tutte le rotazioni sono zero.
const M = ([x, y, z]) => [-x, y, z];
const S = [ // nome, padre, punto attorno a cui gira
  ['bacino', null, [0, .965, 0]], ['vita', 'bacino', [0, 1.075, -.005]], ['petto', 'vita', [0, 1.255, -.015]], ['collo', 'petto', [0, 1.485, -.020]], ['testa', 'collo', [0, 1.580, .005]],
];
const LATO = [
  ['spalla', 'petto', [.045, 1.440, -.005]], ['braccio', 'spalla', [.185, 1.435, -.020]], ['gomito', 'braccio', [.385, 1.235, -.025]], ['mano', 'gomito', [.565, 1.055, .000]],
  ['coscia', 'bacino', [.095, .925, .000]], ['ginocchio', 'coscia', [.105, .505, .012]], ['caviglia', 'ginocchio', [.110, .095, -.025]], ['punta', 'caviglia', [.115, .030, .105]],
  // la stoffa: due pezzi per ogni falda dello spolverino, dietro (falda) e davanti (lembo). Si muovono da sole, spinte dalle gambe e dal vento
  ['falda', 'bacino', [.100, .900, -.105]], ['falda2', 'falda', [.115, .640, -.135]], ['lembo', 'bacino', [.140, .900, .075]], ['lembo2', 'lembo', [.155, .640, .085]],
];
for (const l of ['S', 'D']) for (const [n, p, q] of LATO) S.push([n + l, LATO.some(x => x[0] === p) ? p + l : p, l === 'S' ? q : M(q)]);
S.push(['sciarpa', 'petto', [-.070, 1.440, -.115]], ['sciarpa2', 'sciarpa', [-.085, 1.270, -.160]]); // il capo della sciarpa che pende dietro
/** [{ nome, padre: indice o -1, p: [x, y, z] }] */
export const OSSA = S.map(([nome, padre, p]) => ({ nome, padre: padre === null ? -1 : S.findIndex(x => x[0] === padre), p }));
/** Indice di un osso dal nome */
export const OSSO = Object.fromEntries(OSSA.map((o, i) => [o.nome, i]));
export const ALTEZZA = 1.80, OCCHI = [0, 1.665, .085]; // statura con gli stivali; punto fra gli occhi
