// Flows found while checking 0.3 in Chromium, Firefox and WebKit. node scripts/qa-homologation.cjs [filter], BROWSER=firefox or webkit for the others.
const assert=require('node:assert/strict'),{run,saved,settle,url,design}=require('./harness.cjs');
const ready=p=>p.waitForSelector('html[data-ready=true]');
const btn=(p,name)=>p.getByRole('button',{name,exact:true});
const dock=(p,app)=>p.locator(`#dock [data-app=${app}]`);
const win=(p,app)=>p.locator(`.window[data-app=${app}]:not([inert])`);
const row=(p,text)=>win(p,'tasks').locator('.task-row').filter({hasText:text});
const undoNotice=p=>p.locator('#toast [data-stays]:not([inert])');
const dialog=p=>p.locator('dialog:not([inert])');
const second=async p=>{const q=await p.context().newPage();await q.goto(url);await ready(q);return q};
const titles=s=>Object.fromEntries(s.workspaces.map(w=>[w.title,w.tasks.map(t=>t.title)]));
const entry=(p,key)=>p.evaluate(k=>localStorage.getItem(k),key);
const space=(id,title,more={})=>({id,title,note:'',tasks:[],notes:[],missions:[],...more});
const data=(...workspaces)=>JSON.stringify({version:2,selected:0,workspaces,agents:[]});
const removed=(where,next=null)=>({id:'n1',tone:'success',title:'Task deleted',body:'"Lost" left this list.',at:1,action:{label:'Undo',command:'undo:n1'},undo:{kind:'tasks',space:where,next,index:0,item:{id:'lost',title:'Lost',status:0}}});
const session=(...notices)=>JSON.stringify({layouts:{},notices});
// What commit a043d69 left behind: "constructor" became "id-constructor-" in the state, and an Undo of it says "id-constructor", the other workspace.
const twins=(next,tasks=[])=>({'silexara:state:v2':data(space('id-constructor-','Reserved',{tasks}),space('id-constructor','Plain')),'silexara:session:v1':session(removed('id-constructor',next))});
const press=async(p,name)=>{await undoNotice(p).getByRole('button',{name:/^Undo/}).click();if(name)await dialog(p).getByRole('button',{name}).waitFor()};

