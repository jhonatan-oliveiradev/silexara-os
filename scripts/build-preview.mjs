// Packs web/ into one offline HTML file. Modules keep their own scope through an import map of data URLs.
import fs from 'node:fs';import path from 'node:path';
const root=new URL('../web/',import.meta.url).pathname,out=new URL('../SILEXARA-OS-0.3.html',import.meta.url);
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),b64=p=>fs.readFileSync(path.join(root,p)).toString('base64');
const modules={};
(function visit(file){if(modules[file]!=null)return;modules[file]='';
 modules[file]=read(file).replace(/(\bfrom\s*|\bimport\s*)'(\.[^']+)'/g,(_,head,spec)=>{const next=path.posix.normalize(path.posix.join(path.posix.dirname(file),spec));visit(next);return`${head}'silexara/${next}'`})})('app.mjs');
const imports=Object.fromEntries(Object.entries(modules).sort().map(([f,src])=>['silexara/'+f,'data:text/javascript;base64,'+Buffer.from(src).toString('base64')]));
const css=f=>read(f).replace(/url\('\.\/(fonts\/[^']+)'\)/g,(_,p)=>`url('data:font/woff2;base64,${b64(p)}')`);
const swap=(html,from,to)=>{if(!html.includes(from))throw new Error('Not found in index.html: '+from);return html.replace(from,()=>to)};
let html=read('index.html');
for(const f of ['tokens.css','style.css'])html=swap(html,`<link rel="stylesheet" href="./${f}">`,`<style>${css(f)}</style>`);
html=swap(html,"connect-src 'self'","connect-src 'none'");
html=swap(html,'<script type="module" src="./app.mjs"></script>',`<script>window.PERSONAL_OS_WASM=${JSON.stringify(b64('core.wasm'))}</script>\n<script type="importmap">${JSON.stringify({imports})}</script>\n<script type="module">import 'silexara/app.mjs'</script>`);
fs.writeFileSync(out,html);console.log(`SILEXARA-OS-0.3.html ${(html.length/1024).toFixed(0)} KB, ${Object.keys(modules).length} modules`);
