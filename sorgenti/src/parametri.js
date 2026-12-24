// TUTTI i parametri di guida stanno qui. Cambia un numero, rilancia "npm run build" e riprova.
// Unità: metri, chili, secondi, Newton. Assi dell'auto: +Z avanti, +Y su, +X a sinistra.

export const AUTO = {
  massa: 1700,
  inerzia: [2500, 2850, 640],        // beccheggio (X), imbardata (Y), rollio (Z)
  baricentro: [0, 0.50, 0.10],       // da terra, a metà passo; z positivo = più peso davanti
  passoAnt: 1.42, passoPost: -1.42,  // posizione degli assi
  carreggiataAnt: 0.775, carreggiataPost: 0.785, // metà carreggiata
  aereo: { cxA: 0.98, portanza: 0.05 },

  sospensione: {
    attacco: 0.62,                   // altezza dell'attacco sopra il terreno, a riposo
    corsaSu: 0.13, corsaGiu: 0.15,   // escursione attorno alla posizione di riposo
    mollaAnt: 28500, mollaPost: 25500,        // N/m per ruota
    compressAnt: 2100, compressPost: 1950,    // ammortizzatore in compressione (N·s/m)
    estensAnt: 3700, estensPost: 3400,        // ammortizzatore in estensione
    barraAnt: 15000, barraPost: 6500,         // barre antirollio (N/m)
    finecorsa: 260000,                        // tampone di gomma a fine corsa
  },

  ruota: {
    raggio: 0.345, inerzia: 1.7,
    aderenzaAnt: 1.0, aderenzaPost: 1.18,     // gomme dietro più larghe: in salita e sulla sabbia fanno la differenza
    rilassamento: 0.32,                       // metri percorsi prima che la gomma "morda"
    sensibilitaCarico: 0.09,                  // più carico = un po' meno aderenza relativa
  },

  motore: {
    // giri/min, Nm. Potenza massima circa 300 CV a 5000 giri.
    coppia: [[600, 300], [1000, 375], [1600, 435], [2400, 480], [3200, 500], [4000, 482], [4600, 452], [5000, 422], [5400, 372], [5800, 290]],
    minimo: 760, limite: 5650,
    inerzia: 0.24,
    attrito: [16, 0.0145],                    // freno motore: Nm fissi + Nm per giro/min
  },

  cambio: {
    rapporti: [2.46, 1.46, 1.0], retro: -2.18, finale: 3.25,
    rendimento: 0.86,
    tempoCambiata: 0.34, attesaMinima: 0.9,
    salita: [2500, 5250],                     // giri di cambiata: gas appena sfiorato / a tavoletta
    scalata: [1250, 3300],
    convertitore: { capacita: 0.0068, moltiplica: 1.75, blocco: 14 },
    differenziale: { precarico: 90, rigidezza: 60, massimo: 900 },
  },

  freni: { ant: 1720, post: 860, stazionamento: 700, accompagna: 260 },  // Nm per ruota: a fondo / da ferma / senza pedali sotto i 16 km/h

  sterzo: {
    angoloMax: 34,                            // gradi, da fermo
    margine: 1.12,                            // quanto oltre il limite delle gomme si può sterzare
    andata: 3.4, andataVeloce: 2.3,           // rapidità verso la freccia (1/s): piano / a 150 km/h
    ritorno: 5.0,                             // rapidità con cui torna al centro
    autoallineamento: 0.62,                   // le ruote seguono da sole la direzione della sbandata
  },

  // Aiuto alla stabilità: leggero, si spegne dalle impostazioni.
  aiuto: { imbardata: 5200, tagliaGas: 0.62, slipMax: 2.6 },
};

// Le superfici. picco = aderenza massima, scivola = quota che resta quando la gomma slitta.
export const SUPERFICI = [
  { nome: 'asfalto', aderenza: 0.98, scivola: 0.80, slipPicco: 0.105, angoloPicco: 8.0, rotolamento: 0.014, scavo: 0.0, ruvido: 0.006, polvere: 0.05 },
  { nome: 'terra',   aderenza: 0.70, scivola: 0.86, slipPicco: 0.19,  angoloPicco: 12.5, rotolamento: 0.030, scavo: 0.01, ruvido: 0.014, polvere: 0.75 },
  { nome: 'sabbia',  aderenza: 0.55, scivola: 0.95, slipPicco: 0.34,  angoloPicco: 17.0, rotolamento: 0.082, scavo: 0.10, ruvido: 0.012, polvere: 1.0 },
  { nome: 'roccia',  aderenza: 0.82, scivola: 0.84, slipPicco: 0.13,  angoloPicco: 9.5, rotolamento: 0.022, scavo: 0.0, ruvido: 0.030, polvere: 0.28 },
  { nome: 'sale',    aderenza: 0.84, scivola: 0.88, slipPicco: 0.15,  angoloPicco: 10.0, rotolamento: 0.016, scavo: 0.0, ruvido: 0.004, polvere: 0.45 },
];
export const NS = SUPERFICI.length;

/** Assi del mezzo, da davanti a dietro: quelli scritti in P.assi, oppure i due ricavati dalle voci semplici di sopra.
 *  Ogni asse: z posizione, x metà carreggiata, r raggio ruota, largo mezza larghezza della gomma, inerzia della ruota, sterza (1 sì, 0 no, negativo = al contrario),
 *  trazione (quota della coppia), freno (Nm per ruota), molla, compr, estens, barra, aderenza, attacco (altezza dell'attacco a riposo), su e giu (corsa). */
export function assiDi(P) {
  const S = P.sospensione || {}, R = P.ruota || {}, base = { finecorsa: S.finecorsa, r: R.raggio, inerzia: R.inerzia, largo: 0.12, sterza: 0, trazione: 0, freno: 0, barra: 0, aderenza: 1 };
  if (P.assi) return P.assi.map(a => ({ ...base, ...S, ...a }));
  return [{ ...base, largo: 0.118, z: P.passoAnt, x: P.carreggiataAnt, sterza: 1, freno: P.freni.ant, molla: S.mollaAnt, compr: S.compressAnt, estens: S.estensAnt, barra: S.barraAnt, aderenza: R.aderenzaAnt, attacco: S.attacco, su: S.corsaSu, giu: S.corsaGiu },
    { ...base, largo: 0.143, z: P.passoPost, x: P.carreggiataPost, trazione: 1, freno: P.freni.post, molla: S.mollaPost, compr: S.compressPost, estens: S.estensPost, barra: S.barraPost, aderenza: R.aderenzaPost, attacco: S.attacco, su: S.corsaSu, giu: S.corsaGiu }];
}

export const PASSO = 1 / 120;  // passo fisso della fisica
export const GRAVITA = 9.81;
