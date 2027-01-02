// Draws the screens of the design file with the same data, clock and size, for side by side review.
// node scripts/capture.cjs <output folder> [scale] [name filter, a regular expression]. A screen with no workspace starts at first use.
const playwright=require('playwright'),fs=require('node:fs'),path=require('node:path');
const [out='captures',scale='1',only='']=process.argv.slice(2),seed=fs.readFileSync(path.join(__dirname,'fixtures/design.json'),'utf8');
const url='file://'+path.resolve(__dirname,'../SILEXARA-OS-0.3.html'),desk=[1440,900],phone=[390,844],tablet=[768,1024];
const open=async(p,name)=>{await p.keyboard.press('Control+k');await p.keyboard.type(name);await p.keyboard.press('Enter')};
const click=(p,name,role='button')=>p.getByRole(role,{name,exact:true}).first().click();
const tab=(p,name)=>p.locator('#tab-bar').getByText(name,{exact:true}).click();
const more=(p,name)=>p.getByRole('button',{name:'More for '+name,exact:true}).click(),item=(p,name)=>p.getByRole('menuitem',{name}).click(),spaces=p=>p.keyboard.press('Control+ArrowUp'),phoneSpaces=async p=>{await tab(p,'More');await p.locator('#more').getByText('Workspaces').click()};
const step=async(p,n)=>{if(n)await click(p,'Set up');if(n>1)await click(p,'Continue')};
const NOTE='Write the release note';
const EMPTY={version:2,selected:0,workspaces:[{id:'w',title:'Personal',note:'',tasks:[],notes:[],missions:[]}],agents:[]},WORD='Donaudampfschifffahrtsgesellschaftskapitaen',LONG={...EMPTY,workspaces:[{...EMPTY.workspaces[0],title:WORD+WORD,tasks:[{id:'t',title:WORD+WORD,status:0}],missions:[{id:'m',title:WORD+WORD,provider:WORD+WORD,status:0,scope:1,granted:3}]}]};
const backupFile=p=>p.locator('#import-file').setInputFiles({name:'silexara-backup.json',mimeType:'application/json',buffer:Buffer.from(seed)});
const data=p=>open(p,'import');
// The `selected` value can be a whole state instead.
const SCREENS={
 'empty-tasks':[desk,EMPTY,p=>open(p,'Tasks')],'empty-notes':[desk,EMPTY,p=>open(p,'Notes')],'empty-agents':[desk,EMPTY,p=>open(p,'Agents')],'tasks-keyboard':[desk,0,async p=>{await open(p,'Tasks');await p.getByPlaceholder('What do you want to accomplish?').focus();for(let i=0;i<4;i++)await p.keyboard.press('Tab')}],'import-confirm':[desk,0,async p=>{await data(p);await backupFile(p)}],
 'phone-empty-tasks':[phone,EMPTY,p=>tab(p,'Tasks')],'phone-data':[phone,0,data],'phone-long-home':[[320,568],LONG],'phone-long-agents':[phone,LONG,p=>tab(p,'Agents')],
 home:[desk,0],'launcher':[desk,0,async p=>{await p.keyboard.press('Control+k')}],'launcher-search':[desk,0,async p=>{await p.keyboard.press('Control+k');await p.keyboard.type('no')}],'launcher-empty':[desk,0,async p=>{await p.keyboard.press('Control+k');await p.keyboard.type('paint')}],
 'workspace-menu':[desk,0,p=>p.locator('#ws-switch').click()],notifications:[desk,0,async p=>{await p.locator('[data-app=settings]').first().click();await p.getByRole('button',{name:'Data and privacy'}).click();await click(p,'Export backup');await p.locator('#brand').click();await p.locator('#bell').click()}],
 workspaces:[desk,0,p=>p.keyboard.press('Control+ArrowUp')],'new-workspace':[desk,0,async p=>{await p.keyboard.press('Control+ArrowUp');await p.keyboard.press('Alt+Shift+N');await click(p,'Create workspace')}],
 tasks:[desk,0,p=>open(p,'Tasks')],notes:[desk,0,p=>open(p,'Notes')],tiled:[desk,1,async p=>{await open(p,'Notes');await open(p,'Tasks');await p.getByRole('button',{name:'Tasks: window menu'}).click();await p.getByRole('menuitem',{name:/Side by side/}).click()}],
 'delete-note':[desk,0,async p=>{await open(p,'Notes');await click(p,'Delete note')}],files:[desk,0,p=>open(p,'Files')],orla:[desk,0,p=>open(p,'Orla')],agents:[desk,1,p=>open(p,'Agents')],'register-agent':[desk,0,async p=>{await open(p,'Agents');await click(p,'Register agent')}],
 review:[desk,1,async p=>{await open(p,'Agents');await p.getByRole('button',{name:/^Review/}).first().click()}],
 ...Object.fromEntries([['appearance','Appearance'],['keyboard','Keyboard'],['data','Data and privacy'],['about','About']].map(([k,n])=>['settings-'+k,[desk,0,async p=>{await p.locator('#dock [data-app=settings]').click();await p.locator('.sidebar').getByText(n,{exact:true}).click()}]])),
 'home-dark':[desk,0,null,'dark'],'tiled-dark':[desk,1,null,'dark'],'settings-dark':[desk,0,p=>p.locator('#dock [data-app=settings]').click(),'dark'],
 'tablet-home':[tablet,0],'tablet-tasks':[tablet,0,p=>open(p,'Tasks')],'phone-home':[phone,0],'phone-tasks':[phone,0,p=>tab(p,'Tasks')],'phone-notes':[phone,0,p=>tab(p,'Notes')],'phone-note':[phone,0,async p=>{await tab(p,'Notes');await p.locator('.note-item').first().click()}],'phone-agents':[phone,1,p=>tab(p,'Agents')],
 'phone-review':[phone,1,async p=>{await tab(p,'Agents');await p.getByRole('button',{name:/^Review/}).first().click()}],'phone-more':[phone,0,p=>tab(p,'More')],'phone-settings':[phone,0,async p=>{await tab(p,'More');await p.locator('#more').getByText('Settings').click()}],'phone-appearance':[phone,0,async p=>{await tab(p,'More');await p.locator('#more').getByText('Settings').click();await p.getByText('Appearance').first().click()}],
 'task-menu':[desk,0,async p=>{await open(p,'Tasks');await more(p,NOTE)}],'task-rename':[desk,0,async p=>{await open(p,'Tasks');await more(p,NOTE);await item(p,/Rename/);await p.keyboard.type('Write the 0.4 release note')}],'task-deleted':[desk,0,async p=>{await open(p,'Tasks');await p.getByRole('button',{name:/^Start: Write/}).focus();await p.keyboard.press('Delete')}],'mission-discarded':[desk,1,async p=>{await open(p,'Agents');await p.getByRole('button',{name:/^Discard/}).first().click()}],
 'workspace-card-menu':[desk,0,async p=>{await spaces(p);await more(p,'Studio')}],'workspace-rename-error':[desk,0,async p=>{await spaces(p);await more(p,'Studio');await item(p,/Rename/);await p.keyboard.press('Delete');await p.keyboard.press('Enter')}],'workspace-delete':[desk,0,async p=>{await spaces(p);await more(p,'Studio');await item(p,/Delete/)}],'workspace-deleted':[desk,0,async p=>{await spaces(p);await more(p,'Studio');await item(p,/Delete/);await click(p,'Delete workspace')}],'workspace-only':[desk,0,async p=>{await spaces(p);await more(p,'Studio');await item(p,/Delete/);await click(p,'Delete workspace');await more(p,'Personal')}],
 'first-welcome':[desk,null],'first-restore-error':[desk,null,p=>p.locator('#import-file').setInputFiles({name:'x.json',mimeType:'application/json',buffer:Buffer.from('{}')})],'first-name':[desk,null,p=>step(p,1)],'first-comfort':[desk,null,p=>step(p,2)],'first-day':[desk,null,async p=>{await step(p,2);await click(p,'Open SILEXARA OS')}],
 'task-menu-dark':[desk,0,async p=>{await open(p,'Tasks');await more(p,NOTE)},'dark'],'workspace-delete-dark':[desk,0,async p=>{await spaces(p);await more(p,'Studio');await item(p,/Delete/)},'dark'],'first-welcome-dark':[desk,null,null,'dark'],
 'tablet-workspaces':[tablet,0,async p=>{await spaces(p);await more(p,'Studio')}],'tablet-first-welcome':[tablet,null],'tablet-first-comfort':[tablet,null,p=>step(p,2)],
 'phone-workspaces':[phone,0,phoneSpaces],'phone-workspace-menu':[phone,0,async p=>{await phoneSpaces(p);await more(p,'Studio')}],'phone-workspace-rename':[phone,0,async p=>{await phoneSpaces(p);await more(p,'Studio');await item(p,/Rename/);await p.keyboard.type('Client studio')}],'phone-workspace-delete':[phone,0,async p=>{await phoneSpaces(p);await more(p,'Studio');await item(p,/Delete/)}],
 'phone-task-menu':[phone,0,async p=>{await tab(p,'Tasks');await more(p,NOTE)}],'phone-task-deleted':[phone,0,async p=>{await tab(p,'Tasks');await more(p,NOTE);await item(p,/Delete/)}],'phone-mission-discarded':[phone,1,async p=>{await tab(p,'Agents');await p.getByRole('button',{name:/^Discard/}).first().click()}],
 'phone-first-welcome':[phone,null],'phone-first-name':[phone,null,p=>step(p,1)],'phone-first-comfort':[phone,null,p=>step(p,2)],'phone-first-day':[phone,null,async p=>{await step(p,2);await click(p,'Open SILEXARA OS')}],
};
SCREENS['tiled-dark'][2]=SCREENS.tiled[2];
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await playwright[process.env.BROWSER||'chromium'].launch();
 for(const[name,[size,workspace,act,theme='light']]of Object.entries(SCREENS)){
  if(!new RegExp(only).test(name))continue;
  const c=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:Number(scale),colorScheme:theme,hasTouch:size===phone,timezoneId:'UTC'}),p=await c.newPage();
  p.on('pageerror',e=>{console.log(name,'page error',e.message);process.exitCode=1});
  await p.clock.setFixedTime(new Date('2027-01-01T12:24:00Z'));if(workspace!=null)await p.addInitScript(s=>localStorage.setItem('silexara:state:v2',s),JSON.stringify(typeof workspace==='object'?workspace:{...JSON.parse(seed),selected:workspace}));
  await p.setDefaultTimeout(3000);await p.goto(url);await p.waitForSelector('html[data-ready=true]');
  try{await act?.(p)}catch(e){console.log(name,e.message.split('\n').slice(0,4).join(' | '));process.exitCode=1}
  await p.mouse.move(size[0]/2,size[1]-2);await p.waitForTimeout(600);await p.screenshot({path:path.join(out,name+'.png')});await c.close();
 }
 await browser.close();
})();
