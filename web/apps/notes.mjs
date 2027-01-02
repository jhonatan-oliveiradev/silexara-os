import {h,icon,arrowKeys} from '../dom.mjs';
import {button,documentView,iconButton,mark,sidebar,statePanel} from '../components.mjs';
import {noteExcerpt,noteTitle,saveNote,updateNote} from '../state.mjs';
import {parse} from '../markdown.mjs';
import {savedAt,when} from '../format.mjs';
import {noteList,recovery} from './shared.mjs';
export const info={id:'notes',title:'Notes',icon:'notes',detail:'Portable Markdown'};
const nameOf=n=>n.scratchpad?'Scratchpad':noteTitle(n.body);
const timeOf=(n,now)=>n.scratchpad?'Also on Home':when(n.updated,now);
export function view(ctx,{narrow}){
 const space=ctx.space(),now=ctx.now();
 if(ctx.loadError)return{body:h('div',{class:'main'},recovery(ctx,'Notes could not be loaded'))};
 const list=noteList(space),picked=list.find(n=>n.id===ctx.ui.note)??(ctx.phone||(narrow&&ctx.ui.note==='list')?null:list[0]),editing=picked&&(ctx.ui.editing===picked.id||!picked.body.trim());
 const newNote=button({label:'New note',icon:'edit',key:'new-note',onClick:()=>ctx.run('new-note')});
 const empty=statePanel({icon:'plus',title:`No notes in ${space.title}`,body:'Start one. It is saved as Markdown on this device.',actions:[button({label:'New note',key:'new-note-empty',onClick:()=>ctx.run('new-note')})]});
 const item=n=>{const el=h('button',{type:'button',class:'note-item','data-key':'note:'+n.id,'aria-current':n===picked?'true':null,onClick:()=>{ctx.ui.editing=null;ctx.set({note:n.id});if(narrow)ctx.focus('note-back')},onKeydown:e=>{if(e.key==='Delete'&&!n.scratchpad){e.preventDefault();ctx.run('delete-note:'+n.id)}}},h('span',{class:'strong'},nameOf(n)),h('span',null,n.scratchpad?noteTitle(n.body):noteExcerpt(n.body)),h('span',null,timeOf(n,now)),n===picked&&mark('note'));return el};
 const items=arrowKeys(h('div',{class:'note-items'},list.map(item)),'.note-item');
 const side=narrow?null:sidebar('Notes',null,newNote,items);
 if(!picked){
  const phoneList=h('div',{class:'main','data-scroll':'main'},!ctx.phone&&newNote,list.length?items:empty);
  return{header:{title:'Notes',actions:[{label:'New note',icon:'edit',command:'new-note'}]},side,body:narrow?phoneList:h('div',{class:'main'},empty)};
 }
 const saved=h('p',{class:'caption doc-status'},ctx.save.ok?(picked.scratchpad?'Saved on this device':`Saved on this device ${savedAt(picked.updated,now)}`):'Newer changes are not saved.');
 const write=e=>{const body=e.target.value;const kept=picked.scratchpad?space.note:space.notes.find(n=>n.id===picked.id)?.body??'';
  if(!ctx.write(e.target,kept,()=>{if(picked.scratchpad)saveNote(ctx.state,body);else updateNote(ctx.state,picked.id,body,ctx.now().getTime())}))return;
  // Typing keeps the field in place. Only the labels around it change.
  const row=e.target.closest('.window')?.querySelector(`[data-key="note:${picked.id}"]`),fresh={...picked,body,updated:ctx.now().getTime()};
  if(row){row.children[0].textContent=nameOf(fresh);row.children[1].textContent=picked.scratchpad?noteTitle(body):noteExcerpt(body);row.children[2].textContent=timeOf(fresh,ctx.now())}
  if(ctx.save.ok)saved.textContent=picked.scratchpad?'Saved on this device':`Saved on this device ${savedAt(fresh.updated,ctx.now())}`};
 const tools=[
  editing?{label:'Preview',icon:'preview',command:'preview-note',disabled:!picked.body.trim()&&!ctx.ui.editing}:{label:'Edit note',icon:'edit',command:'edit-note:'+picked.id},
  {label:'Export Markdown',icon:'download',command:'export-note:'+picked.id},
  ...(picked.scratchpad?[]:[{label:'Delete note',icon:'trash',command:'delete-note:'+picked.id}])];
 const back=narrow?{label:'All notes',run:()=>{ctx.ui.editing=null;ctx.set({note:'list'});ctx.focus('note:'+picked.id)}}:null;
 const alert=!ctx.save.ok&&h('div',{class:'alert',role:'alert'},icon('error'),h('div',{class:'alert-text'},h('p',{class:'strong'},'Changes are not saved'),h('p',{class:'muted'},'Storage on this device is unavailable. Export the note to keep your text.')),button({label:'Export Markdown',key:'export-alert',onClick:()=>ctx.run('export-note:'+picked.id)}));
 const doc=editing?h('textarea',{class:'editor','data-key':'note-editor','aria-label':`Markdown text of ${nameOf(picked)}`,placeholder:'# A title, then your text',maxlength:100000,value:picked.body,onInput:write,spellcheck:'true'}):h('article',{class:'document','aria-label':nameOf(picked)},documentView(parse(picked.body)));
 return{title:narrow&&!ctx.phone?nameOf(picked):null,header:{title:'Notes',back:{...back,key:'note-back'},actions:tools},side,
  body:h('div',{class:'main'+(editing?' is-editing':''),'data-scroll':'main'},alert,ctx.phone?saved:h('div',{class:'toolbar'},back&&iconButton({label:back.label,icon:'back',key:'note-back',onClick:back.run}),saved,tools.map(t=>iconButton({...t,key:'tool:'+t.icon,onClick:()=>ctx.run(t.command)}))),doc)};
}
