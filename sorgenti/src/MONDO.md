# Com'è fatto questo mondo

Serve a chi costruisce mezzi, personaggi, posti e oggetti: tutto deve sembrare uscito dallo stesso deserto e dalla stessa storia.

> **Regola che viene prima di tutte (chiesta da chi gioca):** i sopravvissuti vivono con la tecnologia rimasta. Niente corna o pezzi di animale: non c'entrano nulla. **Niente LED, neon, schermi, robot, sensori, pannelli luminosi: non hanno senso.** Lo stile è quello di Mad Max: ferro, ruggine, motori, idraulica, cuoio, gomma, polvere, fuoco.

## La storia, in poche righe

Qui c'era un mare basso, con una costa, un'autostrada, un ripetitore, una miniera. Il mare si è asciugato: sono rimasti il lago di sale, le dune e una nave in secca in mezzo alla sabbia.
Il crollo è arrivato una quarantina di anni fa: prima è finita la benzina, poi la corrente, poi l'acqua. Da allora nessuna fabbrica, nessun ricambio, nessuna rete elettrica.

- **È sopravvissuto quello che si capisce guardandolo e si ripara con un martello**: motori a carburatore, diesel, balestre, martinetti idraulici, argani, catene, ingranaggi, lamiera, cuoio, tela.
- **L'elettronica è morta per prima.** Uno schermo oggi è un pezzo di vetro, una scheda è una lastrina verde. Si usano come materiale, mai accesi.
- **C'è luce solo dove gira un motore o brucia un fuoco**: fari a lampadina attaccati alla dinamo, lampade a olio e ad acetilene, torce, bidoni accesi, fiammate dagli scarichi. Un mezzo spento è buio.
- **Tutto ha una seconda vita.** Un cofano è un tetto, un cartello stradale è uno scudo, un copertone è una suola, una cintura di sicurezza è una tracolla, un tachimetro è un ciondolo. Non si butta niente, e quello che valeva poco prima adesso è un tesoro.
- **Contano cinque cose**: benzina, acqua, gomme, ferro, ombra.

## Ogni mezzo nasce dal posto dove si trova

Chi l'ha costruito aveva sotto mano quello che c'era lì. Per questo mezzo e posto si spiegano a vicenda, e per questo ogni mezzo è diverso.

| id | Nome | Posto | Che cos'era il posto | Che cos'è il mezzo |
|---|---|---|---|---|
| `ruggine` | Ruggine | la partenza | un'officina che non c'è più | un vecchio coupé V8 tenuto in vita con pezzi di dieci altre auto |
| `toro` | Spazzaneve | il distributore | area di servizio e deposito dell'azienda che teneva pulita l'autostrada | l'autocarro spazzaneve, dove la neve non è mai caduta: adesso la lama spinge via relitti e chi sta davanti |
| `ariete` | Ariete | il portale nella gola | il casello dell'autostrada, diventato un portone fortificato | il furgone portavalori che ritirava i soldi del casello: i soldi non servono più, la corazza sì. Dietro lo chiude la porta tonda di un caveau; davanti un maglio battipalo, usato come ariete |
| `stambecco` | Trampoli | la vetta | un ripetitore in cima alla montagna, adesso posto di vedetta | l'auto della vedetta: un'utilitaria su ponti da trattore per arrivare lassù. La parabola, coperta di pezzi di specchio, manda lampi di sole a chi sta lontano e fa bollire l'acqua |
| `scorpione` | Scorpione | la nave in secca | un mercantile con le sue gru di bordo | un buggy di tubi con una gruetta idraulica da rottami dietro il motore: strappa i pezzi dai relitti e se li carica. In viaggio il braccio è ripiegato in avanti e il polipo sta coricato sulla gomma di scorta, legato al tetto |
| `mammut` | Mammut | la cava | una miniera a cielo aperto | il camion della miniera. La sua cabina era schiacciata: gli hanno saldato sopra quella di un autobus. Davanti, tre tazze della scavatrice |
| `cerasta` | Scheggia | l'aereo nel sale | un aereo di linea caduto quando il mare si stava asciugando | un'auto da record fatta di fusoliera, con la turbina che manca all'ala e il pezzo di deriva che manca al relitto, con le sue fasce blu. Il naso è il cono di un serbatoio d'ala |

Gli id restano quelli vecchi: servono ai salvataggi. A schermo si vede solo il nome.

