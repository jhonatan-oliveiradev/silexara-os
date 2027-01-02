import {h,icon} from '../dom.mjs';
import {badge,button} from '../components.mjs';
import {counts} from '../state.mjs';
import {plural} from '../format.mjs';
import {noteList} from './shared.mjs';
const summary=w=>{const n=counts(w).open,notes=noteList(w).length,parts=[n&&plural(n,'open task'),notes&&plural(notes,'note'),w.missions.length&&plural(w.missions.length,'mission')].filter(Boolean);return parts.length?parts.slice(0,2).join(', '):'Starts empty'};
const pane=()=>h('span',{class:'ws-preview','aria-hidden':'true'},h('span',{class:'ws-pane'}),h('span',{class:'ws-main'},h('span',{class:'ws-bar'}),h('span'),h('span')));
export const view=ctx=>[
 h('div',{class:'ws-header'},h('div',null,h('h1',null,'Workspaces'),h('p',{class:'lead'},'Each workspace keeps its own tasks, notes and missions.')),button({label:'New workspace',icon:'plus',kind:'primary',key:'ws-new',onClick:()=>ctx.run('new-workspace')})),
 h('ul',{class:'ws-grid','aria-label':'Workspaces'},ctx.state.workspaces.map((w,i)=>{const current=i===ctx.state.selected;return h('li',null,h('button',{type:'button',class:'ws-card','data-key':'ws:'+w.id,'aria-current':current?'true':null,onClick:()=>ctx.run('workspace:'+i)},pane(),h('span',{class:'ws-meta'},h('span',{class:'ws-text'},h('span',{class:'ws-name'},w.title),h('span',{class:'caption'},summary(w))),current&&badge({label:'Current',icon:'check',tone:'ember'}))))}),
  h('li',null,h('button',{type:'button',class:'ws-card','data-key':'ws-add',onClick:()=>ctx.run('new-workspace')},h('span',{class:'ws-preview ws-add'},icon('plus',24)),h('span',{class:'ws-meta'},h('span',{class:'ws-text'},h('span',{class:'ws-name'},'New workspace'),h('span',{class:'caption'},'Starts empty')))))),
];
