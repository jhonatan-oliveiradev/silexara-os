import {h,arrowKeys} from '../dom.mjs';
import {button,field,keycap,navItem,pageHeader,segmented,sidebar,statePanel,taskRow} from '../components.mjs';
import {advanceTask,counts,createTask} from '../state.mjs';
import {recovery} from './shared.mjs';
const FILTERS=[{value:'all',label:'All',title:'All tasks',icon:'list',test:()=>true},{value:'todo',label:'To do',title:'To do',icon:'tasks',test:t=>t.status===0},{value:'doing',label:'In progress',title:'In progress',icon:'clock',test:t=>t.status===1},{value:'done',label:'Done',title:'Done',icon:'check',test:t=>t.status===2}];
export const info={id:'tasks',title:'Tasks',icon:'tasks',detail:'Plan and complete'};
export const step=(ctx,task)=>ctx.act(()=>{advanceTask(ctx.state,task.id,ctx.core,task.status===2);ctx.say(`${task.title}: ${['To do','In progress','Done'][ctx.space().tasks.find(t=>t.id===task.id).status]}`)});
export function view(ctx,{narrow}){
 const space=ctx.space(),n=counts(space),filter=FILTERS.find(f=>f.value===ctx.ui.filter)??FILTERS[0],choose=v=>ctx.set({filter:v});
 if(ctx.loadError)return{body:h('div',{class:'main'},pageHeader('All tasks','Not available'),recovery(ctx,'Tasks could not be loaded'))};
 const total={all:n.total,todo:n.todo,doing:n.doing,done:n.done},rows=space.tasks.filter(filter.test);
 const add=e=>{e.preventDefault();const title=e.currentTarget.elements.title.value;
  if(!title.trim()){ctx.ui.taskError='Enter a task title.';ctx.refresh();ctx.focus('task-title');return}
  ctx.ui.taskError=null;ctx.ui.draftTask='';const filter=ctx.ui.filter;if(ctx.ui.filter==='doing'||ctx.ui.filter==='done')ctx.ui.filter='all';
  if(!ctx.act(()=>{createTask(ctx.state,title);ctx.say('Task added')}))ctx.set({draftTask:title,filter});ctx.focus('task-title')};
 const form=h('form',{class:'inline-form',novalidate:true,onSubmit:add},
  field({label:'Task title',hideLabel:true,key:'task-title',name:'title',maxlength:120,placeholder:'What do you want to accomplish?',value:ctx.ui.draftTask,error:ctx.ui.taskError,onInput:e=>{ctx.ui.draftTask=e.target.value}}),
  button({label:'Add task',kind:'primary',type:'submit',key:'task-add'}));
 const list=rows.length?arrowKeys(h('ul',{class:'task-list','aria-label':filter.title},rows.map(t=>taskRow(t,{key:'task:'+t.id,onStep:()=>step(ctx,t),more:{onMenu:b=>ctx.run('task-menu:'+t.id,b),onRename:()=>ctx.run('rename-task:'+t.id),onDelete:()=>ctx.run('delete-task:'+t.id)}}))),'.btn'):
  n.total?statePanel({icon:filter.icon,title:`Nothing in ${filter.title.toLowerCase()}`,body:'Change the filter to see other tasks.',actions:[button({label:'Show all tasks',key:'show-all',onClick:()=>choose('all')})]}):
  statePanel({icon:'plus',title:`No tasks in ${space.title}`,body:ctx.prefs.singleKeys&&!ctx.phone?'Add the first one above, or press N.':'Add the first one above.',actions:[button({label:'Add task',key:'task-first',onClick:()=>ctx.focus('task-title')})]});
 // Shown while the keyboard is on a task.
 const hints=rows.length>0&&!ctx.phone&&h('div',{class:'list-hints','aria-hidden':'true'},[['Up / Down','Move'],['Enter','Next step'],ctx.prefs.singleKeys&&['N','New task']].filter(Boolean).map(([k,v])=>h('span',null,keycap(k),v)));
 return{
  header:{title:'Tasks',actions:[{label:'Search',icon:'search',command:'launcher'}]},
  side:narrow?null:sidebar('Task filters','Tasks',FILTERS.map(f=>navItem({label:f.label,icon:f.icon,key:'filter:'+f.value,count:total[f.value],selected:f===filter,onClick:()=>choose(f.value)}))),
  body:h('div',{class:'main','data-scroll':'main'},!ctx.phone&&pageHeader(filter.title,n.total?`${n.todo} to do, ${n.doing} in progress, ${n.done} done`:'Nothing here yet'),narrow&&segmented({label:'Task filter',key:'filter',value:filter.value,options:FILTERS,onChange:choose}),form,list,hints)};
}
