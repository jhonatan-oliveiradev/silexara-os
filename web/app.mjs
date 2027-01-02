import {fresh,validate,newWorkspace,changeWorkspace,createMission,reviewMission,registerAgent,setMissionScope,createNote,deleteNote,noteTitle,LIMITS,backup,renameTask,deleteTask,renameWorkspace,deleteWorkspace,discardMission,restore} from './state.mjs';
import * as wm from './windows.mjs';
import {KEYS,addNotice,noLayouts,peek,readPrefs,readSaved,readSession,resolvePrefs} from './session.mjs';
import {commandFor} from './shortcuts.mjs';
import {symbol} from './icons.mjs';
import {h,icon,swap,focusKey,arrowKeys} from './dom.mjs';
import {badge,button,checkbox,divider,field,iconButton,select,toggle} from './components.mjs';
import {ask,closePopup,launcher,menu,noticeCard,notices,popupOpenFor,sheet} from './dialogs.mjs';
import * as motion from './motion.mjs';
import {appSkeleton,viewSkeleton} from './skeleton.mjs';
import {clock,plural} from './format.mjs';
import {SCOPES,noteList} from './apps/shared.mjs';
import * as setup from './apps/setup.mjs';
import * as home from './apps/home.mjs';
import * as workspaces from './apps/workspaces.mjs';
import * as tasks from './apps/tasks.mjs';
import * as notes from './apps/notes.mjs';
import * as agents from './apps/agents.mjs';
import * as settings from './apps/settings.mjs';
import {files,orla} from './apps/concepts.mjs';

const $=id=>document.getElementById(id),root=document.documentElement;
const APPS={tasks,notes,files,agents,orla,settings};
const DOCK=['launcher','|','home','tasks','notes','files','agents','orla','|','settings'],TABS=['home','tasks','notes','agents','more'];
const NARROW=704;
// A wait shorter than this shows nothing. The check of a save stays long enough to be seen.
const WAIT=160,CHECK=1600;
const media=Object.fromEntries(Object.entries({dark:'(prefers-color-scheme: dark)',opaque:'(prefers-reduced-transparency: reduce)',reduced:'(prefers-reduced-motion: reduce)',phone:'(max-width: 767px)'}).map(([k,q])=>[k,matchMedia(q)]));
const read=key=>{try{return localStorage.getItem(key)}catch{return null}};
let core,state=fresh(),session={layouts:noLayouts(),notices:[]},prefs=readPrefs(read(KEYS.prefs),read(KEYS.legacyTheme)),loadError=null,save={ok:true},saveTimer=0,toastTimer=0,checkTimer=0,refused=false,moved=false,original=null,keyMenu=false,drawing=false;
const frames=new Map();
const ui={filter:'all',draftTask:'',taskError:null,note:null,editing:null,section:null,setup:null};

// ---- Context given to every app -------------------------------------------------------------
const ctx={
 ui,get state(){return state},get core(){return core},get prefs(){return prefs},get save(){return save},get loadError(){return loadError},get hasCopies(){return Object.keys(copies()).length>0},
 get phone(){return media.phone.matches},get effective(){return resolvePrefs(prefs,systemPrefs())},
 space:()=>state.workspaces[state.selected],now:()=>new Date(),run:(command,arg)=>run(command,arg),refresh:()=>refresh(),say:text=>{$('live').textContent='';requestAnimationFrame(()=>{$('live').textContent=text})},
 set(change){Object.assign(ui,change);refresh()},
 focus:key=>focusKey($('stage'),key),
 // Not accepted: the field takes focus and shakes once. Its message is already drawn.
 deny(key){if(ctx.focus(key))motion.refuse(document.activeElement)},
 // Structural changes: save at once and draw again.
 act(change){if(blocked())return false;sync();try{change()}catch(e){notify({tone:'error',title:'That did not work',body:e.message});return false}persist();refresh();return true},
 // Typing: save shortly after, and leave the field alone. When the text is refused, the field goes back to what was kept, and the reason is said once.
 write(field,kept,change){if(blocked())return false;if(!saveTimer)sync();try{change();waiting.set(field,change)}catch(e){const at=Math.min(field.selectionStart,kept.length);field.value=kept;field.setSelectionRange(at,at);if(!refused)notify({tone:'error',title:'That text was not added',body:e.message});refused=true;return false}refused=false;if(save.ok)showSave('pending');clearTimeout(saveTimer);saveTimer=setTimeout(flush,250);return true},
 // `from` is the control that was used. A new theme spreads from its center.
 prefer(change,from){const was=ctx.effective.theme;prefs={...prefs,...change};store(KEYS.prefs,prefs);const draw=()=>{applyPrefs();refresh()};if(ctx.effective.theme===was)draw();else motion.spread(motion.centerOf(from),draw)},
};
const systemPrefs=()=>({dark:media.dark.matches,opaque:media.opaque.matches,reduced:media.reduced.matches});
function applyPrefs(){const on=ctx.effective;root.dataset.theme=on.theme;root.dataset.material=on.opaque?'opaque':'glass';root.dataset.motion=on.reduced?'reduced':'standard'}
// What this tab last read or wrote, to notice when another tab has saved since.
const known={},waiting=new Map(); // `waiting`: typed text that is not saved yet, by field.
const store=(key,value)=>{const text=typeof value==='string'?value:JSON.stringify(value);try{localStorage.setItem(key,text);known[key]=text;return true}catch{return false}};
function blocked(){if(!loadError)return false;notify({tone:'error',title:'Saved data needs attention',body:'Import a backup or start empty before you change anything.',action:{label:'Go to Home',command:'home'}});return true}
// Saves what was typed, on top of what another tab may have saved meanwhile.
function flush(){sync();persist()}
function persist(){
 clearTimeout(saveTimer);saveTimer=0;waiting.clear();if(loadError)return;
 const ok=moved?storeMoved():store(KEYS.state,state);if(ok&&save.ok&&root.dataset.ready)showSave('done');if(ok===save.ok)return;
 save={ok};renderStatus();refresh();
 if(!ok&&moved&&!original.kept)notify({tone:'error',title:'Changes are not saved',body:'Some IDs had to be repaired, and there is no room here to keep the original data. Save it to a file to go on.',action:{label:'Save original',command:'export-original'}});
 else if(!ok)notify({tone:'error',title:'Changes are not saved',body:'This browser has no room left, or its storage is off. Export a backup to keep your work.',action:{label:'Export backup',command:'export-backup'}});
}
// After IDs were replaced, state and session are written together or not at all, so that layouts and Undo never point to another workspace.
// The data from before is copied first, or saved to a file when there is no room for a copy.
function storeMoved(){
 const old=read(KEYS.session),copy=original.kept?{}:keepCopy(KEYS.original,original.text);if(!copy)return false;
 const back=()=>{if(copy.added)localStorage.removeItem(copy.added);return false};
 if(!store(KEYS.session,session))return back();
 if(!store(KEYS.state,state)){if(old==null)localStorage.removeItem(KEYS.session);else store(KEYS.session,old);return back()}
 moved=false;return true;
}
// Keeps a text next to any earlier copy. `added` names the new copy. Returns null when there is no room.
function keepCopy(base,value){
 let key=base,n=1,there;while((there=read(key))!=null&&there!==value)key=`${base}:${++n}`;
 return there!=null?{}:store(key,value)?{added:key}:null;
}
const copies=()=>{try{return Object.fromEntries(Object.entries(localStorage).filter(([k])=>[KEYS.recovery,KEYS.original].some(b=>k===b||k.startsWith(b+':'))))}catch{return{}}};
const saveSession=()=>ui.setup||(moved?storeMoved():store(KEYS.session,session));
function download(text,name,type){const url=URL.createObjectURL(new Blob([text],{type})),a=h('a',{href:url,download:name});a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}

