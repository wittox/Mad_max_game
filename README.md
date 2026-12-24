# Ruggine

Gioco di guida 3D nel deserto, in un solo file HTML. Si apre nel browser, su telefono (tenuto di lato) e su PC. Non va installato niente. Se il telefono ha il blocco rotazione, il gioco si gira da solo.

**Si gioca qui: https://wittox.github.io/Mad_max_game/**

Deserto aperto di 2 x 2 km: strada spezzata, dune, gola di roccia, montagna, cava, lago di sale. Si parte con una vecchia auto; altri sei mezzi assurdi (corna, punte, sei ruote, sospensioni altissime) sono nascosti in giro per la mappa. **Dove c'è una colonna di fumo rosso c'è un mezzo da trovare**: ci si va vicino e da quel momento è tuo. Di fianco alle strade e sul lago di sale ci sono dodici rampe per saltare.

## Comandi

| | Telefono | PC |
|---|---|---|
| Sterzo | due frecce in basso a sinistra | ← → oppure A D |
| Acceleratore | pedale alto e stretto: più il dito è in alto, più si preme | ↑ oppure W |
| Freno | pedale largo | ↓ oppure S |
| Retromarcia | freno tenuto premuto da fermi | uguale |
| Burnout | freno e acceleratore insieme, da fermi | uguale |
| Guardare intorno | trascina il dito dove non ci sono comandi; due dita avvicinano | trascina col mouse; rotella |

In alto a destra: garage (mezzi trovati, indizi per gli altri e mappa), cambio visuale e impostazioni (qualità, volume, aiuto stabilità, vibrazione, grandezza e posizione dei comandi, schermo intero).

- I mezzi trovati restano salvati nel browser, e riaprendo la pagina si riparte da dove si era.
- Se il mezzo resta incastrato o si capovolge, dopo qualche secondo torna da solo in strada.
- La vibrazione funziona su Android; su iPhone il browser non la permette.

## Modificarlo

| Cosa | Dove (in `sorgenti/`) |
|---|---|
| Valori di guida della prima auto (peso, motore, gomme, sospensioni, freni) | `src/parametri.js` |
| Un mezzo: forma e valori di guida, tutto in un file | `src/mezzi/<nome>.js`, spiegato in `src/mezzi/LEGGIMI.md` |
| Un posto dove si trova un mezzo | `src/luoghi/<nome>.js`, spiegato in `src/luoghi/LEGGIMI.md` |
| Terreno, strade, dove stanno i posti | `src/terreno.js` |

```
cd sorgenti
npm install
npm run build        # riscrive index.html
npm test             # guida, cambio, giro di tutte le strade e salti con ogni mezzo, uscita dagli incastri, guida a caso, frenate in curva, salite, suoni
npm run test:browser # le stesse prove più quelle nel browser (serve Playwright), foto in prove/foto/
```

Dopo aver cambiato la forma di un mezzo o di un posto: `node strumenti/miniature.mjs`, poi `node strumenti/genera_ao.mjs`, poi `npm run build`.

Il sito mostra i file del ramo `gh-pages`: per aggiornarlo si copia lì il nuovo `index.html`.

Licenze in [CREDITI.md](CREDITI.md).
