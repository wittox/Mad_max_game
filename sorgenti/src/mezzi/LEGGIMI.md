# Come è fatto un mezzo

Prima di tutto leggi `src/MONDO.md`: dice da dove viene ogni mezzo, di quali pezzi è fatto e che cosa in questo mondo non esiste (pezzi di animale, elettronica accesa, robot, luci al neon).
I pezzi di recupero già pronti (portiere, cofani, fianchi d'autobus, lama spazzaneve, guardrail, argani, taniche, teli) stanno in `src/recupero/carrozzeria.js` e `src/recupero/strada.js`, con il loro `LEGGIMI.md`.

Ogni mezzo è un file `src/mezzi/<id>.js` che esporta un oggetto. Tutto è costruito con il codice, niente file esterni.
Assi: **+Z avanti, +Y su, +X a sinistra**. Metri, chili, Newton. `y = 0` è il terreno con il mezzo fermo sulle sue ruote.

```js
import { Modello, TIPO, V, lim, mix, sm, curvaPunti, morbida, ruota, versoY } from '../attrezzi.js';
import { ruotaMezzo, motoreV, sedile } from '../pezzi.js';
import { portiera, cofano } from '../recupero/carrozzeria.js'; // e strada.js
export default {
  id: 'toro', nome: 'Toro',
  P: { ...fisica, vedi sotto... },
  corpo() { const M = new Modello(); ...; return M.fine(); },          // tutto ciò che è fisso alla cassa, telaio e interni compresi
  vetri() { const M = new Modello(); M.mat([.03,.035,.035], .12, 0, 0, 0); ...; return M.fine(); }, // oppure null
  ruote: [() => ruotaMezzo({...}), () => ruotaMezzo({...})],           // una per asse (l'ultima vale anche per gli assi dopo)
  mozzi: [null, () => ...],                                            // facoltativo: pezzi che sterzano con la ruota ma non girano (centrati sulla ruota)
  sosp: [ ... ],                                                       // pezzi delle sospensioni che si muovono da soli, vedi sotto
  scorte: [{ p: [x,y,z], rot: [rx,ry,rz], asse: 0, s: 1 }],            // ruote di scorta
  volante: { p: [.37,.895,.305], inc: .42, s: 1 },                     // raggio .172 x s; inc = inclinazione in radianti
  strumenti: { p: [.37,.872,.418], inc: -.12, s: 1, max: 220, giri: 7 }, // quadro largo .30 x s con tachimetro e contagiri che funzionano
  tergi: { x: [.38,-.22], y: .93, r: .33, z: .02 },                    // facoltativo: archi puliti sul parabrezza (centri x, altezza dei perni, raggio, z minima)
  cintura: 1.02,                                                       // altezza del bordo basso dei vetri (sotto sono più sporchi)
  basso: [.62, .32],                                                   // zona bassa che prende più ruggine e polvere: da questa altezza in giù
  vista: { dist: 5.7, alt: 2.02, mira: 1.02, dentro: [.37,1.125,-.33], inc: .075, // telecamera dietro (distanza, altezza, altezza guardata) e occhi del guidatore
    siede: { piedi: [.49,.46], schiena: .42, giu: .04 } }, // dove tiene i piedi (altezza, avanti), quanto è sdraiato (radianti), di quanto abbassa la testa sotto il tetto
  ombra: [.62, 2.0],                                                   // mezza larghezza e mezza lunghezza dell'ombra scura sotto la pancia (circa carreggiata interna x passo)
  fiamme: [{ p, d, r, l, quando: 'cambio'|'gas'|'getto', due: true }], // 'cambio' = botto quando cambia, 'gas' = continua a tavoletta, 'getto' = turbina
  fumo: [{ p, due: true, col: [.05,.045,.04], quanto: 1 }],            // fumo nero dagli scarichi quando si accelera
  prove: { t60: [a,b], t100: [a,b], frena: [a,b], vmax: [a,b], pendenza: gradi, gradino: metri }, // numeri che prove/mezzo.mjs controlla
};
```

## Attrezzi (`src/attrezzi.js`, leggilo: è corto)

`M.vernice(col, ruggine, ruvidità)`, `M.ferro(ruggine)`, `M.cromo()`, `M.gomma()`, `M.stoffa(col)`, `M.caldo()` scelgono il materiale di ciò che viene dopo.
`ruggine` va da 0 a 1: la vernice si scrosta da sola dove c'è, con chiazze e bordi. `TIPO.FARO` e `TIPO.STOP` si accendono (di notte i fari illuminano la strada dal punto in cui stanno le lampade `FARO` con z positiva).
Forme: `scatola`, `tubo`, `tornio`, `griglia`, `poli`, `piastra` (lamiera ritagliata, con buchi), `punta`, `catena`, `faro`, `fusto`, `tanica`, `bullone`, `bulloni`, `saldatura`, `cavo`.
`M.due(() => {...})` fa il pezzo a sinistra e lo specchia a destra. `M.con(posizione, rotazione, scala, () => {...})` sposta tutto quello che c'è dentro; `M.destra(() => {...})` mette solo a destra un pezzo fatto per il lato sinistro.
Pezzi grossi in `src/pezzi.js`: `ruotaMezzo`, `motoreV`, `sedile`. Lamiere strappate, travi, reticoli, reti e mucchi in `src/grandi.js`.

**Verso delle facce.** Ogni forma deve guardare fuori. In `griglia(f, ni, nj)` la faccia guarda verso (d/di) x (d/dj); se è al contrario metti `gira: true`. Se un pezzo viene nero o si vede dentro, è quello.

## Fisica (`P`)

```js
P: {
  massa: 2600, inerzia: [beccheggio, imbardata, rollio],   // circa massa/12 x (lungo² + alto²), massa/12 x (lungo² + largo²), massa/12 x (largo² + alto²), poi x 0.9
  baricentro: [0, altezza, z],                              // basso quanto basta perché in curva scivoli invece di ribaltarsi
  aereo: { cxA: 1.4 },                                      // schiaccia: carico aerodinamico, facoltativo
  assi: [ { z, x, r, largo, inerzia, sterza: 1, trazione: .5, freno: Nm per ruota, molla, compr, estens, barra, finecorsa, aderenza: 1, attacco, su, giu }, ... ],
  // z posizione, x metà carreggiata (centro della gomma), r raggio, largo mezza larghezza della gomma (come b di ruotaMezzo), attacco altezza dell'attacco a riposo (almeno r + su + .1),
  // su e giu = corsa della sospensione dal riposo. trazione: la somma fra gli assi fa 1. inerzia della ruota: circa .7 x massa ruota x r²
  ruota: { rilassamento: .32, sensibilitaCarico: .09 },
  motore: { coppia: [[giri, Nm], ...], minimo, limite, inerzia, attrito: [16, .0145] },
  cambio: { rapporti: [...], retro: -2.2, finale: 3.2, rendimento: .86, tempoCambiata: .34, attesaMinima: .9, salita: [giri piano, giri a tavoletta], scalata: [..], convertitore: { capacita, moltiplica: 1.75, blocco: 14 }, differenziale: { precarico, rigidezza, massimo, centrale } },
  freni: { stazionamento, accompagna }, sterzo: { angoloMax, margine: 1.12, andata: 3.4, andataVeloce: 2.3, ritorno: 5, autoallineamento: .62 },
  aiuto: { imbardata, tagliaGas: .62, slipMax: 2.6, massimo },
  gusci: [ [[x,y,z], ...], ... ],                           // blocchi convessi per gli urti: ogni punto con x > 0 vale anche a destra. 2-4 blocchi, 8-16 punti l'uno
  razzo: { forza: N, da: .85, accende: .8, spegne: .5 },    // facoltativo: spinta sulla cassa oltre quel gas
}
```

Guarda `AUTO` in `src/parametri.js` (Ruggine) come punto di partenza: 1700 kg, 1.3 Hz di molla, 500 Nm. Per un mezzo più pesante scala con il peso: molle, ammortizzatori, barre, `finecorsa` (circa 600 x chili sulla ruota), freni, `stazionamento`, `precarico` e `massimo` del differenziale, `aiuto.imbardata` e `aiuto.massimo` (6500 per Ruggine).
`capacita` del convertitore: coppia massima / (giri di stallo in rad/s)²; Ruggine 500 / 271² = .0068, stallo a 2600 giri.
Molla in N/m per ruota = chili sulla ruota x (6.283 x frequenza)²; ammortizzatore = 2 x smorzamento x 6.283 x frequenza x chili.

## Sospensioni che si vedono (`sosp`)

Pezzi stirati a ogni fotogramma fra un punto della cassa (`su`, coordinate assolute lato sinistro) e un punto vicino alla ruota (`giu`, relativo al centro della ruota sinistra: x negativo = verso l'interno). Sono sempre in coppia, sinistra e destra.
- `{ t: 'coil', asse, su, giu, r, molla, giri, filo, col, colMolla, da, a }` ammortizzatore con la molla attorno (`r` corpo, `molla` raggio della spirale)
- `{ t: 'ammo', asse, su, giu, r, col }` solo ammortizzatore; `{ t: 'molla', asse, su, giu, r, giri, filo, col }` solo molla
- `{ t: 'braccio', asse, su, giu, r, col, scatolato: 1.6 }` tubo con gli snodi; scatolato = braccio panciuto; `suRuota: true` se anche l'altro capo segue la ruota
- `{ t: 'ponte', asse, r, diff, dentro, y, z, punte: true }` assale rigido fra le due ruote (uno solo)

## Provare

```
node prove/studio.mjs <id> <cartella> tre dietro fianco muso gioco dentro   # foto + controlli sulla geometria (5 secondi)
node prove/studio.mjs <id> <cartella> "cam:x,y,z,mx,my,mz,fov" --w 900 --h 600   # da un punto qualsiasi
   altre opzioni: --su .3 (ruote compresse di .3 m), --incrocia (una su e una giù), --sterzo .5, --fiamme 1, --notte (luna e fari accesi), --tempo 5.4 (un altro istante per fuoco e fumo), --rovesci (facce al contrario in viola)
node prove/studio_pilota.mjs <cartella> guida@lato guida@fronte guida@sopra --mezzo <id>   # chi guida, seduto al volante
node prove/mezzo.mjs <id>                                                   # prova su strada, 3 secondi: tutto deve dire ok
```

Dopo aver cambiato la forma: `node strumenti/genera_ao.mjs <id>` (ombre di contatto), `node strumenti/miniature.mjs <id>` (figurina del garage), `node build.mjs`.

Limiti, per i telefoni: `corpo` al massimo 45.000 triangoli, ogni ruota 6.000 (5.000 con sei ruote).

## La moto

`moto: true` e `P.moto`: due contatti per asse a `x = ±.02` (il resto del gioco vede sempre quattro ruote), in piedi la tiene `equilibrio` in `src/veicolo.js`.

```js
P.moto: { piega: 50, impenna: 17, coda: 10, mai: 26, cade: 7.5, giu: 1.5, posa: 10 }
// gradi di piega al massimo, muso su da sola in prima, coda su frenando, oltre quanti gradi il muso viene riportato giù;
// metri al secondo persi in un colpo che la buttano giù, secondi per terra, inclinazione sul cavalletto (a sinistra)
manubrio: { perno, inc, corpo() }    // disegnato dritto, coordinate della moto. Gira attorno all'asse di sterzo; dal perno in giù, fra 16 e 30 cm lungo l'asse, la forma passa da ferma a scorrevole con la sospensione: i foderi e il parafango salgono con la ruota, piastre, faro e manopole no
cavalletto: { perno, corpo(), chiuso: 1.5 }   // facoltativo: disegnato aperto; quando si guida ruota di `chiuso` radianti attorno a X sul perno
```

Da fuori si leggono: `auto.rollio` (radianti, positivo = piegata a destra), `auto.muso` (muso su rispetto alla strada), `auto.caduta` (secondi per terra, 0 = in piedi), `auto.alza` (`{ t: 0..1 }` mentre si rialza), `auto.nCadute`, `auto.motivo`.
Prova: `node prove/moto.mjs [minuti] [seme]`.
