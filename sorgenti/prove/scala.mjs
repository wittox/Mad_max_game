// La risoluzione automatica con telefoni simulati: deve scendere solo quando serve davvero.
import { ScalaAuto, MINIMA } from '../src/scala.js'; let ko = 0;
const hz = (ms, f) => Math.ceil(ms / (1000 / f) - 1e-6) * 1000 / f; // lo schermo mostra solo a multipli del suo ritmo
const prova = (nome, tempo, ok) => { const a = new ScalaAuto(); let t = 0, min = 1, sotto = 0, cambi = 0, fine = 0, n = 0; while (t < 150) { const ms = tempo(a.scala, t); if (a.passo(ms)) cambi++; t += ms / 1000; min = Math.min(min, a.scala); if (a.scala < .8) sotto += ms / 1000; if (t > 60) { fine += ms; n++; } }
  const r = { scala: a.scala, min, sotto, cambi, ms: fine / n }, v = ok(r); if (!v) ko++; console.log(v ? 'ok ' : 'KO ', nome.padEnd(46), `scala finale ${r.scala.toFixed(2)} | minima ${min.toFixed(2)} | sfocato per ${sotto.toFixed(0)} s su 150 | ${r.ms.toFixed(1)} ms | ${cambi} cambi`); };
prova('telefono veloce, 60 Hz', () => 16.7, r => r.scala === 1 && r.cambi === 0);
prova('schermo a 120 Hz', () => 8.33, r => r.scala === 1 && r.cambi === 0);
prova('bloccato a 30 fps (risparmio energetico)', () => 33.3, r => r.scala === 1 && r.sotto < 20);
prova('grafica lenta, 24 ms a piena risoluzione', s => hz(4 + 20 * s * s, 60), r => r.scala > .7 && r.scala < .9 && r.ms < 17.8 && r.cambi < 12);
prova('grafica molto lenta, 40 ms', s => hz(5 + 35 * s * s, 60), r => r.scala < .7 && r.ms < 18 && r.cambi < 14);
prova('lento per il processore, non per la grafica', () => 28, r => r.scala === 1 && r.sotto < 25);
prova('rallenta solo per 10 secondi', (s, t) => t > 20 && t < 30 ? 25 : 16.7, r => r.scala === 1);
prova('troppo lento anche al minimo', s => hz(20 + 30 * s * s, 60), r => r.min >= MINIMA && r.cambi < 14);
prova('schermo a 50 Hz', () => 20, r => r.scala === 1 && r.sotto < 12);
let seme = 7; const a = () => (seme = seme * 16807 % 2147483647) / 2147483647;
prova('veloce ma con qualche scatto', () => a() < .03 ? 50 : 16.7, r => r.scala > .85 && r.sotto < 10);
prova('grafica lenta con tempi irregolari', s => hz((4 + 20 * s * s) * (.9 + a() * .2), 60), r => r.scala < .9 && r.ms < 19 && r.cambi < 25);
process.exit(ko ? 1 : 0);
