# Ruggine

Gioco di guida 3D nel deserto, in un solo file HTML. Si apre nel browser, su telefono (tenuto di lato) e su PC. Non va installato niente. Se il telefono ha il blocco rotazione, il gioco si gira da solo.

**Si gioca qui: https://wittox.github.io/Mad_max_game/**

Deserto aperto di 4 x 4 km: strada spezzata, dune, gola di roccia, montagna, cava, lago di sale. Una volta qui c'era il mare: sono rimaste le dune, il sale e una nave in secca. Niente più fabbriche, niente corrente: si vive con la tecnologia rimasta, quella che si ripara con un martello. Ogni mezzo è fatto con i pezzi di altre macchine e con le cose del posto in cui si trova: uno spazzaneve dove la neve non è mai caduta, un portavalori chiuso dalla porta di un caveau, un'utilitaria sui trampoli con una parabola di specchi, un buggy con un braccio da gru, un camion di miniera con la cabina di un autobus, un'auto da record fatta di fusoliera, la vecchia moto della pattuglia dell'autostrada. Si parte con la vecchia Ruggine; gli altri sette sono da trovare. **Dove c'è una colonna di fumo rosso c'è un mezzo da trovare**: ci si va vicino, in auto o a piedi, e da quel momento è tuo. Di fianco alle strade e sul lago di sale ci sono dodici rampe per saltare.

All'avvio si sceglie:

- **Esplora**: si gira dove si vuole, si cercano gli altri sette mezzi (il fumo rosso dice dove) e si scoprono undici posti, fra cui una città sepolta, una diga asciutta, una raffineria, un'arena e un viadotto spezzato.
- **Livelli**: sedici prove brevi, ognuna con una cosa diversa da fare: porte da passare, bidoni da buttare giù, un carico delicato, un convoglio da speronare, una fuga in moto, il salto del viadotto, uno scontro nell'arena, una gara, una valvola da aprire a piedi in cima alla diga. Con il tempo si prendono da uno a tre dadi, e i livelli dopo si aprono.

Fra i mezzi c'è anche una **moto**: sta in piedi da sola, si piega in curva, impenna e cade solo per urti forti.

Si può scendere e andare in giro a piedi. Chi guida si sceglie nel garage: **Polvere** (spolverino, sciarpa rossa, lampada da minatore) o **Lamiera** (casco saldato, spallacci di cartelli stradali, bombole da saldatore sulla schiena).

C'è il giorno e c'è la notte: luna, stelle, fari veri e fuochi che illuminano quello che hanno attorno. Si alternano da soli; nelle impostazioni si può scegliere.

## Comandi

### Al volante

| | Telefono | PC |
|---|---|---|
| Sterzo | due frecce in basso a sinistra | ← → oppure A D |
| Acceleratore | pedale alto e stretto: più il dito è in alto, più si preme | ↑ oppure W |
| Freno | pedale largo | ↓ oppure S |
| Retromarcia | freno tenuto premuto da fermi | uguale |
| Burnout | freno e acceleratore insieme, da fermi | uguale |
| Guardare intorno | trascina il dito dove non ci sono comandi; due dita avvicinano | trascina col mouse; rotella |
| Scendere | icona dell'omino in alto (in corsa prima frena) | E |

### A piedi

| | Telefono | PC |
|---|---|---|
| Camminare e correre | leva a sinistra: poca cammina, tutta corre | WASD o frecce; C cammina piano, Maiusc scatta |
| Azione (in certi livelli) | tasto tondo Azione, tenuto premuto | F |
| Guardare intorno | trascina il dito a destra | mouse |
| Saltare | tasto con la freccia in su | Spazio |
| Risalire | tasto Sali, vicino a un mezzo | E |

In alto a destra: livelli (bandierina; su PC tasto L; in un livello serve per uscire o ricominciare, anche con Esc), garage (chi guida, mezzi trovati, indizi per gli altri e mappa; su PC tasto G), cambio visuale (tasto V, al volante anche C) e impostazioni (qualità, giorno o notte, volume, aiuto stabilità, vibrazione, grandezza e posizione dei comandi, schermo intero).

- I mezzi trovati restano salvati nel browser, e riaprendo la pagina si riparte da dove si era.
- Se il mezzo resta incastrato o si capovolge, dopo qualche secondo torna da solo in strada.
- La vibrazione funziona su Android; su iPhone il browser non la permette.

## Modificarlo

| Cosa | Dove (in `sorgenti/`) |
|---|---|
| Valori di guida della prima auto (peso, motore, gomme, sospensioni, freni) | `src/parametri.js` |
| La storia del mondo e le regole: che cosa esiste e che cosa no | `src/MONDO.md` |
| Un mezzo: forma e valori di guida, tutto in un file | `src/mezzi/<nome>.js`, spiegato in `src/mezzi/LEGGIMI.md` |
| I pezzi di recupero usati da tutti: portiere, lame, guardrail, argani | `src/recupero/`, spiegati in `src/recupero/LEGGIMI.md` |
| Luce, cielo, giorno e notte | `src/luce.js` |
| Chi guida: forma, colori, movimenti | `src/pilota/` (`polvere.js`, `lamiera.js`, `mosse.js`), foto con `prove/studio_pilota.mjs` |
| Camminata: velocità, salto, pendenze | `src/piedi.js` |
| Un posto dove si trova un mezzo | `src/luoghi/<nome>.js`, spiegato in `src/luoghi/LEGGIMI.md` |
| Terreno, strade, dove stanno i posti | `src/terreno.js` |
| Un livello: mezzo, partenza, che cosa fare, tempi | `src/livelli/elenco.js` (le regole in `motore.js`); `node prove/umano.mjs` dice se una persona ci riesce |

```
cd sorgenti
npm install
npm run build        # riscrive index.html
npm test             # guida, cambio, giro di tutte le strade e salti con ogni mezzo, uscita dagli incastri, guida a caso, frenate in curva, salite, camminate, suoni
npm run test:browser # le stesse prove più quelle nel browser (serve Playwright), foto in prove/foto/
```

Dopo aver cambiato la forma di un mezzo o di un posto: `node strumenti/miniature.mjs`, poi `node strumenti/genera_ao.mjs`, poi `npm run build`.

Il sito mostra i file del ramo `gh-pages`: per aggiornarlo si copia lì il nuovo `index.html`.

Licenze in [CREDITI.md](CREDITI.md).
