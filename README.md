# Ruggine

Gioco di guida 3D nel deserto, in un solo file HTML. Si apre nel browser, su telefono (tenuto di lato) e su PC. Non va installato niente. Se il telefono ha il blocco rotazione, il gioco si gira da solo.

**Si gioca qui: https://wittox.github.io/Mad_max_game/**

**Fase 1 di 5: la guida.** Pista di prova di circa 3 km con asfalto rotto, terra battuta, sabbia profonda e roccia.

## Comandi

| | Telefono | PC |
|---|---|---|
| Sterzo | due frecce in basso a sinistra | ← → oppure A D |
| Acceleratore | pedale alto e stretto: più il dito è in alto, più si preme | ↑ oppure W |
| Freno | pedale largo | ↓ oppure S |
| Retromarcia | freno tenuto premuto da fermi | uguale |
| Burnout | freno e acceleratore insieme, da fermi | uguale |

In alto a destra: cambio visuale e impostazioni (qualità, volume, aiuto stabilità, vibrazione, grandezza e posizione dei comandi, schermo intero).

- Se l'auto resta incastrata o si capovolge, dopo qualche secondo torna da sola in strada.
- La vibrazione funziona su Android; su iPhone il browser non la permette.

## Modificarlo

I valori di guida (peso, motore, gomme, sospensioni, freni) sono tutti in `sorgenti/src/parametri.js`.

```
cd sorgenti
npm install
npm run build   # riscrive index.html
npm test        # 0-100, frenata, curve, cambio, un giro di pista, uscita dagli incastri, suoni, risoluzione automatica
```

Le prove nel browser (serve Playwright) sono `prove/tocco.mjs`, `prove/tastiera.mjs`, `prove/casi_rari.mjs` e `prove/foto.mjs`, con una cartella per gli screenshot come argomento.

Il sito mostra i file del ramo `gh-pages`: per aggiornarlo si copia lì il nuovo `index.html`.

Licenze in [CREDITI.md](CREDITI.md).
