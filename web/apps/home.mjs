import {h,arrowKeys} from '../dom.mjs';
import {button,taskRow,widget} from '../components.mjs';
import {counts,saveNote} from '../state.mjs';
import {greeting,longDate,openTasks} from '../format.mjs';
import {missionRow} from './agents.mjs';
import {recovery} from './shared.mjs';
import {step} from './tasks.mjs';
export function view(ctx){
 const space=ctx.space(),now=ctx.now(),n=counts(space),open=space.tasks.filter(t=>t.status<2).slice(0,3),link=(label,app)=>button({label,kind:'ghost',key:'home:'+app,name:label==='All tasks'?null:`Open ${label}`,onClick:()=>ctx.run('open:'+app)});
 const head=h('div',{class:'greeting'},h('div',{class:'greeting-text'},h('p',{class:'date'},longDate(now)),h('h1',null,greeting(now)),h('p',{class:'lead'},ctx.loadError?'Your saved data needs attention.':n.total?openTasks(n.open,space.title):'Nothing is open yet. Start with one task.')),!ctx.loadError&&h('div',{class:'greeting-actions'},button({label:'New task',icon:'plus',kind:'primary',key:'home-new-task',onClick:()=>ctx.run('new-task')}),!ctx.phone&&button({label:'Open launcher',key:'home-launcher',onClick:()=>ctx.run('launcher')})));
 if(ctx.loadError)return[head,h('div',{class:'widget'},recovery(ctx,'Workspace data could not be loaded'))];
 const tasks=open.length?arrowKeys(h('ul',{class:'task-list','aria-label':'Open tasks'},open.map(t=>taskRow(t,{compact:true,key:'home-task:'+t.id,onStep:()=>step(ctx,t)}))),'.btn'):[h('div',{class:'widget-empty'},h('h3',null,n.total?'All done here':'No tasks yet'),h('p',null,n.total?'Every task in this workspace is complete.':'Add what you want to accomplish. Three steps: to do, in progress, done.')),!n.total&&!ctx.phone&&button({label:'Add a task',key:'home-add',onClick:()=>ctx.run('new-task')})];
 const saved=h('p',{class:'caption'},ctx.save.ok?'Saved on this device':'Not saved. Export a backup in Settings.');
 const missions=space.missions.length?h('ul',{class:'mission-list','aria-label':'Recent missions'},space.missions.slice(-2).reverse().map(m=>missionRow(ctx,m))):[h('div',{class:'widget-empty'},h('h3',null,'No missions yet'),h('p',null,ctx.phone?'Draft a mission, review its access, then queue it locally. Nothing runs in this preview.':'Draft a mission, review its access, then queue it locally. Queued missions do not run in this preview.')),!ctx.phone&&button({label:'Draft a mission',key:'home-draft',onClick:()=>ctx.run('draft-mission')})];
 return[head,h('div',{class:'widgets'},
  widget({title:'Tasks',icon:'tasks',action:link('All tasks','tasks')},tasks),
  !ctx.phone&&widget({title:'Scratchpad',icon:'notes',action:link('Notes','notes')},h('textarea',{class:'scratchpad','data-key':'scratchpad','aria-label':'Scratchpad',placeholder:'Write anything here.',maxlength:100000,value:space.note,onInput:e=>{ctx.write(e.target,space.note,()=>saveNote(ctx.state,e.target.value));saved.textContent=ctx.save.ok?'Saved on this device':'Not saved. Export a backup in Settings.'}}),saved),
  widget({title:'Missions',icon:'agents',action:link('Agents','agents'),cls:'widget-wide'},missions))];
}