## Regola delle tre domande

Ogni pezzo che si vede deve poter rispondere:
1. **Che cos'era?** (una portiera di taxi, un guardrail, il braccio di una gru, la grondaia di un capannone)
2. **Come ci è arrivato, e come sta su?** Bordi tagliati con la fiamma, saldature, bulloni spaiati, staffe, cinghie da camion, fil di ferro.
3. **A che serve adesso?** Sfondare, riparare, raffreddare, portare acqua e benzina, vedere, arrampicarsi, aggiustare, tenere lontano chi vuole salire. Se non serve a niente, non c'è.

## Che cosa non esiste

- **Corna, zanne, teschi, ossa, artigli, pelli, animali finti.** Nemmeno come disegno, simbolo o sagoma.
- **LED, neon, schermi accesi, tastierini, robot, sensori, telecamere, auto elettriche, pannelli solari, insegne luminose.** Niente fantascienza.
- Pezzi nuovi, simmetrici e perfetti. Plastica lucida. Colori vivaci.
- Marchi o targhe. Sui mezzi solo numeri di flotta, strisce, scacchi, tacche dati a mano. Nei posti poche parole generiche in italiano, mezze cadute ("BENZINA", "LAVORI IN CORSO").
- **Niente copiato dai film o dal gioco**: lo stile sì, nessun mezzo, simbolo o personaggio riconoscibile. In particolare niente due berline d'epoca saldate una sopra l'altra, niente muro di altoparlanti con chitarrista, niente auto ricoperte di spuntoni come un istrice, niente pertiche oscillanti, niente teschio con il volante, niente cromo spruzzato in bocca, niente coupé nera con il compressore che spunta dal cofano, niente autocisterna da guerra, niente mano di ferro, niente maschera con i denti.

## I donatori

Prima del crollo giravano sempre gli stessi modelli (inventati): per questo le stesse portiere e gli stessi fari tornano dappertutto. Le vernici sono quelle originali, bruciate dal sole. Colori in RGB lineare, per `M.vernice`.

| Donatore | Che cos'era | Vernice | Si riconosce da |
|---|---|---|---|
| `utilitaria` | piccola auto tonda da città, anni 60 | giallo crema `[.56,.45,.20]` | fari tondi sporgenti, paraurti cromati sottili, portiere con gli angoli tondi |
| `taxi` | berlina squadrata, anni 80 | giallo ocra `[.62,.33,.045]`, fascia a scacchi | doppi fari rettangolari, mascherina larga a listelli, maniglie ad aletta |
| `furgone` | furgone delle consegne, anni 70-90 | bianco sporco `[.52,.48,.40]` con fascia rossa `[.38,.05,.035]` | fianchi con le nervature, portiera scorrevole, specchi grandi |
| `pattuglia` | auto di pattuglia, anni 90 | blu scuro `[.035,.075,.15]` con portiere bianche | paraurti nero, cerchi in ferro |
| `campagna` | pickup da lavoro, anni 60-70 | verde spento `[.13,.20,.115]` | cofano a schiena d'asino, mascherina verticale, sponda con le nervature |
| `coupe` | sportiva bassa, anni 80 | rosso `[.36,.035,.02]` | cofano a cuneo, fari a scomparsa, feritoie, spoiler |
| `autobus` | autobus di linea | verde acqua `[.06,.25,.23]` e crema `[.52,.46,.34]` | finestrini grandi con gli angoli tondi, porte a soffietto, rullo di tela della destinazione |
| `autocarro` | motrice di camion | rosso mattone `[.20,.055,.035]` | calandra alta, gradini, serbatoi tondi, trombe |

Dalla strada e dai cantieri: guardrail zincato, cartelli (solo forme e colori), semafori morti, tombini, reti e grate, ponteggi, bidoni, cassoni, travi, funi d'acciaio.
Dalle officine, dalle fabbriche e dai porti: argani, gru, martinetti, compressori, condotti, manometri, valvole, serbatoi, bombole, radiatori, catene, ingranaggi, molle, incudini, saldatrici.

## Lo stile

Studiato sui fotogrammi di Mad Max: si prende il modo di fare, mai un mezzo o un personaggio.

