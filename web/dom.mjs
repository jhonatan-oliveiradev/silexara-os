import {iconMarkup} from './icons.mjs';
// Tiny element builder. Text always goes in as text nodes.
export function h(tag,props,...children){
 const el=document.createElement(tag);
 for(const[k,v]of Object.entries(props??{})){
  if(v==null||v===false)continue;
  if(k.startsWith('on'))el.addEventListener(k.slice(2).toLowerCase(),v);
  else if(k==='value')el.value=v;
  else el.setAttribute(k,v===true?'':String(v));
 }
 el.append(...children.flat(3).filter(c=>c!=null&&c!==false));
 return el;
}
export function icon(name,size=20){const s=h('span',{class:'icon-box icon-'+size});s.innerHTML=iconMarkup(name);return s}
const byKey=(root,key)=>[...root.querySelectorAll('[data-key]')].find(x=>x.dataset.key===key);
// Replaces content but keeps focus, text selection and scroll for elements that share a data-key.
export function swap(root,...nodes){
 const was=document.activeElement,key=root.contains(was)?was.closest('[data-key]')?.dataset.key:null;
 const range=key&&'selectionStart'in was&&was.selectionStart!=null?[was.selectionStart,was.selectionEnd]:null;
 const scrolls=[...root.querySelectorAll('[data-scroll]')].map(x=>[x.dataset.scroll,x.scrollTop]);
 root.replaceChildren(...nodes.flat().filter(Boolean));
 for(const[k,top]of scrolls){const x=[...root.querySelectorAll('[data-scroll]')].find(y=>y.dataset.scroll===k);if(x)x.scrollTop=top}
 if(!key)return;
 const next=byKey(root,key);
 if(next&&!next.disabled){next.focus({preventScroll:true});if(range&&'setSelectionRange'in next)next.setSelectionRange(...range)}
}
export const focusKey=(root,key)=>{const x=byKey(root,key);x?.focus();return Boolean(x)};
// Up and Down move between the items of a list, as the Keyboard page says.
export function arrowKeys(container,selector,{horizontal=false,roving=false}={}){
 // Roving: the group is one Tab stop, at the item that last had focus.
 const rove=to=>container.querySelectorAll(selector).forEach(x=>{x.tabIndex=x===to?0:-1});
 if(roving){rove(container.querySelector(selector));container.addEventListener('focusin',e=>{const item=e.target.closest(selector);if(item)rove(item)})}
 container.addEventListener('keydown',e=>{
  const step={[horizontal?'ArrowRight':'ArrowDown']:1,[horizontal?'ArrowLeft':'ArrowUp']:-1}[e.key];
  if(!step&&e.key!=='Home'&&e.key!=='End')return;
  if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
  const items=[...container.querySelectorAll(selector)].filter(x=>!x.disabled&&x.getClientRects().length),i=items.indexOf(document.activeElement);
  if(i<0)return;
  e.preventDefault();
  (e.key==='Home'?items[0]:e.key==='End'?items.at(-1):items[(i+step+items.length)%items.length])?.focus();
 });
 return container;
}
