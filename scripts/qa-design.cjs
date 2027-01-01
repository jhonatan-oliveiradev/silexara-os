const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
const p=await b.newPage({viewport:{width:1440,height:1000}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('file://'+path.resolve('SILEXARA-OS-0.2.html'));await p.waitForSelector('html[data-ready=true]');
assert.equal(await p.locator('html').getAttribute('data-theme'),'light');
assert.ok(await p.locator('[data-icon] svg.s-icon').count()>20);
await p.screenshot({path:'silexara-light.png'});
await p.getByRole('button',{name:'Switch to dark appearance'}).click();assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');await p.screenshot({path:'silexara-dark.png'});
await p.reload();await p.waitForSelector('html[data-ready=true]');assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
await p.getByRole('button',{name:'Switch to light appearance'}).click();await p.keyboard.press('Control+k');await p.locator('#search').press('ArrowDown');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Overview');await p.keyboard.press('ArrowDown');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Tasks');await p.keyboard.press('Enter');await p.locator('#task-title').fill('Design tokens');await p.getByRole('button',{name:'Add task',exact:true}).click();await p.getByRole('button',{name:'Start',exact:true}).click();assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Complete');
await p.locator('#apps [data-view=overview]').click();await p.locator('#quick-note').fill('# Workspace notes\nReview the next milestone.');await p.screenshot({path:'silexara-example.png'});
await p.emulateMedia({reducedMotion:'reduce'});await p.locator('#apps [data-view=notes]').click();assert.equal(await p.locator('#notes').evaluate(e=>e.getAnimations().length),0);
const violations=await p.evaluate(()=>{let out=[];for(const e of document.querySelectorAll('body *')){if(e.hidden||e.closest('[hidden]')||!e.getClientRects().length||e.namespaceURI.includes('svg'))continue;const style=getComputedStyle(e);for(const prop of ['paddingTop','paddingBottom','paddingLeft','paddingRight','rowGap','columnGap']){const raw=style[prop],v=parseFloat(raw);if(Number.isFinite(v)&&raw.endsWith('px')&&Math.abs(v/4-Math.round(v/4))>.0001)out.push({tag:e.tagName,cls:e.className,prop,raw})}}return out});
assert.deepEqual(violations.filter(v=>!['INPUT','TEXTAREA','SELECT','OPTION'].includes(v.tag)),[]);
assert.deepEqual(errors,[]);console.log('PASS: original icons, light/dark persistence, keyboard launcher, focus retained, reduced motion, 4px padding/gap and no page errors.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
