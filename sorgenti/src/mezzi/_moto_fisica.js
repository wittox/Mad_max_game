// La fisica della moto. Due contatti per asse a x = ±.02: per tutto il resto del gioco ha quattro ruote, ma sta in piedi grazie a P.moto (vedi equilibrio in ../veicolo.js).
// Massa: 230 kg la moto e 85 chi guida. Davanti r .345 a z .80, dietro r .345 a z -.76.
export const P = {
  massa: 315, inerzia: [74, 64, 34], baricentro: [0, .60, .02],
  aereo: { cxA: .54, schiaccia: .22 },
  assi: [
    { z: .80, x: .02, r: .345, largo: .055, inerzia: .42, sterza: 1, freno: 306, molla: 7300, compr: 430, estens: 900, aderenza: 1.16, attacco: .60, su: .12, giu: .13 },
    { z: -.76, x: .02, r: .345, largo: .075, inerzia: .55, trazione: 1, freno: 133, molla: 7900, compr: 470, estens: 980, aderenza: 1.26, attacco: .60, su: .11, giu: .12 },
  ],
  sospensione: { finecorsa: 62000 },
  ruota: { rilassamento: .24, sensibilitaCarico: .05 },
  // due cilindri grossi: coppia piena già in basso, circa 80 CV
  motore: { coppia: [[600, 70], [1100, 94], [1800, 108], [2800, 114], [3800, 113], [4800, 107], [5800, 97], [6600, 86], [7200, 70], [7600, 40]], minimo: 950, limite: 7350, inerzia: .045, attrito: [5, .0026] },
  cambio: { rapporti: [2.52, 1.78, 1.36, 1.12, .96], retro: -2.3, finale: 4.85, rendimento: .88, tempoCambiata: .16, attesaMinima: .55, salita: [3000, 6900], scalata: [1700, 4300],
    convertitore: { capacita: .00125, moltiplica: 1.35, blocco: 14 }, differenziale: { precarico: 200, rigidezza: 200, massimo: 200 } },
  freni: { stazionamento: 150, accompagna: 42 },
  sterzo: { angoloMax: 35, margine: .72, andata: 6.0, andataVeloce: 4.6, ritorno: 7.5, autoallineamento: .45 },
  aiuto: { imbardata: 330, tagliaGas: .85, slipMax: 2.2, massimo: 620, volo: 1.7 },
  // piega: gradi al massimo; impenna e coda: di quanto si alza da sola davanti (gas a fondo in prima) e dietro (frenando); mai: oltre questi gradi il muso viene riportato giù
  // cade: metri al secondo persi in un colpo solo che la buttano giù; giu: quanto resta per terra; posa: inclinazione sul cavalletto (a sinistra)
  moto: { piega: 50, impenna: 17, coda: 10, mai: 26, cade: 7.5, giu: 1.5, posa: 10 },
  // i blocchi delle ruote stanno dentro la gomma anche a sospensione tutta schiacciata (più .12): alla partenza di una rampa deve lavorare la ruota, non il blocco
  gusci: [
    [[.10, .27, .30], [.10, .27, -.30], [.20, .36, .22], [.20, .36, -.24], [.21, .56, .24], [.17, .84, .30], [.17, .84, -.50], [.13, .62, -.72], [.10, .95, .42]],   // motore, serbatoio, sella
    [[.055, .42, 1.10], [.055, .29, .80], [.055, .52, 1.08], [.075, .70, .80], [.10, .90, .66], [.10, .78, .40], [.06, .36, .52]],                                // ruota davanti e forcella
    [[.075, .42, -1.06], [.075, .29, -.76], [.075, .52, -1.06], [.10, .80, -.96], [.10, .40, -.40]],                                                              // ruota dietro e codone
    [[.38, 1.06, .36], [.38, 1.12, .36], [.12, .96, .52], [.12, 1.16, .50], [.10, .92, .30]],                                                                    // manubrio
  ],
};
