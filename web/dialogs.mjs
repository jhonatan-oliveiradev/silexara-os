import {h,icon,arrowKeys} from './dom.mjs';
import {button,divider,keycap} from './components.mjs';
import {appear,fade,refuse,unfold,vanish} from './motion.mjs';
import {clock} from './format.mjs';
// Native <dialog> gives the focus trap, the inert background and Escape.
function present(dialog,{duration='quick',returnTo}={}){
 const opener=returnTo??document.activeElement;let closing=false;
 document.body.append(dialog);
 const close=()=>{if(closing)return;closing=true;dialog.dataset.closing='';
  // The dialog stays painted while it fades, but it no longer blocks the page or takes input.
  dialog.close();dialog.inert=true;dialog.show();fade(dialog,false).then(()=>dialog.remove());
  if(typeof returnTo==='function')returnTo();else if(opener?.isConnected)opener.focus({preventScroll:true})};
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
 dialog.addEventListener('pointerdown',e=>{if(e.target===dialog)dialog.dataset.press='1'});
 dialog.addEventListener('click',e=>{if(e.target===dialog&&dialog.dataset.press)close();delete dialog.dataset.press});
 dialog.showModal();fade(dialog,true);appear(dialog.firstElementChild,duration);
 return close;
}
let count=0;
// build(error) returns the fields. onConfirm(form) may return an error { key, message }, which keeps the dialog open.
export function ask({title,body,build,confirm,cancel='Cancel',danger,icon:name,onConfirm,duration,returnTo}){
 const id='dialog-'+ ++count,fields=h('div',{class:'dialog-fields'});
 const form=h('form',{class:'dialog-panel',novalidate:true},h('div',{class:'dialog-head'},h('h2',{id:id+'-t'},title),h('p',{id:id+'-b'},body)),build&&fields,h('div',{class:'dialog-actions'},button({label:cancel,onClick:()=>close()}),button({label:confirm,kind:danger?'danger':'primary',icon:name,type:'submit'})));
 const draw=error=>{const old=fields.childElementCount?Object.fromEntries(new FormData(form)):null;fields.replaceChildren(...[build(error,old)].flat())};
 if(build)draw();
 const dialog=h('dialog',{class:'dialog','aria-labelledby':id+'-t','aria-describedby':id+'-b',role:danger?'alertdialog':null},form);
 form.addEventListener('submit',e=>{e.preventDefault();const error=onConfirm(form);if(error){draw(error);const at=form.querySelector(`[data-key="${error.key}"]`);at?.focus();refuse(at);return}close()});
 const close=present(dialog,{duration,returnTo});
 const control=form.querySelector('.control'),start=control??form.querySelector('.dialog-actions .btn');start.focus();if(control?.value)control.select?.();
 return close;
}

export function launcher({items,duration}){
 let shown=[],at=0;
 const input=h('input',{class:'query',type:'text',role:'combobox','aria-expanded':'true','aria-controls':'launcher-list','aria-autocomplete':'list','aria-label':'Search or run a command',placeholder:'Search or run a command',autocomplete:'off',spellcheck:'false',maxlength:120});
 const list=h('div',{class:'results',id:'launcher-list',role:'listbox','aria-label':'Results'}),none=h('div',{class:'no-results',hidden:true}),live=h('p',{class:'sr-only','aria-live':'polite'});
 const panel=h('div',{class:'launcher'},h('div',{class:'query-row'},icon('search',24),input,h('button',{type:'button',class:'key-button','aria-label':'Esc, close launcher',onClick:()=>close()},keycap('Esc'))),list,none,h('div',{class:'hints','aria-hidden':'true'},[['Up / Down','Move'],['Enter','Open'],['Esc','Close']].map(([k,v])=>h('span',null,keycap(k),v))),live);
 const run=i=>{const item=shown[i],row=list.children[i];if(!item)return;close();item.run(row)};
 const mark=()=>{[...list.children].forEach((x,i)=>x.setAttribute('aria-selected',String(i===at)));const row=list.children[at];if(row){input.setAttribute('aria-activedescendant',row.id);row.scrollIntoView({block:'nearest'})}else input.removeAttribute('aria-activedescendant')};
 const draw=()=>{const q=input.value;shown=search(items,q);at=0;
  list.replaceChildren(...shown.map((x,i)=>h('div',{class:'result',role:'option',id:'launcher-'+i,onPointermove:()=>{if(at!==i){at=i;mark()}},onClick:()=>run(i)},icon(x.icon),h('span',{class:'strong'},x.label),h('span',{class:'muted'},x.detail),keycap('Enter'))));
  list.hidden=!shown.length;none.hidden=shown.length>0;
  if(!shown.length)none.replaceChildren(h('div',{class:'state-tile'},icon('search',24)),h('div',{class:'state-text'},h('h3',null,`No match for "${q.trim()}"`),h('p',null,'Try an app, a workspace or a command.')),button({label:'Clear search',kind:'ghost',onClick:()=>{input.value='';draw();input.focus()}}));
  if(q.trim())live.textContent=shown.length?`${shown.length} ${shown.length===1?'result':'results'}`:'No results';mark()};
 input.addEventListener('input',draw);
 input.addEventListener('keydown',e=>{if(e.isComposing)return;const n=shown.length;
  if(e.key==='ArrowDown'&&n){at=(at+1)%n;mark();e.preventDefault()}else if(e.key==='ArrowUp'&&n){at=(at-1+n)%n;mark();e.preventDefault()}else if(e.key==='Enter'){e.preventDefault();run(at)}});
 const dialog=h('dialog',{class:'dialog dialog-launcher','aria-label':'Launcher'},panel);
 draw();const close=present(dialog,{duration});input.focus();
 return close;
}
// Word starts first, then any match. With no text, only the featured rows.
export function search(items,query){
 const q=query.trim().toLowerCase();if(!q)return items.filter(x=>x.featured);
 const text=x=>`${x.label} ${x.keywords??''}`.toLowerCase(),starts=items.filter(x=>text(x).split(/\s+/).some(w=>w.startsWith(q))||text(x).startsWith(q));
 return[...starts,...items.filter(x=>!starts.includes(x)&&text(x).includes(q))].slice(0,8);
}

