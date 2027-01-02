// Films the transitions for review: node scripts/film-motion.cjs <file.mp4>. Needs Chromium and an ffmpeg with libx264 on the PATH.
// The page is slowed down while it is recorded and the film is sped up again by the same factor, so that a machine without a GPU still
// gives 60 frames a second at the real pace. The film shows the movement. It is not proof of the frame rate: see measure-motion.cjs.
const {chromium}=require('playwright'),{spawnSync}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const out=process.argv[2]||'motion.mp4',only=process.argv[3],SLOW=5,seed=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/design.json'),'utf8')),url='file://'+path.resolve(__dirname,'../SILEXARA-OS-0.3.html');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'film-')),browser=await chromium.launch(),c=await browser.newContext({viewport:{width:1440,height:900}}),p=await c.newPage(),cdp=await c.newCDPSession(p);
 await p.addInitScript(s=>localStorage.getItem('silexara:state:v2')??localStorage.setItem('silexara:state:v2',s),JSON.stringify({...seed,selected:1}));
 await p.goto(url);await p.waitForSelector('html[data-ready=true]');
 // A pointer to follow, and a line of words for each part.
 await p.evaluate(()=>{const m=document.createElement('div');m.id='film-pointer';m.setAttribute('popover','manual');m.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 2v17l4.6-4.2 3 6.7 3-1.3-3-6.6H18z" fill="#000" stroke="#fff" stroke-width="1.5"/></svg>';
  m.style.cssText='position:fixed;inset:0 auto auto 0;margin:0;padding:0;border:0;background:none;pointer-events:none;overflow:visible;transform:translate(720px,600px)';document.body.append(m);m.showPopover();
  addEventListener('pointermove',e=>{m.style.transform=`translate(${e.clientX-4}px,${e.clientY-2}px)`},true);window.top_=()=>{m.hidePopover();m.showPopover()}});
 const frames=[],captions=[];let t0=0,at={x:720,y:600};
 cdp.on('Page.screencastFrame',e=>{const f=path.join(dir,frames.length+'.jpg');fs.writeFileSync(f,Buffer.from(e.data,'base64'));frames.push([f,e.metadata.timestamp]);cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})});
 await cdp.send('Animation.enable');await cdp.send('Animation.setPlaybackRate',{playbackRate:1/SLOW});
 const real=ms=>p.waitForTimeout(ms*SLOW),ease=x=>x*x*(3-2*x);
 const move=async(x,y,ms=360)=>{const from={...at},start=Date.now(),all=ms*SLOW;for(;;){const k=Math.min(1,(Date.now()-start)/all),e=ease(k);at={x:from.x+(x-from.x)*e,y:from.y+(y-from.y)*e};await p.mouse.move(at.x,at.y);if(k===1)break;await p.waitForTimeout(12)}};
 const to=async(l,ms)=>{const b=await l.boundingBox();await move(b.x+b.width/2,b.y+b.height/2,ms)},click=async(l,wait=640)=>{await to(l);await p.mouse.down();await real(70);await p.mouse.up();await p.evaluate(()=>window.top_());await real(wait)};
 const dock=a=>p.locator(`#dock [data-app=${a}]`),b=(name,app)=>(app?p.locator(`.window[data-app=${app}]`):p).getByRole('button',{name,exact:true}).first(),say=text=>captions.push([text,Date.now()/1000]);
 const PARTS={
  windows:async()=>{say('Abrir: a janela sai do ícone no dock');await click(dock('tasks'));await click(dock('notes'));say('Alternar: profundidade e foco');await click(dock('tasks'));await click(dock('notes'));
   say('Minimizar e restaurar: o mesmo caminho, de ida e volta');await click(p.locator('.window[data-app=notes] [data-key*=minimize], .window[data-app=notes] button[aria-label^=Minimize]').first());await click(dock('notes'));},
  interrupt:async()=>{say('Interromper no meio: continua de onde está');await to(dock('notes'));for(const wait of[110,900]){await p.keyboard.press('Alt+Shift+ArrowDown');await real(wait);await p.mouse.down();await real(40);await p.mouse.up();await real(wait===110?170:640)}},
  snap:async()=>{say('Arrastar e encaixar: a janela levanta e assenta');const t=p.locator('.window[data-app=notes] .window-bar, .window[data-app=notes] header').first(),r=await t.boundingBox();await move(r.x+r.width/2,r.y+24);await p.mouse.down();await move(r.x+r.width/2-120,r.y+90,260);await move(6,420,420);await real(260);await p.mouse.up();await real(640)},
  theme:async()=>{say('Tema: a paleta parte do botão acionado');await click(dock('settings'));await click(p.locator('.sidebar').getByText('Appearance',{exact:true}),320);await click(p.locator('[data-key="theme:dark"]'),760);await click(p.locator('[data-key="theme:light"]'),760);await click(p.locator('[data-key="theme:dark"]'),760)},
  space:async()=>{say('Trocar de workspace: a área viaja para o lado certo');await click(p.locator('#ws-switch'),320);await click(p.getByRole('menuitemradio').or(p.getByRole('menuitem')).filter({hasText:'Personal'}).first(),700);await p.keyboard.press('Control+2');await real(760)},
  feedback:async()=>{say('Retorno: erro no campo e ação salva');await click(dock('tasks'));const w=p.locator('.window[data-app=tasks]');await click(b('Add task','tasks'),560);await p.keyboard.type('Review the motion',{delay:40*SLOW});await click(b('Add task','tasks'),900)},
 };
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,everyNthFrame:1});await real(300);
 for(const[n,f]of Object.entries(PARTS))if(!only||only.split(',').includes(n))await f();
 await real(500);await cdp.send('Page.stopScreencast');const end=Date.now()/1000;await browser.close();
 // One picture for every 1/60 s of the film: the last one that was on screen.
 t0=frames[0][1];const stills=path.join(dir,'stills');fs.mkdirSync(stills);for(let n=0,i=0;n/60<(end-t0)/SLOW;n++){while(frames[i+1]&&(frames[i+1][1]-t0)/SLOW<=n/60)i++;fs.linkSync(frames[i][0],path.join(stills,n+'.jpg'))}
 const say2=captions.map(([text,t],i)=>{const f=path.join(dir,`c${i}.txt`);fs.writeFileSync(f,text);return`drawtext=textfile=${f}:${process.env.FONT?`fontfile=${process.env.FONT}:`:''}fontsize=24:fontcolor=white:x=32:y=900+(60-text_h)/2:enable='between(t,${((t-t0)/SLOW).toFixed(2)},${(((captions[i+1]?.[1]??end)-t0)/SLOW).toFixed(2)})'`});
 const r=spawnSync('ffmpeg',['-y','-loglevel','error','-framerate','60','-i',path.join(stills,'%d.jpg'),'-vf',['pad=1440:960:0:0:black',...say2,'format=yuv420p'].join(','),'-c:v','libx264','-crf','20','-preset','slow','-movflags','+faststart',out],{encoding:'utf8'});
 console.log(r.stderr||`${out}: ${frames.length} frames recorded`);fs.rmSync(dir,{recursive:true,force:true});process.exitCode=r.status;
})();