// ---- Layout -----------------------------------------------------------------------------------
const layout=()=>session.layouts[ctx.space().id]??=wm.freshLayout();
const stage=()=>({w:$('stage').clientWidth,h:$('stage').clientHeight});
function setLayout(next,{focus=true,draw=true,hand}={}){
 const prev=layout();if(next===prev)return;sync();
 session.layouts[ctx.space().id]=next;saveSession();drawing=true;try{renderShell(prev,draw,hand)}finally{drawing=false}if(focus)focusCurrent();
}
function focusCurrent(){
 const app=wm.active(layout());
 if(app){const f=frames.get(app);if(!f.el.contains(document.activeElement))f.el.focus({preventScroll:true})}
 else if(!$(layout().view)?.contains(document.activeElement))$('stage').focus({preventScroll:true});
}
const dockTile=app=>$('dock').querySelector(`[data-app="${app}"] .dock-tile`);

// ---- Window frames ---------------------------------------------------------------------------
function createFrame(app){
 const{info}=APPS[app],el=h('section',{class:'window','data-app':app,tabindex:'-1','aria-label':info.title}),bar=h('header',{class:'title-bar'}),content=h('div',{class:'window-content'});
 el.append(bar,content,...['n','s','e','w','ne','nw','se','sw'].map(dir=>h('div',{class:'resize','data-dir':dir,'aria-hidden':'true'})));
 el.addEventListener('pointerdown',()=>activate(app),true);el.addEventListener('focusin',()=>activate(app));
 el.addEventListener('contextmenu',e=>{if(ctx.phone||e.target.closest('input,textarea,a,.document'))return;e.preventDefault();const box=e.target.getBoundingClientRect();windowMenu(app,e.clientX||box.x,e.clientY||box.bottom)});
 bar.addEventListener('dblclick',e=>{if(!ctx.phone&&!e.target.closest('button'))setLayout(wm.toggleMax(layout(),app))});
 bar.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))drag(e,app,null)});
 el.querySelectorAll('.resize').forEach(x=>x.addEventListener('pointerdown',e=>drag(e,app,x.dataset.dir)));
 $('windows').append(el);return{el,bar,content,narrow:null};
}
// Drawing puts focus back into the field it came from. That is not a choice of window.
function activate(app){if(!drawing&&wm.active(layout())!==app&&layout().view==='windows')setLayout(wm.focus(layout(),app),{focus:false,draw:false})}
function windowMenu(app,x,y){
 const win=wm.find(layout(),app),narrow=wm.canTile(stage())?null:'Too narrow';
 menu({label:`${APPS[app].info.title} window`,anchor:frames.get(app).bar.querySelector('.window-icon'),x,y,items:[
  {label:'Place on the left',icon:'display',reason:narrow,run:()=>run('tile-left',app)},{label:'Place on the right',icon:'display',reason:narrow,run:()=>run('tile-right',app)},{label:'Side by side with next',icon:'grid',reason:narrow??(wm.visible(layout()).length<2?'One window':null),run:()=>run('tile-pair',app)},
  {label:win.mode==='max'?'Restore':'Maximize',icon:'maximize',run:()=>run('toggle-max',app)},{label:'Default size',icon:'display',reason:win.mode==='default'?'In use':null,run:()=>setLayout(wm.tile(layout(),app,'default'))},'-',
  {label:'Minimize',icon:'minimize',run:()=>run('minimize',app)},{label:'Close',icon:'close',run:()=>run('close-window',app)}]});
}
// Under the hand, a window moves with `translate`, and a resize is live. Everything after the release belongs to motion.mjs.
function drag(e,app,dir){
 if(e.button!==0||ctx.phone)return;
 const size=stage(),win=wm.find(layout(),app),from=wm.rectOf(win,size),el=frames.get(app).el,target=e.currentTarget,origin=$('stage').getBoundingClientRect(),x0=e.clientX,y0=e.clientY;
 let rect=null,snap=null,start=from,trail=[];target.setPointerCapture(e.pointerId);
 const lift=()=>{
  document.body.style.setProperty('--drag-cursor',dir?getComputedStyle(target).cursor:'grabbing');document.body.classList.add('is-dragging');el.classList.add('is-lifted');
  if(dir||win.mode==='free')return;
  const w=Math.min(from.w,Math.round(size.w*.6)),hgt=Math.min(from.h,Math.round(size.h*.8)),was=motion.seen(el);start={x:x0-origin.x-w*((x0-origin.x-from.x)/from.w),y:from.y,w,h:hgt};position(el,start);drawBody(app,w);settleFrom(app,was)};
 const move=ev=>{
  const dx=ev.clientX-x0,dy=ev.clientY-y0;if(!rect){if(Math.hypot(dx,dy)<4)return;lift()}
  trail=[...trail.filter(p=>ev.timeStamp-p.t<80),{t:ev.timeStamp,x:ev.clientX,y:ev.clientY}];
  rect=wm.clampRect(dir?wm.resizeRect(start,dir,dx,dy):{...start,x:start.x+dx,y:start.y+dy},size);
  if(dir){position(el,rect);drawBody(app,rect.w);return}
  el.style.translate=`${rect.x-start.x}px ${rect.y-start.y}px`;showTarget(wm.snapTarget(ev.clientX-origin.x,ev.clientY-origin.y,size))};
 const showTarget=next=>{if(next===snap)return;const box=$('snap'),was=snap?motion.seen(box):{...motion.seen(el),o:0};snap=next;
  if(!snap){motion.fade(box,false).then(done=>{if(done){box.hidden=true;motion.rest(box)}});return}
  box.hidden=false;position(box,wm.rectOf({mode:snap},size));motion.morph(box,was)};
 const end=commit=>{target.removeEventListener('pointermove',move);target.removeEventListener('pointerup',up);target.removeEventListener('pointercancel',cancel);removeEventListener('keydown',key,true);document.body.classList.remove('is-dragging');el.classList.remove('is-lifted');const goal=snap;showTarget(null);if(!rect)return;
  if(!commit){const was=motion.seen(el);position(el,from);drawBody(app,from.w);settleFrom(app,was);return}
  const a=trail[0],b=trail.at(-1),t=Math.max(16,b.t-a.t)/1000;
  setLayout(goal?wm.tile(wm.place(layout(),app,start),app,goal):wm.place(layout(),app,rect),{focus:false,hand:{x:(b.x-a.x)/t,y:(b.y-a.y)/t}})};
 const up=()=>end(true),cancel=()=>end(false),key=ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();end(false)}};
 target.addEventListener('pointermove',move);target.addEventListener('pointerup',up);target.addEventListener('pointercancel',cancel);addEventListener('keydown',key,true);
}
const position=(el,r)=>Object.assign(el.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px',translate:''});
// Takes a window from where it was seen to where it now is. Its text keeps its shape, and the controls stay at the edge.
const settleFrom=(app,was,hand)=>{const{el,bar,content}=frames.get(app);motion.morph(el,was,{hand,parts:[bar,content],end:bar.querySelector('.window-controls')})};

// ---- Drawing ---------------------------------------------------------------------------------
// Draws the inside of one window. With a width, it only draws when the layout crosses the narrow limit.
function drawBody(app,width){
 const f=frames.get(app),phone=ctx.phone,narrow=phone||(width??wm.rectOf(wm.find(layout(),app),stage()).w)<NARROW;
 if(width!=null&&f.narrow===narrow)return;
 f.narrow=narrow;if(width==null)motion.carry(f.el,()=>fillBody(app,f,phone,narrow));else fillBody(app,f,phone,narrow);
}
function fillBody(app,f,phone,narrow){
 const{info,view}=APPS[app],out=view(ctx,{narrow}),win=wm.find(layout(),app),title=out.title??info.title;
 f.el.setAttribute('aria-label',title);f.el.classList.toggle('is-narrow',narrow);
 if(phone){const head=out.header??{title:info.title,actions:[]};
  swap(f.bar,head.back&&iconButton({label:head.back.label,icon:'back',key:head.back.key,onClick:head.back.run}),h('h1',null,head.title),...head.actions.map(a=>iconButton({...a,key:'tool:'+a.icon,onClick:()=>run(a.command)})));
 }else swap(f.bar,iconButton({label:`${title}: window menu`,icon:info.icon,key:'window-menu',attrs:{class:'icon-btn window-icon','aria-haspopup':'menu','aria-expanded':'false','data-tip':null},onClick:e=>{if(popupOpenFor(e.currentTarget)){closePopup();return}const b=e.currentTarget.getBoundingClientRect();windowMenu(app,b.x,b.bottom+4)}}),h('h1',null,title),
  h('div',{class:'window-controls'},iconButton({label:'Minimize',icon:'minimize',key:'min',onClick:()=>run('minimize',app)}),iconButton({label:win?.mode==='max'?'Restore':'Maximize',icon:'maximize',key:'max',onClick:()=>run('toggle-max',app)}),iconButton({label:'Close',icon:'close',key:'close',onClick:()=>run('close-window',app)})));
 swap(f.content,out.side,out.body);
}
// Draws views, window positions, dock and tab bar. It animates only what changed since prev. `hand` is the speed of a drag that just ended.
function renderShell(prev,draw=true,hand){
 const l=layout(),phone=ctx.phone,size=stage(),top=wm.active(l),shown=new Set(l.view==='windows'?(phone?[top]:wm.visible(l).map(w=>w.app)):[]);
 document.body.dataset.view=l.view;
 for(const id of ['home','workspaces','more']){const el=$(id),on=id===l.view;if(on&&(el.hidden||el.inert||draw))drawView(id);
  if(on){if((el.hidden||el.inert)&&prev)motion.appear(el,'quick');el.hidden=el.inert=false}
  // Under a window that opens, what was there fades out. It does not vanish before the window covers it.
  else if(!el.hidden&&!el.inert&&prev&&!phone&&l.view==='windows'){el.inert=true;motion.fade(el,false).then(done=>{if(done&&el.inert){el.hidden=true;motion.rest(el)}})}
  else if(!el.inert||!prev){el.hidden=true;el.inert=false;motion.rest(el)}}
 l.windows.forEach((win,i)=>{
  const isNew=!frames.has(win.app);if(isNew)frames.set(win.app,createFrame(win.app));
  const f=frames.get(win.app),el=f.el,on=shown.has(win.app),was=!isNew&&!el.hidden&&!el.inert,rect=wm.rectOf(win,size),before=prev&&wm.find(prev,win.app),old=was&&before&&before.mode!==win.mode&&!phone?motion.seen(el):null;
  el.classList.toggle('is-active',win.app===top);
  if(on){
   el.style.zIndex=i+1;if(draw||!was)drawBody(win.app);else drawBody(win.app,rect.w);
   if(!document.body.classList.contains('is-dragging'))position(el,rect);el.hidden=false;el.inert=false;
   if(!was){if(!prev)motion.rest(el);else if(phone)motion.appear(el);else if(before&&!before.min&&prev.view!=='windows')motion.bringBack(el);else motion.launch(el,dockTile(win.app))}
   else if(old)settleFrom(win.app,old,hand);
   else if(prev&&!phone&&win.app===top&&wm.active(prev)!==top){const order=wm.visible(prev);motion.raise(el,motion.coverage(rect,order.slice(order.findIndex(w=>w.app===top)+1).filter(w=>shown.has(w.app)).map(w=>wm.rectOf(w,size))))}
  }else if(was)leave(win.app,!prev?null:win.min?'minimize':'aside');
  else if(isNew){el.hidden=true}
 });
 for(const[app,f]of frames)if(!wm.find(l,app)){if(f.el.hidden||!prev){f.el.remove();frames.delete(app)}else if(!f.el.inert)leave(app,'close')}
 for(const b of $('dock').querySelectorAll('[data-app]')){const app=b.dataset.app;if(app==='launcher')continue;const current=app==='home'?l.view==='home':app===top,open=app==='home'||Boolean(wm.find(l,app));
  b.toggleAttribute('data-open',open);current?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current');b.setAttribute('aria-label',itemLabel(app)+(app!=='home'&&open?', open':''))}
 const tab=l.view==='home'?'home':TABS.includes(top)?top:'more';for(const b of $('tab-bar').children)b.dataset.app===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');
 document.title=`${top?APPS[top].info.title+' · ':''}${ctx.space().title} — SILEXARA OS`;
}
// Without a reason, as when another workspace opens, the window is gone at once. On its way out it stays above the others.
function leave(app,why){
 const f=frames.get(app),el=f.el,gone=()=>{el.hidden=true;motion.rest(el);if(!wm.find(layout(),app)){el.remove();if(frames.get(app)===f)frames.delete(app)}};
 if(!why){el.inert=true;gone();return}
 el.inert=true;el.style.zIndex=99;
 (ctx.phone?motion.vanish(el):why==='aside'?motion.setAside(el):motion.retreat(el,dockTile(app),why==='close')).then(done=>{if(done&&el.inert)gone()});
}
function drawView(id){
 if(id==='home')motion.carry($('home'),()=>swap($('home'),home.view(ctx)));
 else if(id==='workspaces')motion.carry($('workspaces'),()=>swap($('workspaces'),workspaces.view(ctx)));
 else{const row=(name,label,detail,command)=>h('button',{type:'button',class:'result','data-key':'more:'+name+label,onClick:e=>run(command,e.currentTarget)},icon(name),h('span',{class:'strong'},label),h('span',{class:'muted'},detail));
  swap($('more'),h('header',{class:'title-bar'},h('h1',null,'More'),iconButton({label:'Search',icon:'search',key:'more-search',onClick:()=>run('launcher')})),h('div',{class:'rows'},h('div',{class:'row-list'},row('files','Files','Concept','open:files'),row('orla','Orla','Concept','open:orla'),row('workspaces','Workspaces',`${ctx.space().title} is open`,'workspaces'),row('settings','Settings','Theme, comfort, data','open:settings')),divider(),h('p',{class:'caption'},'Commands'),h('div',{class:'row-list'},row('plus','New task','Command','new-task'),row(ctx.effective.theme==='dark'?'sun':'moon','Switch theme','Command','toggle-theme'))));}
}
const itemLabel=app=>app==='home'?'Home':app==='launcher'?'Launcher':app==='more'?'More':APPS[app].info.title+(APPS[app].info.concept?', concept':'');
// The save status answers with its icon only. Its words do not change, so a screen reader is not told about every save.
function showSave(state){
 const el=$('save-status'),old=el.querySelector('.icon-box'),was=el.dataset.state;clearTimeout(checkTimer);if(state)el.dataset.state=state;else delete el.dataset.state;
 if(state==='done')checkTimer=setTimeout(showSave,CHECK);if(!old||!save.ok||loadError||(state==='pending'?was!=='done':state===was))return;
 const next=icon(state==='done'?'check':'database',16);old.replaceWith(next);motion.confirm(next);
}
function renderStatus(){clearTimeout(checkTimer);delete $('save-status').dataset.state;$('save-status').replaceChildren(loadError?badge({label:'Data not readable',icon:'error',tone:'error'}):save.ok?badge({label:'Saved locally',icon:'database'}):badge({label:'Not saved',icon:'error',tone:'error'}))}
function renderBar(){
 $('ws-name').textContent=ctx.space().title;const now=ctx.now(),time=$('clock');time.textContent=clock(now);time.dateTime=clock(now);
 const unread=session.notices.filter(n=>!n.read).length;$('bell').toggleAttribute('data-unread',unread>0);$('bell').setAttribute('aria-label',unread?`Notifications, ${unread} unread`:'Notifications');
}
function refresh(){if(ui.setup){document.body.dataset.setup=ui.setup.step;motion.carry($('setup'),()=>swap($('setup'),setup.view(ctx)));document.title='Welcome — SILEXARA OS';return}renderBar();renderShell(null)}
function showSetup(on){
 ui.setup=on?{step:0,name:'Personal',error:null}:null;if(!on)delete document.body.dataset.setup;$('setup').hidden=!on;$('home').hidden=on;if(!on)$('setup').replaceChildren();
}
// Leaves first use with the given data, and only now writes it.
function openFirst(next){state=next;save={ok:true};session={layouts:noLayouts(),notices:[]};$('toast').replaceChildren();showSetup(false);persist();saveSession();renderStatus();refresh();motion.appear($('home'),'slow');$('stage').focus({preventScroll:true})}

// ---- Notices ---------------------------------------------------------------------------------
function notify(n){
 sync(); const id=crypto.randomUUID(),item={...n,id,at:ctx.now().getTime(),read:false,...(n.undo?{undo:{...n.undo,homes:[n.undo.space]},action:{label:'Undo',command:'undo:'+id}}:{})};session.notices=addNotice(session.notices,item);saveSession();renderBar();ctx.say(`${n.title}. ${n.body}${n.undo&&!ctx.phone?' Press Control Z to undo.':''}`);showToast(item);
}
// One notice that fades on its own, and under it the newest one that offers Undo. That one stays until it is used or dismissed.
function showToast(item){
 const stays=Boolean(item.undo||ui.setup),card=noticeCard(item,{now:ctx.now(),onDismiss:()=>{dropNotice(item.id);focusCurrent()},onAction:()=>act(item)});
 card.dataset.notice=item.id;card.toggleAttribute('data-stays',stays);
 clearTimeout(toastTimer);for(const old of $('toast').querySelectorAll(stays?'.notification':'.notification:not([data-stays])'))old.remove();
 $('toast').prepend(card);motion.appear(card);if(item.tone==='success')motion.confirm(card.querySelector('.icon-box'));if(stays)return;
 const arm=()=>{toastTimer=setTimeout(()=>card.matches(':hover,:focus-within')?arm():hideToast(card),8000)};arm();
}
function hideToast(card){if(!card||card.inert)return;card.inert=true;motion.vanish(card).then(()=>card.remove())}
const passing=()=>$('toast').querySelector('.notification:not([data-stays]):not([inert])');
function dropNotice(id){sync();hideToast([...$('toast').children].find(x=>x.dataset.notice===id));session.notices=session.notices.filter(n=>n.id!==id);saveSession();renderBar();return session.notices}
// An Undo that fails keeps its notice, so nothing is lost.
function act(n){if(!n.undo)dropNotice(n.id);run(n.action.command)}
function toggleNotices(){
 if(popupOpenFor($('bell'))){closePopup();return}
 clearTimeout(toastTimer);passing()?.remove();
 notices({list:session.notices,anchor:$('bell'),now:ctx.now(),onDismiss:dropNotice,onClear:()=>{session.notices=[];$('toast').replaceChildren();saveSession();renderBar();return[]},onAction:act});
 session.notices=session.notices.map(n=>({...n,read:true}));saveSession();renderBar();
}

// ---- Dialogs ---------------------------------------------------------------------------------
// Like ctx.act, for a dialog: it returns the reason instead of a notice, so the dialog stays open with what was typed.
function refusal(change){sync();try{change()}catch(e){return e.message}persist();refresh();return null}
const pace=()=>layout().view==='windows'?'quick':'slow';
function newWorkspaceDialog(){
 if(blocked())return;
 ask({title:'New workspace',body:'It starts empty and stays on this device.',confirm:'Create workspace',duration:pace(),
  build:(error,old)=>field({label:'Name',key:'ws-name',name:'title',maxlength:120,required:true,value:old?.title,error:error?.message,helper:'Up to 120 characters.'}),
  onConfirm(form){const title=form.elements.title.value;if(!title.trim())return{key:'ws-name',message:'Enter a name to create the workspace.'};
   const stay=layout().view==='workspaces',no=refusal(()=>{newWorkspace(state,title);resetUi();session.layouts[ctx.space().id]={view:stay?'workspaces':'home',windows:[]};saveSession()});if(no)return{key:'ws-name',message:no};ctx.say(`${title.trim()} is the current workspace`)}});
}
// Tasks and workspaces share this dialog. Focus goes back to the control that opened it, or to the same one in the new drawing.
function renameDialog({title,body,label,value,confirm,empty,save}){
 const key=document.activeElement?.dataset.key;
 ask({title,body,confirm,duration:pace(),returnTo:()=>ctx.focus(key)||focusCurrent(),
  build:(error,old)=>field({label,key:'rename',name:'title',maxlength:120,required:true,value:old?.title??value,error:error?.message,helper:'Up to 120 characters.'}),
  onConfirm(form){const next=form.elements.title.value;if(!next.trim())return{key:'rename',message:empty};const no=refusal(()=>save(next));if(no)return{key:'rename',message:no};ctx.say(`Renamed to ${next.trim()}`)}});
}
const taskOf=id=>ctx.space().tasks.find(t=>t.id===id),spaceOf=id=>state.workspaces.find(w=>w.id===id);
function renameTaskDialog(id){const t=taskOf(id);if(t&&!blocked())renameDialog({title:'Rename task',body:'Only the title changes. Its step stays the same.',label:'Title',value:t.title,confirm:'Save title',empty:'Enter a title to save the task.',save:v=>renameTask(state,id,v)})}
function renameWorkspaceDialog(id){const w=spaceOf(id);if(w&&!blocked())renameDialog({title:'Rename workspace',body:'Its tasks, notes and missions stay where they are.',label:'Name',value:w.title,confirm:'Save name',empty:'Enter a name to save the workspace.',save:v=>renameWorkspace(state,id,v)})}
// After a row goes away, focus moves to the one that takes its place.
const control='[data-key^="task:"],[data-key^="ws:"],[data-key^="discard:"]';
function nextTo(key){const row=[...$('stage').querySelectorAll('[data-key]')].find(x=>x.dataset.key===key)?.closest('li'),near=row&&[row.nextElementSibling,row.previousElementSibling].map(x=>x?.querySelector(control)).find(Boolean);return near?.dataset.key}
function remove(key,change,notice){
 const next=nextTo(key);let undo;if(blocked()||!ctx.act(()=>{undo=change()}))return;
 notify({tone:'success',undo,...notice});if(!(next&&ctx.focus(next)))focusCurrent();
}
const short=title=>title.length>60?title.slice(0,60)+'…':title;
function removeTask(id){const t=taskOf(id);if(t)remove('task:'+id,()=>deleteTask(state,id),{title:'Task deleted',body:`"${short(t.title)}" left this list.`})}
function removeMission(id){const m=ctx.space().missions.find(x=>x.id===id);if(m)remove('discard:'+id,()=>discardMission(state,id),{title:'Mission discarded',body:`"${short(m.title)}" was ${['a draft','reviewed','queued'][m.status]}. Nothing had run.`})}
function undo(id){
 sync(); const n=session.notices.find(x=>x.undo&&(!id||x.id===id));if(!n)return;
 const homes=n.undo.homes?.filter(spaceOf)??[];if(homes.length>1){homeDialog(n,homes);return}
 putBack(n,homes[0]??n.undo.space);
}
// Old data can leave it open which workspace an item came from. Then the person says so.
function homeDialog(n,homes){
 if(blocked())return;const{kind,item}=n.undo,what=kind==='tasks'?'task':'mission';
 ask({title:`Restore "${short(item.title)}" to which workspace?`,body:'It was deleted in an earlier version, and its workspace was not recorded clearly.',confirm:`Restore ${what}`,cancel:'Keep notice',duration:pace(),
  build:(error,old)=>select({label:'Workspace',key:'undo-home',name:'home',options:homes.map(id=>({value:id,label:spaceOf(id).title})),value:old?.home??homes[0]}),
  onConfirm(form){const home=form.elements.home.value;queueMicrotask(()=>putBack(n,home))}});
}
function putBack(n,home){
 let space;if(!ctx.act(()=>{space=restore(state,{...n.undo,space:home})}))return;
 dropNotice(n.id);const{kind,item}=n.undo,what=kind==='tasks'?'Task':'Mission';
 if(space.id===ctx.space().id&&ctx.focus((kind==='tasks'?'task:':'discard:')+item.id))ctx.say(`${what} restored`);
 else{notify({tone:'success',title:`${what} restored`,body:`"${short(item.title)}" is back in ${space.title}.`});focusCurrent()}
}
function itemMenu(title,anchor,items){
 if(!anchor||blocked())return;if(popupOpenFor(anchor)){closePopup();return}
 if(ctx.phone){anchor.focus({preventScroll:true});sheet({title,items});return}
 const b=anchor.getBoundingClientRect();menu({label:`Actions for ${title}`,anchor,x:b.right-256,y:b.bottom+4,items});
}
function taskMenu(id,anchor){const t=taskOf(id);if(t)itemMenu(t.title,anchor,[{label:'Rename',icon:'edit',hint:'F2',run:()=>run('rename-task:'+id)},'-',{label:'Delete',icon:'trash',hint:'Del',danger:true,run:()=>run('delete-task:'+id)}])}
function workspaceMenu(id,anchor){
 const w=spaceOf(id);if(w)itemMenu(w.title,anchor,[{label:ctx.phone?`Open ${w.title}`:'Open',icon:'open',hint:'Enter',run:()=>run('workspace:'+state.workspaces.indexOf(w))},{label:'Rename',icon:'edit',hint:'F2',run:()=>run('rename-workspace:'+id)},'-',{label:'Delete',icon:'trash',hint:'Del',danger:true,reason:state.workspaces.length<2?'Only workspace':null,run:()=>run('delete-workspace:'+id)}]);
}
function deleteWorkspaceDialog(id){
 const w=spaceOf(id);if(!w||blocked())return;
 if(state.workspaces.length<2){notify({tone:'info',title:'This is the only workspace',body:'Create another one before you delete it.'});return}
 const parts=[w.tasks.length&&plural(w.tasks.length,'task'),w.missions.length&&plural(w.missions.length,'mission'),noteList(w).length&&'all notes'].filter(Boolean),last=parts.pop(),list=parts.length?`${parts.join(', ')} and ${last}`:last,next=nextTo('ws:'+id),from=document.activeElement?.dataset.key,done=h('p',{class:'caption',role:'status'});
 let gone=false;
 ask({title:`Delete "${short(w.title)}"?`,body:last?`Its ${list} ${parts.length||/s$/.test(last)?'are':'is'} removed from this device. This cannot be undone.`:'It is empty. This cannot be undone.',confirm:'Delete workspace',cancel:ctx.phone?'Keep':'Keep workspace',danger:true,icon:'trash',duration:pace(),
  returnTo:()=>ctx.focus(gone?next:from)||focusCurrent(),
  build:()=>h('div',{class:'dialog-export'},button({label:'Export backup first',icon:'download',onClick:()=>{exportBackup();done.textContent='silexara-backup.json was sent to your downloads.'}}),done),
  onConfirm(){const current=w===ctx.space(),view=layout().view;
   if(!ctx.act(()=>{deleteWorkspace(state,id,core);delete session.layouts[id];if(current){resetUi();session.layouts[ctx.space().id]=wm.show(layout(),view)}session.notices=session.notices.map(n=>n.undo?.homes?{...n,undo:{...n.undo,homes:n.undo.homes.filter(x=>x!==id)}}:n).filter(n=>!n.undo||(n.undo.homes?n.undo.homes.length:n.undo.space!==id))}))return;
   gone=true;saveSession();for(const x of $('toast').querySelectorAll('[data-stays]'))if(!session.notices.some(n=>n.id===x.dataset.notice))x.remove();
   notify({tone:'success',title:'Workspace deleted',body:`${short(w.title)} was removed from this device. ${ctx.space().title} is ${current?'now':'still'} open.`})}});
}
function registerDialog(){
 if(blocked())return;
 ask({title:'Register agent',body:'This saves a local record. It does not sign in, install or connect anything.',confirm:'Register agent',duration:pace(),
  build:(error,old)=>[field({label:'Name',key:'agent-name',name:'title',maxlength:120,required:true,placeholder:'Local model',value:old?.title,error:error?.key==='agent-name'?error.message:null}),select({label:'Type',key:'agent-kind',name:'kind',options:agents.KINDS,value:old?.kind??'Local model'}),
   h('fieldset',{class:'field fieldset'},h('legend',null,'May ask to read'),SCOPES.map(s=>checkbox({label:s.label,key:'grant-'+s.bit,name:'grant'+s.bit,checked:!old||Boolean(old['grant'+s.bit])})),error?.key==='grant-1'&&h('div',{class:'helper is-error'},icon('error',16),error.message))],
  onConfirm(form){const f=form.elements,grant=SCOPES.reduce((sum,s)=>sum|(f['grant'+s.bit].checked?s.bit:0),0);if(!f.title.value.trim())return{key:'agent-name',message:'Enter a name to register the agent.'};if(!grant)return{key:'grant-1',message:'Choose at least one source.'};
   const no=refusal(()=>registerAgent(state,f.title.value,f.kind.value,grant));if(no)return{key:'agent-name',message:no};ctx.say('Agent registered. It is not connected.')}});
}
function draftDialog(){
 if(blocked())return;if(!state.agents.length){registerDialog();return}
 ask({title:'Draft a mission',body:'You review its access before it can be queued. Nothing runs in this preview.',confirm:'Create draft',duration:pace(),
  build:(error,old)=>[field({label:'Request',key:'mission-title',name:'title',maxlength:2000,required:true,multiline:true,placeholder:'Describe the work',value:old?.title,error:error?.message}),select({label:'Agent',key:'mission-agent',name:'agent',options:state.agents.map(a=>({value:a.id,label:a.name})),value:old?.agent??state.agents[0].id})],
  onConfirm(form){const title=form.elements.title.value,agent=state.agents.find(a=>a.id===form.elements.agent.value);if(!title.trim())return{key:'mission-title',message:'Describe the work to create the draft.'};
   const first=agent.scope&1||agent.scope&2;if(!first)return{key:'mission-title',message:`${agent.name} was not granted any source. Register it again with access.`};
   const no=refusal(()=>createMission(state,title,agent.name,agent.scope,first,core));if(no)return{key:'mission-title',message:no};setLayout(wm.open(layout(),'agents'));notify({tone:'info',title:'Mission ready for review',body:`${title.trim().slice(0,120)}. Draft only, nothing has run.`,action:{label:'Open',command:'open:agents'}})}});
}
function reviewDialog(id){
 const m=ctx.space().missions.find(x=>x.id===id);if(!m||m.status!==0||blocked())return;let scope=m.scope&3;
 const rows=h('div',{class:'scopes'});
 const draw=()=>swap(rows,...SCOPES.map(s=>{const allowed=(m.granted&s.bit)>0,on=(scope&s.bit)>0,label=s.bit===1?`Notes in ${ctx.space().title}`:s.label;return h('div',{class:'scope-row'+(on?' is-on':'')+(allowed?'':' is-off')},icon(s.icon),h('div',null,h('p',{class:'strong'},label),h('p',{class:'caption'},!allowed?'Not granted to this agent':on?'Allowed':'Not allowed')),toggle({label,key:'scope-'+s.bit,on,disabled:!allowed,onChange:v=>{scope=v?scope|s.bit:scope&~s.bit;draw()}}))}),
  h('div',{class:'scope-row is-off'},icon('files'),h('div',null,h('p',{class:'strong'},'Files'),h('p',{class:'caption'},'Unavailable')),toggle({label:'Files',key:'scope-files',on:false,disabled:true})));
 draw();
 ask({title:`Review "${short(m.title)}"`,body:`Check what ${m.provider} could read. Approving the review does not run the mission.`,confirm:'Approve review',cancel:'Keep as draft',duration:pace(),
  build:error=>[rows,error&&h('div',{class:'helper is-error',role:'alert'},icon('error',16),error.message)].filter(Boolean),
  onConfirm(){if(!scope)return{key:'scope-1',message:'Allow at least one source, or keep it as a draft.'};if(ctx.act(()=>{setMissionScope(state,id,scope,core);reviewMission(state,id,0,core)})){ctx.say('Reviewed. Nothing has run.');ctx.focus('mission:'+id)}}});
}
function deleteNoteDialog(id){
 const note=ctx.space().notes.find(n=>n.id===id);if(!note||blocked())return;
 ask({title:`Delete "${noteTitle(note.body)}"?`,body:'The note is removed from this device. Export it first if you may need it.',confirm:'Delete note',cancel:'Keep note',danger:true,icon:'trash',
  onConfirm(){let next;if(ctx.act(()=>{next=deleteNote(state,id);ui.editing=null;ui.note=ctx.phone?null:next})){ctx.say('Note deleted');setTimeout(()=>{if(!(next&&ctx.focus('note:'+next)))ctx.focus('new-note')||focusCurrent()})}}});
}
async function importFile(file){
 const first=Boolean(ui.setup),fail=body=>notify({tone:'error',title:first?'Backup not restored':'Backup not imported',body:`${body} ${first?'Nothing was changed.':'Your current data was not changed.'}`,action:{label:'Choose file',command:'import-backup'}});
 if(!file)return;if(file.size>LIMITS.file)return fail('The file is over 16 MB, more than any SILEXARA backup.');
 let incoming;try{incoming=validate(JSON.parse(await readText(file)))}catch(e){return fail(/newer version/.test(e.message)?e.message:first?'This file is not a SILEXARA backup.':e instanceof SyntaxError?'The file is not valid JSON.':e instanceof DOMException?'The file could not be read.':e.message)}
 const full=()=>fail('There is no room for this backup in this browser.');
 // On first use there is nothing to replace, so there is nothing to confirm.
 if(ui.setup){if(!store(KEYS.state,incoming))return full();openFirst(incoming);notify({tone:'success',title:'Backup restored',body:`${plural(incoming.workspaces.length,'workspace')} from ${short(file.name)}.`});return}
 ask({title:'Replace this workspace data?',body:`The backup has ${incoming.workspaces.length===1?'1 workspace':incoming.workspaces.length+' workspaces'} and replaces every workspace on this device. Export the current data first if you need it.`,confirm:'Replace data',cancel:'Keep current data',danger:true,icon:'upload',duration:pace(),
  onConfirm(){if(!replaceData(incoming,full))return;$('toast').replaceChildren();notify({tone:'success',title:'Backup imported',body:'Every workspace on this device was replaced.'})}});
}
// Reads in parts, so that a large file shows how far it is. A file that is read at once shows nothing.
async function readText(file){
 const reader=file.stream().getReader(),parts=[];let size=0,card=null;
 const percent=()=>Math.round(size/file.size*100),bar=h('div',{class:'progress',role:'progressbar','aria-label':'Reading the backup','aria-valuemin':0,'aria-valuemax':100},h('span',{class:'progress-fill'})),draw=()=>{bar.setAttribute('aria-valuenow',percent());bar.firstChild.style.transform=`scaleX(${size/file.size})`};
 const timer=setTimeout(()=>{draw();card=h('div',{class:'progress-card'},h('p',{class:'strong'},'Reading the backup'),bar);$('toast').prepend(card);motion.appear(card)},WAIT);
 try{for(;;){const{done,value}=await reader.read();if(done)return await new Blob(parts).text();parts.push(value);size+=value.length;if(card)draw()}}
 finally{clearTimeout(timer);card?.remove()}
}
// Puts other data in place of what is saved, or changes nothing. Unreadable data is copied first, next to any earlier copy.
function replaceData(next,full){
 let copy=null;
 if(loadError){
  const kept=keepCopy(KEYS.recovery,loadError.raw);copy=kept?.added;
  if(!kept&&!loadError.copied){notify({tone:'error',title:'No room for a copy',body:'Save the unreadable data to a file, then try again.',action:{label:'Save file',command:'export-recovery'}});return false}
 }
 if(!store(KEYS.state,next)){if(copy)localStorage.removeItem(copy);full();return false}
 clearTimeout(saveTimer);saveTimer=0;waiting.clear();loadError=null;moved=false;save={ok:true};state=next;resetUi();
 const ids=new Set(state.workspaces.map(w=>w.id));for(const id of Object.keys(session.layouts))if(!ids.has(id))delete session.layouts[id];
 session.notices=session.notices.filter(n=>!n.undo);saveSession();refresh();renderStatus();return true;
}
const resetUi=()=>Object.assign(ui,{filter:'all',draftTask:'',taskError:null,note:null,editing:null});

function exportBackup(){if(blocked())return false;if(saveTimer)flush();download(backup(validate(state)),'silexara-backup.json','application/json');return true}

// ---- Commands --------------------------------------------------------------------------------
function launcherItems(){
 const app=id=>({label:APPS[id].info.title,detail:APPS[id].info.detail,icon:APPS[id].info.icon,run:()=>run('open:'+id)}),cmd=(label,name,command,more={})=>({label,detail:'Command',icon:name,run:()=>run(command),...more});
 return[{label:'Home',detail:'Today in this workspace',icon:'home',featured:true,run:()=>run('home')},{...app('tasks'),featured:true},{...app('notes'),featured:true},{...app('agents'),featured:true,keywords:'missions'},app('files'),{...app('orla'),keywords:'browser web'},{...app('settings'),keywords:'system preferences'},
  cmd('New task','plus','new-task'),cmd('New note','edit','new-note'),cmd('New workspace','plus','new-workspace',{featured:true}),cmd('Draft a mission','agents','draft-mission'),
  {label:'Notifications',detail:'Show recent',icon:'bell',run:toggleNotices},{label:'All workspaces',detail:'Switch or create',icon:'workspaces',run:()=>run('workspaces')},
  cmd('Switch theme',ctx.effective.theme==='dark'?'sun':'moon','toggle-theme',{run:row=>run('toggle-theme',row),featured:true,keywords:'dark light appearance'}),
  ...state.workspaces.map((w,i)=>({label:w.title,detail:i===state.selected?'Current workspace':'Workspace',icon:'display',run:()=>run('workspace:'+i)})),
  {label:'Keyboard',detail:'All shortcuts',icon:'keyboard',run:()=>run('settings:keyboard')},{label:'Export backup',detail:'One JSON file',icon:'download',run:()=>run('export-backup')},{label:'Import backup',detail:'Data and privacy',icon:'shield',run:()=>run('settings:data')}];
}
const COMMANDS={
 launcher(){closePopup(false);launcher({items:launcherItems(),duration:pace()})},
 home(){setLayout(wm.show(layout(),'home'))},workspaces(){setLayout(wm.show(layout(),'workspaces'))},more(){setLayout(wm.show(layout(),'more'))},
 open(app){const was=wm.active(layout());if(app==='settings'&&ctx.phone&&was!=='settings')ui.section=null;if(app==='notes'&&ctx.phone&&was!=='notes')ui.note=null;setLayout(wm.open(layout(),app))},
 settings(section){ui.section=section;const l=wm.open(layout(),'settings');setLayout(l);refresh();frames.get('settings').el.focus({preventScroll:true})},
 workspace(index){const i=Number(index);if(i===state.selected){if(layout().view==='workspaces')run('home');return}if(i>=state.workspaces.length||blocked())return;
  const from=document.activeElement;resetUi();
  motion.travel($('stage'),i>state.selected?1:-1,()=>{changeWorkspace(state,i,core);const l=layout();if(['workspaces','more'].includes(l.view))session.layouts[ctx.space().id]=wm.show(l,wm.visible(l).length?'windows':'home');persist();saveSession();refresh()});ctx.say(`${ctx.space().title} is the current workspace`);if(!from?.isConnected||from.closest('#stage'))focusCurrent()},
 'new-workspace':newWorkspaceDialog,'register-agent':registerDialog,'draft-mission':draftDialog,'review-mission':reviewDialog,'delete-note':deleteNoteDialog,
 'task-menu':taskMenu,'rename-task':renameTaskDialog,'delete-task':removeTask,'discard-mission':removeMission,'workspace-menu':workspaceMenu,'rename-workspace':renameWorkspaceDialog,'delete-workspace':deleteWorkspaceDialog,undo,
 'finish-setup'(){if(ui.setup)openFirst(fresh(ui.setup.name))},
 'queue-mission'(id){if(ctx.act(()=>reviewMission(state,id,1,core))){notify({tone:'info',title:'Queued on this device',body:'It stays here until an agent is connected. Nothing has run.'});focusCurrent()}},
 'new-task'(){if(blocked())return;setLayout(wm.open(layout(),'tasks'));ctx.focus('task-title')},
 'new-note'(){if(!ctx.act(()=>{const n=createNote(state,ctx.now().getTime());ui.note=n.id;ui.editing=n.id}))return;setLayout(wm.open(layout(),'notes'));ctx.focus('note-editor')},
 'edit-note'(id){ctx.set({note:id,editing:id});ctx.focus('note-editor')},
 'preview-note'(){ctx.set({editing:null});ctx.focus('tool:edit')},
 'export-note'(id){const n=noteList(ctx.space()).find(x=>x.id===id);if(!n)return;const name=noteTitle(n.body).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'note';download(n.body,name+'.md','text/markdown;charset=utf-8');notify({tone:'success',title:'Note exported',body:`${name}.md was sent to your downloads.`})},
 'export-backup'(){if(exportBackup())notify({tone:'success',title:'Backup exported',body:'silexara-backup.json was sent to your downloads.'})},
 'import-backup'(){$('import-file').click()},
 'export-recovery'(){if(!loadError)return;download(loadError.raw,'silexara-unreadable-data.txt','text/plain;charset=utf-8');loadError.copied=true},
 'export-original'(){if(!moved)return;download(original.text,'silexara-original-data.json','application/json');original.kept=true;persist()},
 'export-copies'(){download(JSON.stringify(copies(),null,2),'silexara-earlier-copies.json','application/json');notify({tone:'success',title:'Copies exported',body:'silexara-earlier-copies.json was sent to your downloads.'})},
 'start-empty'(){ask({title:'Start empty?',body:'You begin with a new workspace. A copy of the unreadable data stays on this device.',confirm:'Start empty',danger:true,onConfirm(){if(replaceData(fresh(),()=>notify({tone:'error',title:'Could not start empty',body:'This browser did not save the new workspace. The unreadable data is still here.'})))$('toast').replaceChildren()}})},
 'toggle-theme'(from){ctx.prefer({theme:ctx.effective.theme==='dark'?'light':'dark'},from);ctx.say(`${ctx.effective.theme==='dark'?'Dark':'Light'} theme`)},
 notifications:toggleNotices,
 'next-window'(){setLayout(wm.cycle(layout(),1))},'previous-window'(){setLayout(wm.cycle(layout(),-1))},
 'tile-left':app=>onWindow(app,(l,a)=>wm.tile(l,a,'left')),'tile-right':app=>onWindow(app,(l,a)=>wm.tile(l,a,'right')),'tile-pair':app=>onWindow(app,(l,a)=>wm.tilePair(wm.focus(l,a))),
 'toggle-max':app=>onWindow(app,wm.toggleMax),minimize:app=>onWindow(app,wm.minimize),'close-window':app=>onWindow(app,wm.close),
};
function onWindow(app,change){const target=app&&wm.find(layout(),app)?app:wm.active(layout());if(!target||ctx.phone)return;setLayout(change(layout(),target))}
function run(command,arg){const[name,...rest]=command.split(':');if(Object.hasOwn(COMMANDS,name))COMMANDS[name](...(rest.length?[rest.join(':'),arg]:[arg]))}

// ---- Start -----------------------------------------------------------------------------------
async function loadCore(){
 const source=window.PERSONAL_OS_WASM?Uint8Array.from(atob(window.PERSONAL_OS_WASM),c=>c.charCodeAt(0)):await(await fetch('./core.wasm')).arrayBuffer();
 const c=(await WebAssembly.instantiate(source,{})).instance.exports;c.__wasm_call_ctors?.();
 if(c.task_next(0,1)!==1||!c.can_route(3,1)||c.can_route(1,2)||c.mission_next(0,1)!==255||c.valid_workspace(1,1))throw new Error('Core integrity check failed.');
 return c;
}
function loadState(){
 const raw=read(KEYS.state)??read(KEYS.legacyState),saved=read(KEYS.session);session=readSession(saved);known[KEYS.state]=read(KEYS.state);known[KEYS.session]=saved;if(!raw){showSetup(true);return}
 try{({state,session,moved}=readSaved(raw,saved));original={text:JSON.stringify({state:raw,session:saved}),kept:false}}catch(e){loadError={raw,message:e.message}}
}
function buildChrome(){
 $('brand').innerHTML=symbol;$('ws-chevron').append(icon('chevron-down',16));$('command-icon').append(icon('search',16));$('phone-search').append(icon('search'));$('bell').append(icon('bell'));
 const item=(app,cls,size)=>h('button',{type:'button',class:cls,'data-app':app,'aria-label':cls==='tab-item'?null:itemLabel(app),'data-tip':cls==='tab-item'?null:itemLabel(app),'aria-haspopup':app==='launcher'?'dialog':null,onClick:()=>run(app==='launcher'||app==='home'||app==='more'?app:'open:'+app)},cls==='tab-item'?[icon(app==='more'?'launcher':app,size),h('span',null,itemLabel(app))]:[h('span',{class:'dock-tile'},icon(app,size)),h('span',{class:'dock-dot'})]);
 $('dock').append(...DOCK.map(x=>x==='|'?h('span',{class:'dock-divider','aria-hidden':'true'}):item(x,'dock-item',24)));arrowKeys($('dock'),'.dock-item',{horizontal:true,roving:true});
 $('tab-bar').append(...TABS.map(x=>item(x,'tab-item',24)));
 $('brand').addEventListener('click',()=>run('home'));$('command').addEventListener('click',()=>run('launcher'));$('phone-search').addEventListener('click',()=>run('launcher'));$('bell').addEventListener('click',toggleNotices);
 $('ws-switch').addEventListener('click',e=>{if(popupOpenFor(e.currentTarget)){closePopup();return}const b=e.currentTarget.getBoundingClientRect();
  menu({label:'Workspaces',anchor:e.currentTarget,x:Math.max(16,b.x-4),y:b.bottom+(ctx.phone?4:12),items:[...state.workspaces.slice(0,9).map((w,i)=>({label:w.title,icon:i===state.selected?'check':'display',checked:i===state.selected,hint:i===state.selected?'Current':`Ctrl ${i+1}`,run:()=>run('workspace:'+i)})),'-',{label:'All workspaces',icon:'grid',hint:'Ctrl Up',run:()=>run('workspaces')},{label:'New workspace',icon:'plus',hint:'Alt Shift N',run:()=>run('new-workspace')}]})});
 $('import-file').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';await importFile(file)});
}
function tooltips(){
 const tip=$('tip');let timer=0;const hide=()=>{clearTimeout(timer);tip.hidden=true};
 const show=el=>{tip.textContent=el.dataset.tip;tip.hidden=false;const a=el.getBoundingClientRect(),b=tip.getBoundingClientRect(),above=a.top>innerHeight/2;tip.style.left=Math.max(8,Math.min(a.x+a.width/2-b.width/2,innerWidth-b.width-8))+'px';tip.style.top=(above?a.top-b.height-8:a.bottom+8)+'px'};
 document.addEventListener('pointerover',e=>{hide();const el=e.target.closest?.('[data-tip]');if(el&&e.pointerType==='mouse')timer=setTimeout(()=>el.isConnected&&show(el),500)});
 document.addEventListener('focusin',e=>{hide();if(e.target.matches?.('[data-tip]:focus-visible'))show(e.target)});document.addEventListener('focusout',hide);document.addEventListener('pointerdown',hide,true);document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()},true);
}
function keyboard(e){
 if(ui.setup||e.defaultPrevented||e.isComposing||document.querySelector('dialog:modal'))return;
 if(e.key==='Escape'){const inside=e.target.closest?.('#toast [data-stays]'),note=inside??passing();if(closePopup())e.preventDefault();else if(note){e.preventDefault();if(inside){dropNotice(inside.dataset.notice);focusCurrent()}else hideToast(note)}return}
 if(e.key==='F10'&&e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey){openItemMenu(e);return}
 const t=e.target,multiline=t.matches?.('textarea'),editable=multiline||t.matches?.('input:not([type=checkbox]),select'),command=commandFor(e,{editable,multiline,singleKeys:prefs.singleKeys&&!t.closest?.('.menu')});
 if(!command)return;e.preventDefault();closePopup(false);run(command);
}
// Not every browser turns Shift F10 into a context menu, and macOS never does. Where it does, its own event is skipped once.
function openItemMenu(e){
 if(e.target.closest('input,textarea,.menu'))return;
 if(!e.target.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))){e.preventDefault();keyMenu=true}
}
// Another tab of this browser can save at any time. Its version is taken before this tab changes anything, so that neither writes over the other.
// This tab stays in the workspace that is open here. Changes that could not be saved here are kept instead.
function sync(){
 if(loadError||moved||!save.ok)return false;
 const text=read(KEYS.state),notes=read(KEYS.session),newState=text&&text!==known[KEYS.state],newSession=notes&&notes!==known[KEYS.session];
 if(newState)try{
  const here=ctx.space().id,next=validate(JSON.parse(text)),at=next.workspaces.findIndex(w=>w.id===here);state=next;known[KEYS.state]=text;
  if(at>=0){state.selected=at;for(const change of waiting.values())try{change()}catch{}}else if(!ui.setup)resetUi();if(ui.setup)showSetup(false)}catch{return false}
 // Notices carry Undo, so both tabs hold the same ones. The windows of the open workspace stay as they are here.
 if(newSession&&!ui.setup){
  const here=ctx.space().id,mine=session.layouts[here];session=readSession(notes);known[KEYS.session]=notes;if(mine)session.layouts[here]=mine;
  for(const x of $('toast').querySelectorAll('[data-stays]'))if(!session.notices.some(n=>n.id===x.dataset.notice))hideToast(x);
  const newest=session.notices.find(n=>n.undo);if(newest&&!$('toast').querySelector(`[data-notice="${CSS.escape(newest.id)}"]`))showToast(newest)}
 return Boolean(newState||newSession);
}
// The core is checked before anything opens. If that takes long enough to notice, the shape of what opens is there already.
function showLoading(){
 const first=peek(read(KEYS.state)??read(KEYS.legacyState),read(KEYS.session));if(!first)return;
 const app=wm.active(first),box=h('div',{id:'loading',role:'status'},h('p',{class:'sr-only'},'Opening your workspace'));
 if(app){const el=h('div',{class:'window is-active'},h('div',{class:'title-bar'}),appSkeleton(app));position(el,wm.rectOf(wm.find(first,app),stage()));box.append(el)}else box.append(viewSkeleton(first.view));
 $('stage').append(box);
}
async function boot(){
 applyPrefs();buildChrome();
 const slow=setTimeout(showLoading,WAIT);try{core=await loadCore()}finally{clearTimeout(slow);$('loading')?.remove()}loadState();
 const ids=new Set(state.workspaces.map(w=>w.id));if(!loadError)for(const id of Object.keys(session.layouts))if(!ids.has(id))delete session.layouts[id];
 if(!loadError&&!ui.setup)persist();renderStatus();refresh();tooltips();
 const waiting=session.notices.find(n=>n.undo);if(waiting&&!ui.setup)showToast(waiting);
 document.addEventListener('keydown',keyboard);
 for(const type of['keydown','pointerdown'])addEventListener(type,()=>{keyMenu=false},true);
 addEventListener('contextmenu',e=>{if(keyMenu&&e.isTrusted){keyMenu=false;e.preventDefault();e.stopPropagation()}},true);
 const tick=()=>{renderBar();setTimeout(tick,60_000-Date.now()%60_000)};setTimeout(tick,60_000-Date.now()%60_000);
 new ResizeObserver(()=>{for(const w of layout().windows){const f=frames.get(w.app);if(f&&!f.el.hidden){const r=wm.rectOf(w,stage());position(f.el,r);if(!ctx.phone)drawBody(w.app,r.w)}}}).observe($('stage'));
 media.phone.addEventListener('change',()=>{if(!ctx.phone&&layout().view==='more')session.layouts[ctx.space().id]=wm.show(layout(),'home');closePopup(false);refresh()});
 for(const k of ['dark','opaque','reduced'])media[k].addEventListener('change',()=>{applyPrefs();refresh()});
 addEventListener('pagehide',()=>{if(saveTimer)flush()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&saveTimer)flush()});
 addEventListener('storage',e=>{if([KEYS.state,KEYS.session].includes(e.key)&&sync())refresh();if(e.key===KEYS.prefs){prefs=readPrefs(e.newValue,null);applyPrefs();refresh()}});
 root.dataset.ready='true';
}
// Without a verified core there are no policies, so nothing opens.
boot().catch(e=>{$('fatal').textContent=`SILEXARA could not start. Your data is still in this browser, and nothing was changed. ${e.message}`;$('fatal').hidden=false;$('home').hidden=true;document.querySelectorAll('button,input,textarea,select').forEach(x=>{x.disabled=true});console.error(e)});