- **Quasi un colore solo.** Un mezzo è grafite, acciaio sabbiato e ruggine scura. I pezzi dei donatori si riconoscono dalla **forma**, non dal colore: la loro vernice sopravvive a chiazze, bruciata dal sole, negli angoli e sotto le maniglie. Il colore proprio di ogni mezzo copre al massimo un quinto della superficie.
- **Opaco contro lucido.** Tutto è opaco e impolverato, tranne pochi pezzi tenuti lucidi con orgoglio: canne di scarico, prese d'aria, mozzi, una placca, i fari. È il contrasto che fa effetto.
- **La polvere del deserto lega tutto**: in basso ogni cosa è color sabbia, in alto il metallo è bruciato dal sole. Niente sembra lavato.
- **La meccanica è in mostra**: motori fuori dal cofano, collettori, cinghie, carburatori, sospensioni enormi, tubi, serbatoi, manometri veri.
- **Scarichi alti**, dritti o inclinati, a fasci, bruniti e neri in cima. Sputano fuoco.
- **Ferro davanti a tutto**: mascherine verticali, lame e tondini in fila, telai di protezione davanti a ruote e radiatore, grate sui vetri, lamiere a strati con i rivetti.
- **Carichi legati** con corde, catene e cinghie: gomme di scorta, taniche, bidoni, teli arrotolati, fascine di legna, casse, attrezzi.
- **Ruote troppo grandi, assetti troppo alti, forme vecchie**: parafanghi curvi, calandre alte, cabine tonde. Ogni esagerazione ha un motivo e si potrebbe costruire.
- **Fatto a mano da chi ci tiene**: saldature grosse, cuciture di fil di ferro, un volante fasciato di cuoio, ciondoli di dadi e pistoni, tacche contate. Bello, non solo rotto.
- **Ogni mezzo si riconosce da 100 metri per un pezzo solo, grande e vero**: la lama spazzaneve, la porta del caveau, la parabola di specchi, il braccio della gru, le tazze della scavatrice, la deriva dell'aereo.
- **Chi gioca vede il mezzo da dietro quasi sempre**: quel pezzo, gli scarichi e i carichi più belli devono vedersi da lì.
- Niente coppie di cose lunghe e curve che spuntano verso l'alto o in avanti: anche se sono tubi, da lontano sembrano altro.
- Asimmetria: le riparazioni non vengono mai in coppia, e nemmeno gli scarichi: un fascio da un lato, un paio di canne spaiate dall'altro (lo Spazzaneve fa così). Meglio cinque pezzi grandi che si leggono che trenta pezzetti.
- Le punte solo dove qualcuno proverebbe a salire o ad affiancarsi: balestre affilate, tondini, pezzi di cancello. Poche, storte, usate.
- **Colori del mondo**: sabbia arancio, cielo verde-azzurro, ferro nero. Accenti rari: il fuoco, uno straccio rosso, l'ottone.

Colori di partenza (RGB lineare): grafite `M.vernice([.045,.042,.039], .55, .6)`, acciaio sabbiato `M.ferro(.35, [.19,.18,.165], .5)`, ferro vecchio `M.ferro(.8, [.10,.085,.075], .7)`, lucido `M.cromo(.2)`, ottone `M.mat([.42,.28,.10], .35, .9, .2, TIPO.FERRO)`, cuoio `M.stoffa([.09,.05,.028], .7)`, tela `M.stoffa([.22,.17,.11])`.

## Usura

- Il muso è sabbiato: vernice via fino al ferro lucido sugli spigoli davanti. La polvere sta sulle superfici in alto e nelle pieghe.
- Fuliggine attorno agli scarichi, metallo brunito dal calore, olio sotto il motore, sale bianco in basso su chi va al lago salato, terra rossa su chi sta nella gola.
- Dove passano mani e stivali il metallo è lucido: maniglie, gradini, bordi delle portiere.
- La gomma è rara: gomme spaiate, toppe, un battistrada tagliato usato come guarnizione.

## Chi ci vive

Si coprono dal sole e dalla sabbia: tela, cuoio, bende, sciarpe, occhiali da saldatore o da motociclista. Addosso hanno attrezzi, acqua, pezzi di ricambio, protezioni fatte di copertoni, cartelli e lamiera. Per vedere di notte una lampada ad acetilene da minatore, una torcia, un faro a lampadina.

## Misure

Una persona è alta 1,80 m con gli stivali. Maniglie a 0,9-1,1 m da terra (o con un gradino sotto), gradini ogni 30-40 cm, portiere alte 1-1,2 m, finestrini all'altezza degli occhi di chi guida.
