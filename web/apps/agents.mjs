import {h,icon} from '../dom.mjs';
import {badge,button,iconButton,missionBadge,notice,pageHeader,rowActions,statePanel} from '../components.mjs';
import {recovery,scopeText} from './shared.mjs';
export const info={id:'agents',title:'Agents',icon:'agents',detail:'Draft and review missions'};
export const KINDS=[{value:'Local model',label:'Local model',detail:'Runs on this device'},{value:'Claude Code',label:'Claude Code',detail:'External adapter'},{value:'Codex',label:'Codex',detail:'External adapter'},{value:'Antigravity',label:'Antigravity',detail:'External adapter'},{value:'Other adapter',label:'Other adapter',detail:'External adapter'}];
const kindText=a=>{const k=KINDS.find(x=>x.value===a.kind);return k?(a.name===k.label?k.detail:`${k.label}. ${k.detail}`):a.kind};
export function missionRow(ctx,m,{discard}={}){
 const next=m.status===0?button({label:'Review',key:'mission:'+m.id,name:`Review: ${m.title}`,onClick:()=>ctx.run('review-mission:'+m.id)}):m.status===1?button({label:'Queue locally',key:'mission:'+m.id,name:`Queue locally: ${m.title}`,onClick:()=>ctx.run('queue-mission:'+m.id)}):null;
 const row=h('li',{class:'mission-row','data-flow':'row:mission:'+m.id},h('div',{class:'mission-text'},h('p',{class:'strong'},m.title),h('p',{class:'caption'},`${m.provider}. ${scopeText(m.scope&3)}`)),missionBadge(m.status),next,discard&&iconButton({label:`Discard ${m.title}`,icon:'trash',key:'discard:'+m.id,attrs:{'data-tip':'Discard'},onClick:()=>ctx.run('discard-mission:'+m.id)}));
 return discard?rowActions(row,{onDelete:()=>ctx.run('discard-mission:'+m.id)}):row;
}
export function view(ctx){
 const space=ctx.space(),agents=ctx.state?.agents??[],missions=space.missions;
 if(ctx.loadError)return{body:h('div',{class:'main'},pageHeader('Missions','Not available'),recovery(ctx,'Missions could not be loaded'))};
 const draft=agents.length>0&&button({label:'Draft a mission',icon:'plus',kind:'primary',key:'draft-mission',onClick:()=>ctx.run('draft-mission')});
 const register=button({label:'Register agent',icon:'plus',key:'register-agent',onClick:()=>ctx.run('register-agent')});
 const list=!agents.length&&!missions.length?statePanel({icon:'plus',title:'Register an agent first',body:'A mission needs an agent to address. Registering one does not connect it.',actions:[button({label:'Register agent',key:'register-agent-empty',onClick:()=>ctx.run('register-agent')})]}):
  missions.length?h('ul',{class:'mission-list','aria-label':'Missions'},missions.map(m=>missionRow(ctx,m,{discard:true}))):statePanel({icon:'plus',title:'No missions yet',body:'Draft one, review its access, then queue it locally.',actions:[button({label:'Draft a mission',key:'draft-empty',onClick:()=>ctx.run('draft-mission')})]});
 return{header:{title:'Agents',actions:[agents.length?{label:'Draft a mission',icon:'plus',command:'draft-mission'}:{label:'Register agent',icon:'plus',command:'register-agent'}]},
  body:h('div',{class:'main','data-scroll':'main'},ctx.phone?h('h2',{class:'sr-only'},'Missions'):pageHeader('Missions',missions.length?'Draft, review, queue.':'Nothing drafted yet',...(draft?[draft]:[])),
   notice(ctx.phone?'Missions are prepared here. Nothing runs in this preview.':'Missions are prepared here. No agent is connected and nothing runs in this preview.'),list,
   agents.length>0&&h('div',{class:'section-head'},h('h3',null,'Registered agents'),register),
   agents.length>0&&h('ul',{class:'agent-grid','aria-label':'Registered agents'},agents.map(a=>h('li',{class:'agent-card'},h('span',{class:'agent-tile'},icon('agents')),h('div',{class:'mission-text'},h('p',{class:'strong'},a.name),h('p',{class:'caption'},kindText(a))),badge({label:'Not connected',icon:'offline'})))))};
}
