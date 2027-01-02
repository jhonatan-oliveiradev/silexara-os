import {h} from './dom.mjs';
// The shape of each screen before its data is there. It uses the layout classes of the real components, so nothing jumps when they arrive.
const line=(width,tall)=>h('span',{class:`sk sk-${width}${tall?' is-tall':''}`}),block=cls=>h('span',{class:'sk '+cls}),many=(n,make)=>Array.from({length:n},(_,i)=>make(i));
const heading=()=>h('div',{class:'page-header'},h('div',{class:'page-titles'},line('m',true),line('l')));
const side=()=>h('div',{class:'sidebar'},many(4,()=>h('div',{class:'nav-item'},block('sk-icon'),line('m'))));
const task=i=>h('div',{class:'task-row'},block('sk-dot'),line(i%2?'m':'l'));
const mission=()=>h('div',{class:'mission-row'},h('div',{class:'mission-text'},line('l'),line('m')));
const setting=()=>h('div',{class:'setting-row'},h('div',{class:'setting-text'},line('m'),line('l')),block('sk-switch'));
const widget=rows=>h('div',{class:'widget'},h('div',{class:'widget-head'},block('sk-icon'),line('m')),h('div',{class:'widget-body'},rows));
const panel=()=>h('div',{class:'state-panel'},h('div',{class:'state-tile'}),line('m'),line('l'));
const main=(...rows)=>h('div',{class:'main'},rows);
const APPS={
 tasks:()=>[side(),main(heading(),block('sk-control'),h('div',{class:'task-list'},many(5,task)))],
 notes:()=>[h('div',{class:'sidebar'},block('sk-control'),many(3,()=>h('div',{class:'note-item'},line('m'),line('l')))),main(heading(),many(4,i=>line(i%2?'m':'l')))],
 agents:()=>[main(heading(),block('sk-control'),h('div',{class:'mission-list'},many(3,mission)))],
 settings:()=>[side(),main(heading(),many(2,()=>h('div',{class:'group'},many(2,setting))))],
};
const VIEWS={
 home:()=>[h('div',{class:'greeting'},h('div',{class:'greeting-text'},line('s'),block('sk-title'),line('m'))),h('div',{class:'widgets'},widget(many(3,task)),widget([block('sk-fill')]),widget(many(2,mission)))],
 workspaces:()=>[h('div',{class:'ws-header'},h('div',null,block('sk-title'),line('m'))),h('div',{class:'ws-grid'},many(3,()=>h('div',{class:'ws-card'},h('div',{class:'ws-preview'}),h('div',{class:'ws-meta'},line('m')))))],
};
export const appSkeleton=app=>h('div',{class:'skeleton window-content','aria-hidden':'true'},(APPS[app]??(()=>[main(panel())]))());
export const viewSkeleton=view=>h('div',{class:'skeleton sk-view','aria-hidden':'true'},(VIEWS[view]??VIEWS.home)());
