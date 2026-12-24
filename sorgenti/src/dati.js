// Scritto da strumenti/genera_ao.mjs: ombre di contatto e ritratti già calcolati, dentro la pagina.
import a_aereo from '../dati/ao_aereo.bin';
import a_ariete from '../dati/ao_ariete.bin';
import a_cava from '../dati/ao_cava.bin';
import a_cerasta from '../dati/ao_cerasta.bin';
import a_distributore from '../dati/ao_distributore.bin';
import a_mammut from '../dati/ao_mammut.bin';
import a_nave from '../dati/ao_nave.bin';
import a_ogg_autobus from '../dati/ao_ogg_autobus.bin';
import a_ogg_cartello from '../dati/ao_ogg_cartello.bin';
import a_ogg_container from '../dati/ao_ogg_container.bin';
import a_ogg_copertoni from '../dati/ao_ogg_copertoni.bin';
import a_ogg_furgone from '../dati/ao_ogg_furgone.bin';
import a_ogg_rampa from '../dati/ao_ogg_rampa.bin';
import a_ogg_relitto from '../dati/ao_ogg_relitto.bin';
import a_ogg_serbatoio from '../dati/ao_ogg_serbatoio.bin';
import a_ogg_totem from '../dati/ao_ogg_totem.bin';
import a_ogg_traliccio from '../dati/ao_ogg_traliccio.bin';
import a_pil_lamiera from '../dati/ao_pil_lamiera.bin';
import a_pil_polvere from '../dati/ao_pil_polvere.bin';
import a_portale from '../dati/ao_portale.bin';
import a_ruggine from '../dati/ao_ruggine.bin';
import a_scorpione from '../dati/ao_scorpione.bin';
import a_stambecco from '../dati/ao_stambecco.bin';
import a_toro from '../dati/ao_toro.bin';
import a_vetta from '../dati/ao_vetta.bin';
import m_ariete from '../dati/mini_ariete.webp';
import m_cerasta from '../dati/mini_cerasta.webp';
import m_mammut from '../dati/mini_mammut.webp';
import m_ruggine from '../dati/mini_ruggine.webp';
import m_scorpione from '../dati/mini_scorpione.webp';
import m_stambecco from '../dati/mini_stambecco.webp';
import m_toro from '../dati/mini_toro.webp';
import v_lamiera from '../dati/volto_lamiera.webp';
import v_polvere from '../dati/volto_polvere.webp';
const b = a => new Uint8Array(a);
/** Ombre di contatto per nome: mezzi, luoghi, oggetti ('ogg_' + nome), chi guida ('pil_' + id). */
export const OMBRE = { aereo: b(a_aereo), ariete: b(a_ariete), cava: b(a_cava), cerasta: b(a_cerasta), distributore: b(a_distributore), mammut: b(a_mammut), nave: b(a_nave), ogg_autobus: b(a_ogg_autobus), ogg_cartello: b(a_ogg_cartello), ogg_container: b(a_ogg_container), ogg_copertoni: b(a_ogg_copertoni), ogg_furgone: b(a_ogg_furgone), ogg_rampa: b(a_ogg_rampa), ogg_relitto: b(a_ogg_relitto), ogg_serbatoio: b(a_ogg_serbatoio), ogg_totem: b(a_ogg_totem), ogg_traliccio: b(a_ogg_traliccio), pil_lamiera: b(a_pil_lamiera), pil_polvere: b(a_pil_polvere), portale: b(a_portale), ruggine: b(a_ruggine), scorpione: b(a_scorpione), stambecco: b(a_stambecco), toro: b(a_toro), vetta: b(a_vetta) };
/** Ritratti dei mezzi per il garage, con lo sfondo trasparente. */
export const RITRATTI = { ariete: m_ariete, cerasta: m_cerasta, mammut: m_mammut, ruggine: m_ruggine, scorpione: m_scorpione, stambecco: m_stambecco, toro: m_toro };
/** Volti di chi guida. */
export const VOLTI = { lamiera: v_lamiera, polvere: v_polvere };
