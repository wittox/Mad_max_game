# Crediti e licenze

## Modelli, texture e suoni

Nessun file preso da fuori: tutto è generato dal codice di questo progetto.

| Cosa | Come nasce | File |
|---|---|---|
| Gli otto mezzi: carrozzeria, ruote, interni | modelli costruiti dal codice, disegni inventati | `sorgenti/src/modello_auto.js`, `sorgenti/src/mezzi/` |
| Luoghi, relitti, cartelli | modelli costruiti dal codice, disegni inventati | `sorgenti/src/luoghi/` |
| Bestie (paguri, pulci, nidi, murene, la Madre) | modelli e movimenti costruiti dal codice, disegni inventati | `sorgenti/src/mostri/` |
| Armi | modelli costruiti dal codice, disegni inventati | `sorgenti/src/armi/` |
| Filmato d'inizio | scritto per questo gioco e girato con il suo motore; la guida è registrata dalla fisica del gioco | `sorgenti/src/film/`, `sorgenti/strumenti/gira.mjs` → `sorgenti/dati/film_guida.bin` |
| Terreno, rocce, strada, lago di sale, fumo | generati dal codice | `sorgenti/src/terreno.js`, `sorgenti/src/suolo_grafica.js`, `sorgenti/src/sale.js`, `sorgenti/src/posti.js` |
| Texture (sabbia, terra, asfalto, roccia, lamiera, polvere, cespugli, cielo) | generate da uno script | `sorgenti/strumenti/genera_texture.py` → `sorgenti/dati/*.webp` |
| Ombre di contatto di mezzi e luoghi | calcolate da uno script | `sorgenti/strumenti/genera_ao.mjs` → `sorgenti/dati/ao_*.bin` |
| Ritratti dei mezzi nel garage | fotografie dei modelli fatte da uno script | `sorgenti/strumenti/miniature.mjs` → `sorgenti/dati/mini_*.webp` |
| Camminata, corsa, posa sulla moto | calcolate dal codice, sulle curve note della biomeccanica del passo | `sorgenti/src/pilota/mosse.js` |
| Suoni (motori, gomme, vento, urti, armi, bestie) e musica | sintetizzati dal codice; la musica è scritta per questo gioco | `sorgenti/src/suono.js`, `sorgenti/src/suoni_armi.js`, `sorgenti/src/suoni_bestie.js`, `sorgenti/src/film/suoni.js` |

## Librerie dentro il gioco

| Libreria | Versione | Licenza | Uso commerciale |
|---|---|---|---|
| [three.js](https://github.com/mrdoob/three.js) | 0.188.0 | MIT | sì |
| [JoltPhysics.js](https://github.com/jrouwe/JoltPhysics.js) (Jolt Physics) | 1.1.2 | MIT | sì |

## Strumenti usati solo per costruirlo

Non finiscono nel gioco: [esbuild](https://github.com/evanw/esbuild) 0.28.2 (MIT), [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) 0.10.1 (MIT).

## Testi delle licenze

### three.js

```
The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

### Jolt Physics / JoltPhysics.js

```
MIT License

Copyright (c) 2022-2024 Jorrit Rouwe

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
