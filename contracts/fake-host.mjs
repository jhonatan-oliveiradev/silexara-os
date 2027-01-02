// In-memory contract fake. It has no IO, no native effects and no approval broker.
import {parseRequest,PROTOCOL,HostError,identifier} from './protocol.mjs';
import {importPreview,MAX_BACKUP_BYTES} from './import-preview.mjs';
const SUPPORTED=Object.freeze(['info','workspaceList','stateRead','stateCommit','draftMission']);
const LOCAL_DRAFT_CAPS=new Set(['workspace.notes.read','workspace.tasks.read']);
const fail=(code,message)=>{throw new HostError(code,message)};
const fits=s=>new TextEncoder().encode(JSON.stringify(s)).byteLength<=MAX_BACKUP_BYTES;
const copy=s=>structuredClone(s);
const _id=()=>globalThis.crypto.randomUUID();
export function makeOfflineHost({archive,core}){
 if(!core||typeof core.task_next!=='function'||core.task_next(0,1)!==1||core.task_next(2,0)!==0||core.task_next(3,1)!==255)fail('UNAVAILABLE','Blood task policy unavailable.');
 let {state}=importPreview(archive),undo=[];if(!fits(state))fail('INVALID_INPUT','Migrated state exceeds size limit.');
 const snapshot=()=>copy(state);
 const makeId=s=>{const used=new Set([...s.agents.map(a=>a.id),...s.workspaces.flatMap(w=>[w.id,...w.notes.map(n=>n.id),...w.tasks.map(t=>t.id),...w.missions.map(m=>m.id)])]);let v=_id();if(!identifier(v)||used.has(v))fail('UNAVAILABLE','Could not allocate ID.');return v};
 function write(p,apply){if(p.expectedRevision!==state.revision)fail('CONFLICT','State revision changed.');if(state.revision===Number.MAX_SAFE_INTEGER)fail('UNAVAILABLE','Revision limit reached.');const next=snapshot(),w=next.workspaces.find(x=>x.id===p.workspaceId);if(!w)fail('NOT_AUTHORIZED','Workspace not available.');const nextUndo=copy(undo);const r=apply(w,next,nextUndo);next.revision++;if(!fits(next))fail('INVALID_INPUT','State exceeds size limit.');state=next;undo=nextUndo;return {...r,revision:next.revision}}
 function dispatch(r){const p=r.params;
  if(!SUPPORTED.includes(r.method))fail('UNSUPPORTED','Native operation not available in offline fake.');
  switch(r.method){
   case'info':return {protocol:{...PROTOCOL},mode:'offline-fake',supportedMethods:[...SUPPORTED],nativeExecution:false};
   case'workspaceList':return state.workspaces.map(w=>({id:w.id,title:w.title}));
   case'stateRead':return snapshot();
   case'stateCommit':return write(p,(w,s,history)=>{const change=p.change;switch(change.kind){
    case'task.create':if(w.tasks.length>=1000)fail('INVALID_INPUT','Task limit reached.');w.tasks.unshift({id:makeId(s),title:change.title.trim(),status:0});break;
    case'task.transition':{const task=w.tasks.find(t=>t.id===change.taskId);if(!task)fail('NOT_AUTHORIZED','Task not available in workspace.');const n=core.task_next(task.status,change.action==='advance'?1:0);if(![0,1,2].includes(n))fail('INVALID_INPUT','Invalid task transition.');task.status=n;break;}
    case'task.rename':{const task=w.tasks.find(t=>t.id===change.taskId);if(!task)fail('NOT_AUTHORIZED','Task not available in workspace.');task.title=change.title.trim();break;}
    case'task.delete':{const at=w.tasks.findIndex(t=>t.id===change.taskId);if(at<0)fail('NOT_AUTHORIZED','Task not available in workspace.');const nextId=w.tasks[at+1]?.id??null,task=w.tasks.splice(at,1)[0],undoId=_id();if(history.some(u=>u.id===undoId))fail('UNAVAILABLE','Could not allocate undo ID.');history.unshift({id:undoId,workspaceId:w.id,task,nextId,index:at});history.splice(20);return {undoId};}
    case'task.restore':{const i=history.findIndex(u=>u.id===change.undoId&&u.workspaceId===w.id);if(i<0)fail('NOT_AUTHORIZED','Undo not available in workspace.');const u=history[i];if(w.tasks.length>=1000||s.workspaces.some(x=>x.tasks.some(t=>t.id===u.task.id)))fail('CONFLICT','Cannot restore task.');const at=w.tasks.findIndex(t=>t.id===u.nextId);w.tasks.splice(at<0?Math.min(u.index,w.tasks.length):at,0,u.task);history.splice(i,1);break;}
    case'note.replace':w.note=change.body;break;
    case'note.create':{if(w.notes.length>=500)fail('INVALID_INPUT','Note limit reached.');const noteId=makeId(s);w.notes.unshift({id:noteId,body:change.body,updated:Date.now()});return {noteId};}
    case'note.update':{const n=w.notes.find(n=>n.id===change.noteId);if(!n)fail('NOT_AUTHORIZED','Note not available in workspace.');n.body=change.body;n.updated=Date.now();break;}
    case'note.delete':{const at=w.notes.findIndex(n=>n.id===change.noteId);if(at<0)fail('NOT_AUTHORIZED','Note not available in workspace.');w.notes.splice(at,1);break;}
   }return {}});
   case'draftMission':return write(p,(w,s)=>{if(p.capabilities.some(c=>!LOCAL_DRAFT_CAPS.has(c)))fail('UNSUPPORTED','Only read-only local drafts are supported.');if(w.missions.length>=1000)fail('INVALID_INPUT','Mission limit reached.');const mission={id:makeId(s),title:p.title.trim(),adapterLabel:p.adapterId,requestedCapabilities:[...p.capabilities],status:'draft'};w.missions.push(mission);return {mission:copy(mission)}});
  }
 }
 async function handle(raw){let requestId=null;try{const r=parseRequest(raw);requestId=r.requestId;return {ok:true,requestId,result:dispatch(r)}}catch(e){return {ok:false,requestId,error:e instanceof HostError?{code:e.code,message:e.message}:{code:'UNAVAILABLE',message:'Local contract failure.'}}}}
 return Object.freeze({handle,async send(request){let raw;try{raw=JSON.stringify(request)}catch{return {ok:false,requestId:null,error:{code:'INVALID_INPUT',message:'Request is not serializable.'}}}return handle(raw)}});
}
