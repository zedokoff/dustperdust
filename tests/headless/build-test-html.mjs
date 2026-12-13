// Собирает src/game.js + разметку в один HTML для jsdom-тестов (jsdom не умеет <script type=module>).
import {buildSync} from 'esbuild';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const out=process.argv[2]||path.join(root,'tests/headless/game.test.html');
const mk=buildSync({entryPoints:[path.join(root,'src/gameMarkup.ts')],bundle:true,format:'cjs',write:false}).outputFiles[0].text;
const m={exports:{}};new Function('module','exports',mk)(m,m.exports);
const js=buildSync({entryPoints:[path.join(root,'src/game.js')],bundle:true,format:'iife',write:false}).outputFiles[0].text;
const css=fs.readFileSync(path.join(root,'src/game.css'),'utf8');
fs.writeFileSync(out,`<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${m.exports.MARKUP}<script>${js.replace(/<\/script>/g,'<\\/script>')}</script></body></html>`);
console.log('ok',out,fs.statSync(out).size);
