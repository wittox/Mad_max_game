// I ciak da registrare con strumenti/gira.mjs. da: [x, z, rotta]; via: punti da seguire [x, z, velocità?]; com(t, v): comandi che vincono su quelli della via
export const CIAK = {
  // Polvere parte: gomme che girano a vuoto, poi l'auto scatta e sbanda
  partenza: { da: [897, -104, .20], dura: 5, via: [[905, -60], [908, -20], [908, 60], [904, 140]], vmax: 30, com: (t, v) => t < .35 ? { gas: 0, freno: 1, sterzo: 0 } : t < 1.25 ? { gas: 1, freno: 1, sterzo: 0 } : t < 1.9 ? { gas: 1, freno: 0, sterzo: .45 } : { freno: 0, gas: 1 } },
  // giù dalla cresta: due secondi in aria
  duna: { da: [1574, 1036, 1.69], v0: 17, prima: 1.6, dura: 5.2, via: [[1641, 1028], [1700, 1021], [1800, 1009]], vmax: 23.6, com: (t, v) => v.ruote.some(o => o.aTerra) ? {} : { sterzo: 0, gas: .4, freno: 0 } },
  // curva larga in derapata sulla sabbia
  derapata: { da: [905, 590, 0], v0: 19, prima: .4, dura: 4.6, com: (t, v) => t < 0 ? { gas: 1 } : t < 2.1 ? { gas: 1, sterzo: 1 } : t < 3.1 ? { gas: .8, sterzo: -.5 } : { gas: 1, sterzo: -.1 } },
  // sulla cresta affilata, di profilo contro il cielo
  cresta: { da: [1656, 1462, .05], v0: 13, prima: .3, dura: 6.5, via: [[1657, 1492], [1644, 1514], [1632, 1531], [1627, 1551], [1614, 1565], [1596, 1571], [1576, 1567], [1559, 1558], [1544, 1546]], vmax: 18 },
  // arriva e si pianta in una nuvola di polvere
  frenata: { da: [905, 480, .1], v0: 24, prima: .5, dura: 4.2, com: t => t < .9 ? { gas: .6 } : { gas: 0, freno: 1, sterzo: t < 1.7 ? .5 : 0 } },
  // la cresta lunga: accanto le corre la Madre (scena 8)
  lunga: { da: [1168, 1519, -1.2], v0: 14, prima: .6, dura: 10.5, via: [[1149, 1532], [1130, 1530], [1110, 1532], [1091, 1531], [1078, 1518], [1065, 1502], [1046, 1499], [1026, 1503], [1007, 1508], [987, 1513], [967, 1515], [953, 1529]], vmax: 17 },
  // la caccia: dritto e veloce, le pulci sotto le ruote, poi il paguro in pieno
  corsa: { da: [905, 500, 0], v0: 21, prima: .3, dura: 8, via: [[904, 540], [906, 575], [903, 615], [905, 660], [904, 720], [904, 800]], vmax: 26, com: (t, v) => { const colpo = (T, k, su) => { if (t >= T && t < T + 1 / 120 - 1e-6) { v._f.Set(v.vel[0] * k, v.vel[1] + su, v.vel[2] * k); v.corpo.SetLinearVelocity(v._f); } }; for (const T of [1.15, 1.40, 1.65, 2.25, 2.45]) colpo(T, .985, .55); colpo(4.9, .70, 1.5); return {}; } },
};
