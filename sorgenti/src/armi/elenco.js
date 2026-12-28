// Le armi: solo dati (vedi motore.js). danno per colpo; cadenza: colpi al secondo (0 = continuo, danno al secondo); lungo: gittata in metri; v: velocità del colpo (0 = arriva subito); scalda: quanto calore a colpo (o al secondo), raffredda al secondo
// modo: 'colpo' (vola), 'pallini' (a raggiera, subito), 'raggio' (continuo), 'getto' (fiamme: v è la velocità della lingua), 'lancio' (parabola e scoppio), 'maglio'. g: gravità del colpo in volo; largo: apertura in radianti; grosso: mezzo spessore del colpo; urta: m/s che dà a un bidone vuoto
// arde, brace, piazza: fuoco che resta a terra (secondi, danno al secondo, raggio); incendia: [danno al secondo, secondi] addosso alla bestia; contro: quanto conta contro quella bestia (il guscio del paguro para, le pulci no; sulla scocca pensa già a tutto il motore delle bestie); passa: quante pulci trapassa
export const ARMI = {
  balestrone: { nome: 'Balestrone', modo: 'colpo', danno: 30, cadenza: 2, lungo: 90, v: 95, g: 5, tipo: 'punta', urta: 6, passa: 2, scalda: .07, raffredda: .30, contro: { paguro: .36, madre: .75 } },
  chiodi: { nome: 'Sparachiodi', modo: 'colpo', danno: 6, cadenza: 12, lungo: 55, v: 80, g: 5, largo: .022, tipo: 'punta', urta: .9, scalda: .022, raffredda: .32, contro: { paguro: .4 } },
  maglio: { nome: 'Maglio', modo: 'maglio', danno: 140, cadenza: .9, lungo: 3.2, v: 0, tipo: 'urto', spinta: 14, urta: 12, scalda: .16, raffredda: .30, contro: { paguro: .4, madre: 1.5 } },
  specchio: { nome: 'Specchio', modo: 'raggio', danno: 55, cadenza: 0, lungo: 70, v: 0, tipo: 'fuoco', scalda: .20, raffredda: .34, contro: { paguro: .5 } },
  arpione: { nome: 'Arpione', modo: 'colpo', danno: 75, cadenza: .9, lungo: 80, v: 70, g: 5, grosso: .06, tipo: 'punta', spinta: -7, urta: 7, cavo: 1.2, scalda: .15, raffredda: .30, contro: { paguro: .3, madre: .7 } },
  bidoni: { nome: 'Bidoni', modo: 'lancio', danno: 110, cadenza: .6, lungo: 60, v: 26, g: 9.81, grosso: .3, raggio: 5.5, tipo: 'botto', spinta: 9, arde: 2.5, brace: 12, piazza: 2.2, scalda: .20, raffredda: .28, contro: { paguro: .36, madre: .7 } },
  fiamme: { nome: 'Fiamme', modo: 'getto', danno: 60, cadenza: 0, lungo: 12, v: 17, tipo: 'fuoco', incendia: [10, 3], scalda: .18, raffredda: .34, contro: { paguro: .8, madre: 1.2 } },
  doppietta: { nome: 'Doppietta', modo: 'pallini', danno: 9, pallini: 8, cadenza: 3.2, colpi: 2, ricarica: 1.1, lungo: 28, v: 0, largo: .05, tipo: 'pallini', spinta: 3, urta: .8, scalda: .08, raffredda: .30, contro: { paguro: .3, madre: .47 } },
  balestra: { nome: 'Balestra', modo: 'colpo', danno: 28, cadenza: 1.4, lungo: 60, v: 70, g: 5, tipo: 'punta', urta: 4.5, passa: 1, scalda: .06, raffredda: .30, contro: { paguro: .45 } },
  chiodi_mano: { nome: 'Sparachiodi', modo: 'colpo', danno: 5, cadenza: 10, lungo: 28, v: 60, g: 5, largo: .025, tipo: 'punta', urta: .8, scalda: .026, raffredda: .32, contro: { paguro: .45 } },
  fiamme_mano: { nome: 'Cannello', modo: 'getto', danno: 45, cadenza: 0, lungo: 7, v: 13, tipo: 'fuoco', incendia: [10, 3], scalda: .20, raffredda: .34 },
  molotov: { nome: 'Bottiglie', modo: 'lancio', danno: 60, cadenza: .7, lungo: 24, v: 17, g: 9.81, grosso: .1, raggio: 3, tipo: 'fuoco', arde: 4, brace: 20, piazza: 3, scalda: .16, raffredda: .28, contro: { paguro: .45 } },
};
/** L'arma di ogni mezzo, e quelle di chi va a piedi nell'ordine in cui si cambiano */
export const MONTATE = { ruggine: 'balestrone', toro: 'chiodi', ariete: 'maglio', stambecco: 'specchio', scorpione: 'arpione', mammut: 'bidoni', cerasta: 'fiamme', moto: 'doppietta' };
export const AMANO = ['balestra', 'chiodi_mano', 'fiamme_mano', 'molotov'];
