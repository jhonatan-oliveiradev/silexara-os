// How fluid each transition is: time between frames, script, style and layout work while it runs, and what is left after it.
// node scripts/measure-motion.cjs [rounds]. Chromium only. Frame times depend on the machine, and a headless browser draws without a GPU:
// compare runs on one machine. The layout and style counts do not depend on the GPU.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const rounds=Number(process.argv[2]||5),seed=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/design.json'),'utf8')),url='file://'+path.resolve(__dirname,'../SILEXARA-OS-0.3.html');
const click=sel=>p=>p.evaluate(s=>document.querySelector(s).click(),sel),key=k=>p=>p.keyboard.press(k);
const STEPS=[['open a window',click('#dock [data-app=tasks]')],['open a second window',click('#dock [data-app=notes]')],['bring a window forward',key('F6')],['snap to the left half',key('Alt+Shift+ArrowLeft')],['minimize',key('Alt+Shift+ArrowDown')],['restore from the dock',click('#dock [data-app=tasks]')],['open Settings',click('#dock [data-app=settings]')],['theme to dark',click('[data-key="theme:dark"]')],['theme to light',click('[data-key="theme:light"]')],['change workspace',key('Control+2')]];
const q=(a,f)=>a.length?[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*f))]:0;
(async()=>{
 const browser=await chromium.launch(),all=Object.fromEntries(STEPS.map(([n])=>[n,{frames:[],layouts:[],later:[],styles:[],task:[],rest:0}]));
 for(let i=0;i<rounds;i++){
  const c=await browser.newContext({viewport:{width:1440,height:900}}),p=await c.newPage(),cdp=await c.newCDPSession(p);await cdp.send('Performance.enable');
  await p.addInitScript(s=>localStorage.getItem('silexara:state:v2')??localStorage.setItem('silexara:state:v2',s),JSON.stringify(seed));await p.goto(url);await p.waitForSelector('html[data-ready=true]');await p.waitForTimeout(400);
  const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  for(const[name,act]of STEPS){
   await p.evaluate(()=>{const me=window.at=[],f=t=>{if(window.at!==me)return;me.push(t);requestAnimationFrame(f)};requestAnimationFrame(f)});
   const a=await metrics();await act(p);await p.waitForTimeout(60);const m=await metrics();await p.waitForTimeout(640);const b=await metrics(),r=await p.evaluate(()=>{const at=window.at;window.at=null;return{at,rest:document.getAnimations().length}}),out=all[name];
   out.frames.push(...r.at.slice(1).map((t,j)=>t-r.at[j]));out.layouts.push(m.LayoutCount-a.LayoutCount);out.later.push(b.LayoutCount-m.LayoutCount);out.styles.push(b.RecalcStyleCount-a.RecalcStyleCount);out.task.push((b.ScriptDuration+b.LayoutDuration+b.RecalcStyleDuration-a.ScriptDuration-a.LayoutDuration-a.RecalcStyleDuration)*1000);out.rest=Math.max(out.rest,r.rest);
  }
  // At rest, once the save message is gone: nothing scheduled, nothing drawn.
  await p.waitForTimeout(2500);const a=await metrics();await p.waitForTimeout(1500);const b=await metrics();all['at rest, 1.5 s']??={idle:[]};all['at rest, 1.5 s'].idle.push([b.LayoutCount-a.LayoutCount,b.RecalcStyleCount-a.RecalcStyleCount]);await c.close();
 }
 console.log(`Chromium ${browser.version()}, headless, 1440 x 900, ${rounds} rounds\n`);console.log('| Transition | Median frame | 95% | Worst | Frames over 34 ms | Script, style and layout | Layouts at the start | Layouts while it moves | Left running |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
 for(const[n,o]of Object.entries(all))console.log(o.idle?`\n${n}: layouts ${o.idle.map(x=>x[0]).join(', ')}; style ${o.idle.map(x=>x[1]).join(', ')}`:`| ${n} | ${q(o.frames,.5).toFixed(1)} ms | ${q(o.frames,.95).toFixed(1)} ms | ${Math.max(...o.frames).toFixed(0)} ms | ${o.frames.filter(x=>x>34).length} of ${o.frames.length} | ${q(o.task,.5).toFixed(1)} ms | ${q(o.layouts,.5)} | ${q(o.later,.5)} | ${o.rest} |`);
 await browser.close();
})();
