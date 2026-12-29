# Ruggine per iPhone

È un'app vera: a schermo intero, in orizzontale, funziona senza internet, vibra, e tiene i salvataggi al sicuro. Dentro c'è lo stesso `index.html` del sito, quindi ogni volta che il gioco si aggiorna basta rifare la build.

Serve un Mac con l'account sviluppatore Apple e Xcode, dall'App Store. **Xcode 16 basta per provarla sul proprio telefono; per TestFlight e App Store serve Xcode 26 o più nuovo.** Su iPad gira in una finestra da iPhone.

## Provarla sul tuo iPhone

1. Scarica il repository: su GitHub `Code` > `Download ZIP`, oppure in Xcode "Clone Git Repository" nella finestra iniziale.
2. Apri `ios/Ruggine.xcodeproj`.
3. A sinistra clicca **Ruggine** (l'icona blu), poi **Signing & Capabilities**, e in **Team** scegli il tuo nome. Se Xcode dice che l'identificativo è occupato, cambia `com.wittox.ruggine` in uno tuo.
4. Collega l'iPhone con il cavo. La prima volta: sull'iPhone `Impostazioni` > `Privacy e sicurezza` > `Modalità sviluppatore`, attivala e riavvia.
5. In alto scegli il tuo iPhone e premi ▶.

## Mandarla su TestFlight e sull'App Store

1. In [App Store Connect](https://appstoreconnect.apple.com) crea una nuova app con lo stesso identificativo. Nome: Ruggine, o un altro se è già preso. **Non usare "Mad Max"**: è un marchio e Apple la rifiuterebbe.
2. In Xcode, in alto scegli `Any iOS Device`, poi `Product` > `Archive`, poi `Distribute App`.
3. A ogni nuovo invio aumenta di uno `Build` (in General).

## Com'è fatta

- `Ruggine/Gioco.swift`: la pagina a schermo intero e il ponte col telefono (vibrazione, schermo acceso, salvataggi).
- `Ruggine/Vibrazione.swift`: il motorino.
- `Info.plist`: fra l'altro l'elenco delle venti lingue, che l'App Store mostra nella scheda. La lingua si sceglie nel gioco, alla prima apertura; quella del telefono è già evidenziata.
- L'app non raccoglie nessun dato e non si collega a internet.
