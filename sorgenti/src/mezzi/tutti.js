// I mezzi del gioco, nell'ordine del garage. SCHEDA: due parole su quelli trovati; DOVE: dove cercare gli altri.
import ruggine from './ruggine.js'; import toro from './toro.js'; import ariete from './ariete.js'; import stambecco from './stambecco.js'; import scorpione from './scorpione.js'; import mammut from './mammut.js'; import cerasta from './cerasta.js';
export const MEZZI = [ruggine, toro, ariete, stambecco, scorpione, mammut, cerasta];
export const SCHEDA = { ruggine: 'Il tuo vecchio V8', toro: 'Dodici cilindri, mai vista la neve', ariete: 'Portavalori: pesante, sfonda', stambecco: 'Della vedetta: sale dappertutto', scorpione: 'Leggero, con un braccio da gru', mammut: '24 tonnellate, viene dalla miniera', cerasta: 'Turbina: tieni il gas a fondo' };
export const DOVE = { toro: 'Al distributore morto, sul rettilineo', ariete: 'Al casello, in fondo alla gola rossa', stambecco: 'Dalla vedetta, in cima alla montagna', scorpione: 'Nella nave arenata fra le dune', mammut: 'In fondo alla cava, nell\'angolo', cerasta: 'Nell\'aereo caduto, in mezzo al lago di sale' };
export const mezzo = id => MEZZI.find(m => m.id === id);
