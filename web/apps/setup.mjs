import {h,icon} from '../dom.mjs';
import {button,field} from '../components.mjs';
import {symbol} from '../icons.mjs';
import {firstChoices} from './settings.mjs';
// First use. Shown only while this browser has no saved data. Nothing is written until the last step, except the comfort choices.
const FACTS=[['database','Saved in this browser profile. Nothing is sent.'],['shield','No account and no telemetry.'],['download','Export a backup whenever you want one.']];
export function view(ctx){
 const s=ctx.ui.setup,go=step=>{s.step=step;s.error=null;ctx.refresh();ctx.focus(step===1?'setup-name':'setup-title')};
 const mark=h('div',{class:'setup-mark'});mark.innerHTML=symbol;
 const page=(eyebrow,title,lead,body,...actions)=>[mark,h('form',{class:'setup-page',novalidate:true,onSubmit:e=>{e.preventDefault();next()}},
  h('div',{class:'setup-titles'},h('p',{class:'date'},eyebrow),h('h1',{tabindex:'-1','data-key':'setup-title'},title),h('p',{class:'lead'},lead)),body,h('div',{class:'setup-actions'},actions))];
 const next=()=>{
  if(s.step===0)go(1);
  else if(s.step===1){if(s.name.trim())go(2);else{s.error='Enter a name to continue.';ctx.refresh();ctx.focus('setup-name')}}
  else ctx.run('finish-setup')};
 if(s.step===0)return page('Welcome','Your work stays here.','SILEXARA OS keeps tasks, notes and agent missions in one calm place, on this device.',
  h('ul',{class:'setup-facts'},FACTS.map(([name,text])=>h('li',null,icon(name),h('span',null,text)))),
  button({label:'Set up',kind:'primary',type:'submit',key:'setup-next'}),button({label:'Restore a backup',icon:'upload',key:'setup-restore',onClick:()=>ctx.run('import-backup')}));
 const back=button({label:'Back',kind:'ghost',key:'setup-back',onClick:()=>go(s.step-1)});
 if(s.step===1)return page('Step 1 of 2','Name your workspace.','A workspace keeps its own tasks, notes and missions. You can rename it or add more later.',
  field({label:'Name',key:'setup-name',name:'title',maxlength:120,required:true,value:s.name,error:s.error,helper:'Up to 120 characters.',onInput:e=>{s.name=e.target.value}}),
  button({label:'Continue',kind:'primary',type:'submit',key:'setup-next'}),back);
 return page('Step 2 of 2','Make it comfortable.','Changes apply at once. You find them again in Settings.',firstChoices(ctx),button({label:'Open SILEXARA OS',kind:'primary',type:'submit',key:'setup-next'}),back);
}
