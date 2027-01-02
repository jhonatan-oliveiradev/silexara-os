import fs from 'node:fs';import path from 'node:path';
const root=new URL('../web/',import.meta.url);const read=p=>fs.readFileSync(new URL(p,root),'utf8');const wasm=fs.readFileSync(new URL('core.wasm',root)).toString('base64');
const app=read('app.mjs').replace(/^import .*?;\n/gm,'');const icons=read('icons.mjs').replace(/\bexport /g,'');const state=read('state.mjs').replace(/\bexport /g,'');
const html=read('index.html').replace('<link rel="stylesheet" href="./style.css">','<style>'+read('style.css')+'</style>').replace('<script type="module" src="./app.mjs"></script>','<script>window.PERSONAL_OS_WASM='+JSON.stringify(wasm)+'</script><script type="module">'+state+'\n'+icons+'\n'+app+'</script>');
fs.writeFileSync(new URL('../SILEXARA-OS-0.2.html',import.meta.url),html);
