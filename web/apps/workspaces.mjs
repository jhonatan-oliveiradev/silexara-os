import {h,icon} from '../dom.mjs';
import {badge,button,iconButton,moreButton,rowActions} from '../components.mjs';
import {counts} from '../state.mjs';
import {plural} from '../format.mjs';
import {noteList} from './shared.mjs';
const summary=w=>{const n=counts(w).open,notes=noteList(w).length,parts=[n&&plural(n,'open task'),notes&&plural(notes,'note'),w.missions.length&&plural(w.missions.length,'mission')].filter(Boolean);return parts.length?parts.slice(0,2).join(', '):'Starts empty'};
const pane=()=>h('div',{class:'ws-preview','aria-hidden':'true'},h('span',{class:'ws-pane'}),h('span',{class:'ws-main'},h('span',{class:'ws-bar'}),h('span'),h('span')));
// The button covers the card, and the More button sits above it, so neither is inside the other.
function card(ctx,w,i){
 const current=i===ctx.state.selected,menu=b=>ctx.run('workspace-menu:'+w.id,b);
 return rowActions(h('li',{class:'ws-card'+(current?' is-current':''),'data-flow':'row:ws:'+w.id},pane(),h('div',{class:'ws-meta'},h('button',{type:'button',class:'ws-open','data-key':'ws:'+w.id,'aria-current':current?'true':null,onClick:()=>ctx.run('workspace:'+i)},h('span',{class:'ws-name'},w.title),current&&badge({label:'Current',icon:'check',tone:'ember'}),h('span',{class:'caption'},summary(w))),moreButton({label:`More for ${w.title}`,key:'more:ws:'+w.id,onMenu:menu}))),
  {onMenu:menu,onRename:()=>ctx.run('rename-workspace:'+w.id),onDelete:()=>ctx.run('delete-workspace:'+w.id)});
}
export const view=ctx=>[
 ctx.phone?h('header',{class:'title-bar'},iconButton({label:'More',icon:'back',key:'ws-back',onClick:()=>ctx.run('more')}),h('h1',null,'Workspaces'),iconButton({label:'New workspace',icon:'plus',key:'ws-new',onClick:()=>ctx.run('new-workspace')})):
 h('div',{class:'ws-header'},h('div',null,h('h1',null,'Workspaces'),h('p',{class:'lead'},'Each workspace keeps its own tasks, notes and missions.')),button({label:'New workspace',icon:'plus',kind:'primary',key:'ws-new',onClick:()=>ctx.run('new-workspace')})),
 h('ul',{class:'ws-grid','aria-label':'Workspaces'},ctx.state.workspaces.map((w,i)=>card(ctx,w,i)),
  !ctx.phone&&h('li',{class:'ws-card'},h('div',{class:'ws-preview ws-add','aria-hidden':'true'},icon('plus',24)),h('div',{class:'ws-meta'},h('button',{type:'button',class:'ws-open','data-key':'ws-add',onClick:()=>ctx.run('new-workspace')},h('span',{class:'ws-name'},'New workspace'),h('span',{class:'caption'},'Starts empty'))))),
];
