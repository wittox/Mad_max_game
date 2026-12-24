// Unisce tutto in un solo file: ../index.html
import { build } from 'esbuild'; import { readFileSync, writeFileSync } from 'fs';
const r = await build({ entryPoints: ['src/principale.js'], bundle: true, minify: true, format: 'iife', target: 'es2021', platform: 'browser', external: ['fs', 'path', 'crypto', 'node:*', 'module', 'url', 'worker_threads'], loader: { '.webp': 'dataurl', '.bin': 'binary' }, define: { 'import.meta.url': '"file:///"' }, write: false, legalComments: 'none', logLevel: 'warning' });
// La licenza MIT delle librerie deve accompagnare ogni copia: va in testa alla pagina.
const licenze = '<!--\n' + [['three.js', 'three'], ['Jolt Physics / JoltPhysics.js', 'jolt-physics']].map(([n, d]) => n + '\n' + readFileSync('node_modules/' + d + '/LICENSE', 'utf8').trim().replace(/--/g, '- -')).join('\n\n') + '\n-->';
// I conti lunghi girano in un Web Worker: il suo programma viaggia nella stessa pagina, come testo.
const chiudi = t => t.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--'), op = await build({ entryPoints: ['src/operaio.js'], bundle: true, minify: true, format: 'iife', target: 'es2021', platform: 'browser', alias: { three: './src/tre_piccolo.js' }, write: false, legalComments: 'none', logLevel: 'warning' });
const js = chiudi(r.outputFiles[0].text), html = readFileSync('src/pagina.html', 'utf8').replace('/*__OPERAIO__*/', () => chiudi(op.outputFiles[0].text)).replace('/*__GIOCO__*/', () => js).replace('<head>', () => '<head>\n' + licenze);
writeFileSync('../index.html', html); console.log('index.html', (html.length / 1048576).toFixed(1), 'MB, operaio', (op.outputFiles[0].text.length / 1024).toFixed(0), 'KB');
