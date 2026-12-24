// I mezzi del gioco, nell'ordine del garage. SCHEDA: due parole su quelli trovati; DOVE: dove cercare gli altri.
import ruggine from './ruggine.js'; import toro from './toro.js'; import ariete from './ariete.js'; import stambecco from './stambecco.js'; import scorpione from './scorpione.js'; import mammut from './mammut.js'; import cerasta from './cerasta.js'; import moto from './moto.js';
export const MEZZI = [ruggine, toro, ariete, stambecco, scorpione, mammut, cerasta, moto];
export const SCHEDA = { ruggine: 'Il tuo vecchio V8', toro: 'Dodici cilindri, mai vista la neve', ariete: 'Portavalori: pesante, sfonda', stambecco: 'Della vedetta: sale dappertutto', scorpione: 'Leggero, con un braccio da gru', mammut: '24 tonnellate, dalla miniera', cerasta: 'Turbina: tieni il gas a fondo', moto: 'Due ruote: leggera e cattiva' };
export const DOVE = { toro: 'All\'Ultima Sosta, sul rettilineo', ariete: 'Al casello, nella gola rossa', stambecco: 'Alla vedetta, in cima alla montagna', scorpione: 'Nella nave arenata fra le dune', mammut: 'In fondo alla cava, nell\'angolo', cerasta: 'Nell\'aereo caduto, sul lago di sale', moto: 'Sotto il viadotto spezzato, a nord' };
/** I nomi scritti sulla mappa */
export const LUOGHI = { distributore: 'Ultima Sosta', vetta: 'Vedetta', cava: 'Cava', nave: 'Nave', aereo: 'Aereo', portale: 'Casello', viadotto: 'Viadotto', raffineria: 'Raffineria', citta: 'Città', diga: 'Diga', arena: 'Arena' };
export const mezzo = id => MEZZI.find(m => m.id === id);
