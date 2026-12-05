import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(resolve(root,p),'utf8');
const order = JSON.parse(read('src/order.json'));
const css = read('src/ui/styles.css');
const js = order.map(read).join('');
// A execução continua em um único script clássico: hoisting e estado global preservados.
const html = read('src/template.html').replace('<!-- AQUATICA_CSS -->',()=>css).replace('<!-- AQUATICA_JS -->',()=>js);
mkdirSync(resolve(root,'dist'),{recursive:true});
writeFileSync(resolve(root,'dist/index.html'),html);
mkdirSync(resolve(root,'web'),{recursive:true});
const pwa = html.replace('</head>', '<link rel="manifest" href="./manifest.webmanifest"><meta name="theme-color" content="#061e28"><link rel="apple-touch-icon" href="./icon-192.png"></head>').replace('</body>', '<script src="./register.js"></script></body>');
writeFileSync(resolve(root,'web/index.html'),pwa);
for(const name of ['manifest.webmanifest','register.js','sw.js','icon-192.png','icon-512.png']) copyFileSync(resolve(root,'pwa',name),resolve(root,'web',name));
console.log('AQUATICA: dist/index.html (Tauri) e web/index.html (PWA) gerados.');
