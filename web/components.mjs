import {h,icon} from './dom.mjs';
// Components mirror the Figma library on page 03. Each takes plain values and returns an element.
export function button({label,kind='secondary',icon:name,key,onClick,type='button',disabled,name:aria,attrs}={}){
 return h('button',{type,class:`btn btn-${kind}`,'data-key':key,disabled,'aria-label':aria,onClick,...attrs},name&&icon(name),h('span',{class:'btn-label'},label));
}
export const iconButton=({label,icon:name,key,onClick,disabled,pressed,attrs}={})=>h('button',{type:'button',class:'icon-btn','data-key':key,'data-tip':label,'aria-label':label,'aria-pressed':pressed==null?null:String(pressed),disabled,onClick,...attrs},icon(name));
export const badge=({label,icon:name,tone='neutral'})=>h('span',{class:`badge badge-${tone}`},icon(name,16),h('span',null,label));
export const keycap=label=>h('kbd',null,label);
export const divider=()=>h('div',{class:'divider',role:'presentation'});
export function field({label,key,name,value='',placeholder,maxlength,hideLabel,multiline,error,onInput,required,helper}){
 const id='f-'+key,help=error||helper?id+'-help':null;
 const control=h(multiline?'textarea':'input',{id,name,class:'control','data-key':key,placeholder,maxlength,autocomplete:'off','aria-invalid':error?'true':null,'aria-describedby':help,'aria-required':required?'true':null,rows:multiline?3:null,value,onInput});
 return h('div',{class:'field'+(error?' has-error':'')},h('label',{for:id,class:hideLabel?'sr-only':null},label),control,help&&h('div',{class:'helper',id:help},error&&icon('error',16),h('span',null,error||helper)));
}
export function select({label,key,name,options,value}){
 const id='f-'+key;
 return h('div',{class:'field'},h('label',{for:id},label),h('div',{class:'select'},h('select',{id,name,class:'control','data-key':key,value},options.map(o=>h('option',{value:o.value,selected:o.value===value},o.label))),icon('chevron-down')));
}
export const checkbox=({label,key,name,checked})=>h('label',{class:'check'},h('input',{type:'checkbox',name,'data-key':key,checked}),h('span',{class:'check-box'},icon('check',16)),h('span',null,label));
// The mark behind the chosen item. It slides to the next one, see carry() in motion.mjs.
export const mark=group=>h('i',{class:'mark','data-flow':'mark:'+group});
export const toggle=({label,key,on,onChange,disabled})=>h('button',{type:'button',role:'switch',class:'switch','data-key':key,'aria-checked':String(Boolean(on)),'aria-label':label,disabled,onClick:()=>onChange(!on)},h('span',{class:'switch-knob','data-flow':'mark:'+key}));
export const segmented=({label,key,options,value,onChange})=>h('div',{class:'segmented',role:'group','aria-label':label},options.map(o=>h('button',{type:'button',class:'segment','data-key':`${key}:${o.value}`,'aria-pressed':String(o.value===value),onClick:e=>onChange(o.value,e.currentTarget)},o.label,o.value===value&&mark(key))));
export const navItem=({label,icon:name,key,count,selected,onClick})=>h('button',{type:'button',class:'nav-item','data-key':key,'aria-current':selected?'true':null,onClick},icon(name),h('span',{class:'nav-label'},label),count!=null&&h('span',{class:'nav-count'},count),selected&&mark('nav'));
export const sidebar=(label,title,...items)=>h('nav',{class:'sidebar','aria-label':label,'data-scroll':'side'},title&&h('p',{class:'sidebar-title'},title),items);
export const pageHeader=(title,detail,...actions)=>h('div',{class:'page-header'},h('div',{class:'page-titles'},h('h2',null,title),detail&&h('p',null,detail)),actions.length>0&&h('div',{class:'page-actions'},actions));
export const notice=(message,name='info')=>h('p',{class:'notice'},icon(name),h('span',null,message));
export const statePanel=({icon:name,title,body,actions=[],badge:mark,role,level='h3'})=>h('div',{class:'state-panel',role},h('div',{class:'state-tile'},icon(name,24)),mark,h('div',{class:'state-text'},h(level,null,title),h('p',null,body)),actions.length>0&&h('div',{class:'state-actions'},actions));
export const widget=({title,icon:name,action,cls},...content)=>h('section',{class:'widget '+(cls??''),'aria-label':title},h('div',{class:'widget-head'},icon(name),h('h2',null,title),action),h('div',{class:'widget-body'},content));
export const settingGroup=(label,...rows)=>h('section',{class:'setting-group','aria-label':label??'Appearance'},label&&h('h3',null,label),h('div',{class:'group'},rows.flatMap((r,i)=>i?[divider(),r]:[r])));
export const settingRow=(title,body,control)=>h('div',{class:'setting-row'},h('div',{class:'setting-text'},h('p',{class:'strong'},title),h('p',{class:'muted'},body)),h('div',{class:'setting-control'},control));
const STEPS=[['To do','Start'],['In progress','Complete'],['Done','Reopen']];
// Keys and the context menu that a row shares with its More button. They only answer on the row's own controls.
export function rowActions(row,{onRename,onDelete,onMenu}){
 row.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.repeat)return;const act={F2:onRename,Delete:onDelete}[e.key];if(act){e.preventDefault();act()}});
 if(onMenu)row.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();onMenu(row.querySelector('[aria-haspopup=menu]'))});
 return row;
}
export const moreButton=({label,key,onMenu})=>iconButton({label,icon:'more',key,attrs:{class:'icon-btn more-btn','aria-haspopup':'menu','aria-expanded':'false','data-tip':null},onClick:e=>onMenu(e.currentTarget)});
export function taskRow(task,{onStep,key,compact,more}){
 const[status,step]=STEPS[task.status];
 const row=h('li',{class:`task-row status-${task.status}`,'data-flow':'row:'+key},h('span',{class:'task-mark','data-flow':'state:'+key,'data-state':task.status},task.status===2&&icon('check',16)),h('span',{class:'task-title'},task.title),h('span',{class:compact?'sr-only':'task-status'},status),button({label:step,kind:'ghost',key,name:`${step}: ${task.title}`,onClick:onStep}),more&&moreButton({label:`More for ${task.title}`,key:'more:'+key,onMenu:more.onMenu}));
 return more?rowActions(row,more):row;
}
const MISSION=[['Draft','edit','neutral'],['Reviewed','shield','ember'],['Queued, not run','queue','neutral']];
export const missionBadge=status=>{const[label,name,tone]=MISSION[status];return badge({label,icon:name,tone})};
export function inlineText(parts){return parts.map(p=>p.t==='text'?p.v:p.t==='link'?h('a',{href:p.href,target:'_blank',rel:'noopener noreferrer'},p.v):h(p.t,null,p.v))}
export const documentView=blocks=>blocks.map(b=>b.t==='heading'?h(['h2','h3','h4'][b.level-1],{class:'doc-h'+b.level},inlineText(b.inline)):b.t==='code'?h('pre',{tabindex:'0',role:'group','aria-label':'Code'},h('code',null,b.v)):b.t==='list'?h(b.ordered?'ol':'ul',null,b.items.map(i=>h('li',null,inlineText(i)))):h('p',null,b.lines.flatMap((l,i)=>i?[h('br'),...inlineText(l)]:inlineText(l))));