let openPopup=null;
export const closePopup=(focus=true)=>{const p=openPopup;if(!p)return false;openPopup=null;p.node.inert=true;vanish(p.node,'quick').then(()=>p.node.remove());p.anchor?.setAttribute('aria-expanded','false');removeEventListener('pointerdown',p.outside,true);if(focus&&p.anchor?.isConnected)p.anchor.focus({preventScroll:true});return true};
function popup(node,anchor){
 closePopup(false);document.body.append(node);anchor?.setAttribute('aria-expanded','true');
 const outside=e=>{if(!node.contains(e.target)&&!anchor?.contains(e.target))closePopup(false)};
 openPopup={node,anchor,outside};addEventListener('pointerdown',outside,true);
}
export const popupOpenFor=anchor=>Boolean(openPopup&&openPopup.anchor===anchor);
// `reason` turns an item off and says why. It can still take focus, so that the reason is read.
const menuRow=close=>i=>i==='-'?divider():h('button',{type:'button',role:i.checked==null?'menuitem':'menuitemradio',class:'menu-item'+(i.danger?' is-danger':''),'aria-checked':i.checked==null?null:String(i.checked),'aria-disabled':i.reason?'true':null,tabindex:'-1',disabled:i.disabled,onClick:e=>{if(i.reason){refuse(e.currentTarget);return}close();i.run()}},icon(i.icon,16),h('span',{class:'menu-label'},i.label),(i.reason||i.hint)&&h('span',{class:'menu-hint'},i.reason||i.hint));
// On a phone the same items come up from the bottom, with the name of the item they act on.
export function sheet({title,items}){
 const list=arrowKeys(h('div',{role:'menu','aria-label':title},items.filter(i=>i!=='-').map(i=>menuRow(()=>close())({...i,hint:null}))),'.menu-item');
 const close=present(h('dialog',{class:'dialog dialog-sheet','aria-label':`Actions for ${title}`},h('div',{class:'menu is-sheet'},h('p',{class:'sheet-title'},title),list)));
 list.querySelector('.menu-item')?.focus();
}
export function menu({label,items,anchor,x,y}){
 const row=menuRow(closePopup),node=arrowKeys(h('div',{class:'menu',role:'menu','aria-label':label},items.map(row)),'.menu-item');
 popup(node,anchor);
 const box=node.getBoundingClientRect();node.style.left=Math.max(8,Math.min(x,innerWidth-box.width-8))+'px';node.style.top=Math.max(8,Math.min(y,innerHeight-box.height-8))+'px';unfold(node,anchor);
 node.addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();closePopup()}});
 (node.querySelector('[aria-checked=true]')??node.querySelector('.menu-item:not(:disabled)'))?.focus();
}
export function noticeCard(n,{now,onDismiss,onAction}){
 const fresh=now.getTime()-n.at<6e4;
 return h('div',{class:'notification tone-'+n.tone},h('div',{class:'notification-row'},icon(n.tone),h('div',{class:'notification-text'},h('p',{class:'strong'},n.title),h('p',{class:'muted'},n.body)),h('span',{class:'caption'},fresh?'Now':clock(new Date(n.at)))),h('div',{class:'notification-actions'},button({label:'Dismiss',kind:'ghost',key:'dismiss:'+n.id,name:`Dismiss: ${n.title}`,onClick:onDismiss}),n.action&&button({label:n.action.label,icon:n.undo&&'undo',key:'notice:'+n.id,name:n.undo?`Undo: ${n.title}`:null,onClick:onAction})));
}
export function notices({list,anchor,now,onDismiss,onAction,onClear}){
 const node=h('div',{class:'notices',role:'dialog','aria-label':'Notifications',tabindex:'-1'}),draw=items=>node.replaceChildren(...(items.length?[...items.map(n=>noticeCard(n,{now,onDismiss:()=>{draw(onDismiss(n.id));node.focus()},onAction:()=>{closePopup(false);onAction(n)}})),items.length>1&&h('div',{class:'notices-clear'},button({label:'Dismiss all',onClick:()=>{draw(onClear());node.focus()}}))].filter(Boolean):[h('div',{class:'notification'},h('div',{class:'notification-row'},icon('bell'),h('div',{class:'notification-text'},h('p',{class:'strong'},'Nothing new'),h('p',{class:'muted'},'Backups, reviews and problems show up here.'))))]));
 draw(list);popup(node,anchor);unfold(node,anchor);node.focus();
}
