# Come è fatto un luogo

Ogni luogo dove si trova un mezzo è un file `src/luoghi/<id>.js`. Gli attrezzi sono gli stessi dei mezzi: leggi `src/mezzi/LEGGIMI.md`, `src/attrezzi.js`, `src/pezzi.js`.
Assi: +Y su, metri, `y = 0` è il terreno (piatto entro il raggio del luogo). **L'origine è il punto dove è parcheggiato il mezzo, che guarda verso +Z; la strada arriva da +Z.**
Un corridoio largo 9 m da z = +raggio fino all'origine deve restare libero, e attorno all'origine 6 m liberi (il mezzo più grande è 4.8 x 9 x 5 m).

```js
import { Modello, TIPO, V, lim, mix, sm, curvaPunti, morbida, ruota, versoY } from '../attrezzi.js';
export default {
  id: 'distributore', raggio: 28,
  corpo() { const M = new Modello(); ...; return M.fine(); },
  basso: [1.2, 0],                       // fino a questa altezza la sabbia si ammucchia e la ruggine aumenta
  gusci: [ [[x,y,z], ...], ... ],        // blocchi solidi convessi (NON specchiati): muri, tubi grossi, carcasse. Le ruote ci possono salire. 4-16 punti l'uno, al massimo 60 blocchi
  fuochi: [{ p: [x,y,z], r: .35, l: 1.4, notte: true }], // fiamme (facoltative). notte: true per quelle che si accendono solo al buio: bidoni di pista, torce, lampade a olio. Senza, ardono sempre: alambicco, forgia, stufe, braciere di segnalazione, bidoni delle cucine. Lo stesso segno va sul loro chiarore (M.luci)
  fari: [],                              // facoltativo, riservato
};
```

Le parti sotto terra si possono fare (y negativa): servono per le cose mezze sepolte e per i pali su terreno non perfettamente piatto. Fai scendere sempre pali e muri fino a y = -1.5.
Il materiale dei luoghi ha già chiazze grandi, colature e sabbia in basso: basta scegliere colori e ruggine.
Niente cose sottili che da lontano spariscono o tremano: fili e cavi almeno 3 cm di raggio, aste 5 cm.

`src/luoghi/oggetti.js` esporta invece `{ nome: { corpo, gusci, basso, raggio }, ... }`: relitti e oggetti piccoli ripetuti lungo le strade. Origine a terra al centro dell'oggetto.

```
node prove/studio.mjs <id> <cartella> tre dietro fianco "cam:x,y,z,mx,my,mz,fov" --gusci --sagoma     # blocchi solidi in azzurro, auto blu nell'origine per le proporzioni
node prove/studio.mjs oggetti <cartella> tre --pezzo rampa
```

Limiti: 30.000 triangoli per luogo, 3.000 per oggetto (l'autobus 5.000).