run('Homologation',{
 'two tabs: an Undo survives when the other tab moves a window':async open=>{
  const p=await open(),q=await second(p);
  await dock(p,'tasks').click();
  await row(p,'Write the release note').getByRole('button',{name:/^Start/}).focus();await p.keyboard.press('Delete');
  await undoNotice(p).waitFor();
  await undoNotice(q).waitFor();
  await dock(q,'notes').click();await settle(q);
  await p.reload();await ready(p);
  await press(p);
  assert.ok((await saved(p)).workspaces[0].tasks.some(t=>t.title==='Write the release note'));
  await undoNotice(q).waitFor({state:'detached'});
 },
 'two tabs: each keeps its own workspace and what is being typed there':async open=>{
  const p=await open(),q=await second(p);
  await dock(p,'tasks').click();await p.getByPlaceholder('What do you want to accomplish?').fill('Only for Personal');
  await q.keyboard.press('Control+2');await q.waitForFunction(()=>document.getElementById('ws-name').textContent==='Studio');
  await dock(q,'tasks').click();await q.getByPlaceholder('What do you want to accomplish?').fill('From Studio');await q.keyboard.press('Enter');
  await q.waitForFunction(()=>localStorage.getItem('silexara:state:v2').includes('From Studio'));await p.waitForTimeout(200);
  assert.equal(await p.locator('#ws-name').innerText(),'Personal');
  await btn(p,'Add task').click();
  const all=titles(await saved(p));
  assert.ok(all.Personal.includes('Only for Personal'));assert.ok(!all.Studio.includes('Only for Personal'));
  assert.ok(all.Studio.includes('From Studio'));assert.ok(!all.Personal.includes('From Studio'));
 },
 'two tabs: an edit never writes over what the other tab saved, even before this tab hears of it':async open=>{
  const p=await open();await p.addInitScript(()=>{const add=window.addEventListener;window.addEventListener=function(type,...rest){if(type!=='storage')add.call(this,type,...rest)}});await p.reload();await ready(p);
  const q=await second(p);await dock(p,'tasks').click();
  await dock(q,'tasks').click();await q.getByPlaceholder('What do you want to accomplish?').fill('From the other tab');await q.keyboard.press('Enter');await q.waitForFunction(()=>localStorage.getItem('silexara:state:v2').includes('From the other tab'));
  await row(q,'Approve Ember tokens').getByRole('button',{name:/^Start/}).focus();await q.keyboard.press('Delete');await undoNotice(q).waitFor();
  await p.getByPlaceholder('What do you want to accomplish?').fill('From this tab');await p.keyboard.press('Enter');
  await row(p,'Write the release note').getByRole('button',{name:/^Start/}).focus();await p.keyboard.press('Delete');
  const s=await saved(p),now=s.workspaces[0].tasks.map(t=>t.title);assert.ok(now.includes('From the other tab')&&now.includes('From this tab'),now.join());assert.ok(!now.includes('Approve Ember tokens'));
  const notices=await p.evaluate(()=>JSON.parse(localStorage.getItem('silexara:session:v1')).notices.filter(n=>n.undo).map(n=>n.undo.item.title));assert.deepEqual(notices,['Write the release note','Approve Ember tokens']);
 },
 'two tabs: text that waits to be saved and the other tab\'s change are both kept':async open=>{
  const p=await open();
  await p.evaluate(()=>{const f=document.querySelector('.scratchpad');f.value='Typed here';f.dispatchEvent(new Event('input'));const key='silexara:state:v2',s=JSON.parse(localStorage.getItem(key));s.workspaces[0].tasks[0].title='Renamed there';localStorage.setItem(key,JSON.stringify(s))});
  await p.waitForFunction(()=>localStorage.getItem('silexara:state:v2').includes('Typed here'));
  assert.equal((await saved(p)).workspaces[0].tasks[0].title,'Renamed there');
 },
 'two tabs: a workspace deleted in one leaves the other in one that exists':async open=>{
  const p=await open(),q=await second(p);
  await q.keyboard.press('Control+2');await q.waitForFunction(()=>document.getElementById('ws-name').textContent==='Studio');
  await p.keyboard.press('Control+ArrowUp');await btn(p,'More for Studio').click();await p.getByRole('menuitem',{name:/Delete/}).click();await btn(p,'Delete workspace').click();
  await q.waitForFunction(()=>document.getElementById('ws-name').textContent==='Personal');
 },
 'old Undo: when two workspaces fit, it asks and writes nothing before the answer':async open=>{
  const storage=twins(null),p=await open({state:null,storage});
  await press(p,'Restore task');
  assert.deepEqual(titles(await saved(p)),{Reserved:[],Plain:[]});
  assert.match(await dialog(p).innerText(),/"Lost"/);
  await dialog(p).getByRole('button',{name:'Keep notice'}).click();await settle(p);
  assert.ok(await undoNotice(p).isVisible(),'nothing is lost by not answering');
  await p.reload();await ready(p);
  await press(p,'Restore task');
  await p.getByRole('combobox',{name:'Workspace'}).selectOption({label:'Reserved'});await dialog(p).getByRole('button',{name:'Restore task'}).click();
  assert.deepEqual(titles(await saved(p)),{Reserved:['Lost'],Plain:[]});
  await settle(p);assert.equal(await undoNotice(p).count(),0);
 },
 'old Undo: the task after it tells the workspace, so nothing is asked':async open=>{
  const p=await open({state:null,storage:twins('stays',[{id:'stays',title:'Stays',status:0}])});
  await press(p);
  assert.deepEqual(titles(await saved(p)),{Reserved:['Lost','Stays'],Plain:[]});
 },
 'old Undo: a new deletion in such a workspace is never in doubt':async open=>{
  const p=await open({state:null,storage:{'silexara:state:v2':data(space('id-constructor','Plain',{tasks:[{id:'t',title:'New one',status:0}]}),space('id-constructor-','Reserved'))}});
  await dock(p,'tasks').click();await row(p,'New one').getByRole('button',{name:/^Start/}).focus();await p.keyboard.press('Delete');
  await p.reload();await ready(p);await press(p);
  assert.deepEqual(titles(await saved(p)),{Plain:['New one'],Reserved:[]});
 },
 'repair: the original data is kept, and can be saved to a file':async open=>{
  const storage={'silexara:state:v2':data(space('constructor','Kept',{tasks:[{id:'t',title:'Old',status:0}]})),'silexara:session:v1':session()},p=await open({state:null,storage});
  assert.notEqual((await saved(p)).workspaces[0].id,'constructor');
  const kept=JSON.parse(await entry(p,'silexara:original'));
  assert.deepEqual([kept.state,kept.session],Object.values(storage));
  await p.reload();await ready(p);assert.equal(await entry(p,'silexara:original:2'),null,'one copy is enough');
  await dock(p,'settings').click();await win(p,'settings').getByText('Data and privacy').click();
  const[file]=await Promise.all([p.waitForEvent('download'),btn(p,'Save copies').click()]);
  const copies=JSON.parse(require('node:fs').readFileSync(await file.path(),'utf8'));
  assert.deepEqual(JSON.parse(copies['silexara:original']),kept);
 },
 'repair: with no room for the original, nothing is written until it was saved to a file':async open=>{
  const big=data(space('constructor','Kept',{notes:Array.from({length:30},(_,i)=>({id:'n'+i,body:'x'.repeat(100000),updated:1}))})),p=await open({state:null,storage:{'silexara:state:v2':big}});
  assert.ok(await entry(p,'silexara:state:v2')===big);assert.equal(await entry(p,'silexara:original'),null);
  const[file]=await Promise.all([p.waitForEvent('download'),p.locator('#toast').getByRole('button',{name:'Save original'}).click()]);
  assert.ok(JSON.parse(require('node:fs').readFileSync(await file.path(),'utf8')).state===big);
  const now=await saved(p);assert.equal(now.workspaces[0].id,'id-constructor');assert.equal(now.workspaces[0].notes.length,30);
  await p.waitForFunction(()=>/Saved locally/.test(document.getElementById('save-status').textContent));
 },
 'long words wrap on every screen, from 320 to 1440 px':async open=>{
  const word='Donaudampfschifffahrtsgesellschaftskapitaen'.repeat(2),tasks=[0,1,2].map(s=>({id:'t'+s,title:word,status:s})),missions=[0,1,2].map(s=>({id:'m'+s,title:word+word,provider:word,status:s,scope:1,granted:3}));
  const state={version:2,selected:0,workspaces:[space('w',word,{tasks,missions,note:word,notes:[{id:'n',body:'# '+word+'\n'+word,updated:1}]}),space('e',word+'2')],agents:[{id:'a',name:word,kind:word,scope:3}]};
  for(const size of[[1440,900],[768,1024],[390,844],[320,568]]){
   const p=await open({state,size}),check=async at=>{await settle(p);assert.deepEqual(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('.main,#home,#workspaces,.widget,.task-row,.mission-row,.agent-card,.ws-card,.dialog-panel,.notification,.state-panel')].filter(e=>e.checkVisibility()&&e.scrollWidth-e.clientWidth>1).map(e=>e.className||e.id||e.tagName)),[],`${size} ${at}`)};
   await check('home');for(const name of['Tasks','Notes','Agents','All workspaces']){await p.keyboard.press('Control+k');await p.keyboard.type(name);await p.keyboard.press('Enter');await check(name)}
   await p.keyboard.press('Control+2');await p.keyboard.press('Control+k');await p.keyboard.type('Tasks');await p.keyboard.press('Enter');await check('empty tasks');await p.context().close();
  }
 },
 'design: empty screens offer the first step':async open=>{
  for(const size of[[1440,900],[390,844]]){
   const p=await open({state:{version:2,selected:0,workspaces:[space('w','Personal')],agents:[]},size}),go=async name=>{await p.keyboard.press('Control+k');await p.keyboard.type(name);await p.keyboard.press('Enter');await settle(p)};
   for(const name of['Tasks','Notes','Agents']){await go(name);assert.equal(await p.locator('.window.is-active .state-tile svg').innerHTML(),await p.evaluate(async()=>{const d=document.createElement('div');d.innerHTML=(await import('silexara/icons.mjs')).iconMarkup('plus');return d.firstElementChild.innerHTML}),name)}
   await go('Tasks');await win(p,'tasks').locator('.state-panel').getByRole('button',{name:'Add task'}).click();
   assert.equal(await p.evaluate(()=>document.activeElement.dataset.key),'task-title');await p.context().close();
  }
 },
 'design: keyboard focus on a task shows its keys, a pointer does not':async open=>{
  const p=await open();await dock(p,'tasks').click();const hints=win(p,'tasks').locator('.list-hints');
  assert.ok(await hints.isHidden());
  await p.getByPlaceholder('What do you want to accomplish?').focus();await p.keyboard.press('Tab');await p.keyboard.press('Tab');
  assert.match((await hints.innerText()).replace(/\s+/g,' '),/Up \/ Down Move Enter Next step N New task/);
  await p.keyboard.press('Shift+Tab');await p.keyboard.press('Shift+Tab');assert.ok(await hints.isHidden());
 },
 'design: backup buttons are short on a phone, and replacing shows its icon':async open=>{
  const p=await open({size:[390,844]});await p.keyboard.press('Control+k');await p.keyboard.type('import');await p.keyboard.press('Enter');await settle(p);
  assert.equal(await btn(p,'Export backup').innerText(),'Export');assert.equal(await btn(p,'Import backup').innerText(),'Import');
  await p.locator('#import-file').setInputFiles({name:'b.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(design))});
  await btn(p,'Replace data').waitFor();assert.equal(await btn(p,'Replace data').locator('svg').count(),1);
 },
});
