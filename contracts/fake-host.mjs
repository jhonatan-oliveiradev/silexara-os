// In-memory contract fake. It has no IO, no native effects and no approval broker.
import {parseRequest,PROTOCOL,HostError,identifier} from './protocol.mjs';
import {importPreview,MAX_BACKUP_BYTES} from './import-preview.mjs';
import {exportPortable,importPortable,parseLocalState} from './portable-state.mjs';
const SUPPORTED=Object.freeze(['info','workspaceList','stateRead','stateExport','stateCommit','draftMission']);
const LOCAL_DRAFT_CAPS=new Set(['workspace.notes.read','workspace.tasks.read']);
const fail=(code,message)=>{throw new HostError(code,message)};
const fits=s=>new TextEncoder().encode(JSON.stringify(s)).byteLength<=MAX_BACKUP_BYTES;
const copy=s=>structuredClone(s);
const missionStatuses=['draft','reviewed-local','queued-local'];
const _id=()=>globalThis.crypto.randomUUID();
export function makeOfflineHost({archive,portableArchive,core,store}){
 if(!core||typeof core.valid_workspace!=='function'||typeof core.mission_next!=='function'||core.valid_workspace(0,1)!==1||core.valid_workspace(0,0)!==0||core.valid_workspace(64,65)!==0||core.mission_next(0,0)!==1||core.mission_next(1,1)!==2||core.mission_next(0,1)!==255||typeof core.task_next!=='function'||core.task_next(0,1)!==1||core.task_next(2,0)!==0||core.task_next(3,1)!==255)fail('UNAVAILABLE','Blood task policy unavailable.');
 if(archive!==undefined&&portableArchive!==undefined)fail('INVALID_INPUT','Provide at most one initial archive.');
 let state,undo=[];
 const hasArchive=archive!==undefined||portableArchive!==undefined;
 const initial=()=>portableArchive===undefined?importPreview(archive).state:importPortable(portableArchive);
 if(store){
  if(['load','initialize','commit'].some(k=>typeof store[k]!=='function'))fail('UNAVAILABLE','Invalid local state store.');
  const existing=store.load();
  if(existing){if(hasArchive)fail('CONFLICT','Existing local state cannot be overwritten by an archive.');state=parseLocalState(JSON.stringify(existing));}
  else {if(!hasArchive)fail('INVALID_INPUT','An initial archive is required.');state=initial();if(!store.initialize(state))fail('CONFLICT','Local state already initialized.');}
 }else {if(!hasArchive)fail('INVALID_INPUT','An initial archive is required.');state=initial();}
 if(!fits(state))fail('INVALID_INPUT','Migrated state exceeds size limit.');
 function refresh(){if(!store)return;const next=store.load();if(!next)fail('UNAVAILABLE','Local state record missing.');const validated=parseLocalState(JSON.stringify(next));if(validated.revision<state.revision)fail('UNAVAILABLE','Local state revision moved backwards.');if(validated.revision!==state.revision){state=validated;undo=[];}}

 const snapshot=()=>copy(state);
 const makeId=s=>{const used=new Set([...undo.flatMap(u=>[u.id,u.task?.id??u.mission?.id]),...s.agents.map(a=>a.id),...s.workspaces.flatMap(w=>[w.id,...w.notes.map(n=>n.id),...w.tasks.map(t=>t.id),...w.missions.map(m=>m.id)])]);let v=_id();if(!identifier(v)||used.has(v))fail('UNAVAILABLE','Could not allocate ID.');return v};
 function write(p,apply){if(p.expectedRevision!==state.revision)fail('CONFLICT','State revision changed.');if(state.revision===Number.MAX_SAFE_INTEGER)fail('UNAVAILABLE','Revision limit reached.');const next=snapshot(),w=next.workspaces.find(x=>x.id===p.workspaceId);if(!w)fail('NOT_AUTHORIZED','Workspace not available.');const nextUndo=copy(undo);const r=apply(w,next,nextUndo);next.revision++;if(!fits(next))fail('INVALID_INPUT','State exceeds size limit.');if(store&&!store.commit(state.revision,next))fail('CONFLICT','State revision changed during write.');state=next;undo=nextUndo;return {...r,revision:next.revision}}
 function dispatch(r){const p=r.params;
  if(!SUPPORTED.includes(r.method))fail('UNSUPPORTED','Native operation not available in offline fake.');
  if(r.method!=='info')refresh();
  switch(r.method){
   case'info':return {protocol:{...PROTOCOL},mode:store?'offline-lab-store':'offline-fake',supportedMethods:[...SUPPORTED],nativeExecution:false};
   case'workspaceList':return state.workspaces.map(w=>({id:w.id,title:w.title}));
   case'stateRead':return snapshot();
   case'stateExport':return {archive:exportPortable(state)};
   case'stateCommit':return write(p,(w,s,history)=>{const change=p.change;switch(change.kind){
    case'workspace.create':{if(core.valid_workspace(s.workspaces.length,s.workspaces.length+1)!==1)fail('INVALID_INPUT','Workspace limit reached.');const workspaceId=makeId(s);s.workspaces.push({id:workspaceId,title:change.title.trim(),note:'',notes:[],tasks:[],missions:[]});return {workspaceId};}
    case'workspace.rename':w.title=change.title.trim();break;
    case'workspace.select':{const at=s.workspaces.indexOf(w);if(core.valid_workspace(at,s.workspaces.length)!==1)fail('INVALID_INPUT','Invalid workspace selection.');s.selected=at;break;}
    case'workspace.delete':{if(s.workspaces.length===1)fail('INVALID_INPUT','At least one workspace is required.');const at=s.workspaces.indexOf(w),selectedId=s.workspaces[s.selected].id;s.workspaces.splice(at,1);s.selected=selectedId===w.id?Math.min(at,s.workspaces.length-1):s.workspaces.findIndex(x=>x.id===selectedId);if(core.valid_workspace(s.selected,s.workspaces.length)!==1)fail('INVALID_INPUT','Invalid workspace selection.');for(let i=history.length-1;i>=0;i--)if(history[i].workspaceId===w.id)history.splice(i,1);break;}
    case'adapter.register':{if(s.agents.length>=64)fail('INVALID_INPUT','Adapter limit reached.');const adapterId=makeId(s);s.agents.push({id:adapterId,name:change.name.trim(),kind:change.adapterKind.trim(),connected:false});return {adapterId};}
    case'adapter.remove':{const at=s.agents.findIndex(a=>a.id===change.adapterId);if(at<0)fail('NOT_AUTHORIZED','Adapter not available.');s.agents.splice(at,1);break;}
    case'mission.discard':{const at=w.missions.findIndex(m=>m.id===change.missionId);if(at<0)fail('NOT_AUTHORIZED','Mission not available in workspace.');const nextId=w.missions[at+1]?.id??null,mission=w.missions.splice(at,1)[0],undoId=makeId(s);if(history.some(u=>u.id===undoId))fail('UNAVAILABLE','Could not allocate undo ID.');history.unshift({id:undoId,kind:'mission',workspaceId:w.id,mission,nextId,index:at});history.splice(20);return {undoId};}
    case'mission.restore':{const i=history.findIndex(u=>u.kind==='mission'&&u.id===change.undoId&&u.workspaceId===w.id);if(i<0)fail('NOT_AUTHORIZED','Undo not available in workspace.');const u=history[i];if(w.missions.length>=1000||s.workspaces.some(x=>x.missions.some(m=>m.id===u.mission.id)))fail('CONFLICT','Cannot restore mission.');const at=w.missions.findIndex(m=>m.id===u.nextId);w.missions.splice(at<0?Math.min(u.index,w.missions.length):at,0,{...u.mission,status:'draft'});history.splice(i,1);break;}
    case'mission.transition':{const mission=w.missions.find(m=>m.id===change.missionId);if(!mission)fail('NOT_AUTHORIZED','Mission not available in workspace.');if(!mission.requestedCapabilities.length||mission.requestedCapabilities.some(c=>!LOCAL_DRAFT_CAPS.has(c)))fail('INVALID_INPUT','Mission must have read-only requested capabilities.');const n=core.mission_next(missionStatuses.indexOf(mission.status),change.action==='review-local'?0:1);if(![1,2].includes(n))fail('INVALID_INPUT','Invalid mission transition.');mission.status=missionStatuses[n];break;}
    case'task.create':if(w.tasks.length>=1000)fail('INVALID_INPUT','Task limit reached.');w.tasks.unshift({id:makeId(s),title:change.title.trim(),status:0});break;
    case'task.transition':{const task=w.tasks.find(t=>t.id===change.taskId);if(!task)fail('NOT_AUTHORIZED','Task not available in workspace.');const n=core.task_next(task.status,change.action==='advance'?1:0);if(![0,1,2].includes(n))fail('INVALID_INPUT','Invalid task transition.');task.status=n;break;}
    case'task.rename':{const task=w.tasks.find(t=>t.id===change.taskId);if(!task)fail('NOT_AUTHORIZED','Task not available in workspace.');task.title=change.title.trim();break;}
    case'task.delete':{const at=w.tasks.findIndex(t=>t.id===change.taskId);if(at<0)fail('NOT_AUTHORIZED','Task not available in workspace.');const nextId=w.tasks[at+1]?.id??null,task=w.tasks.splice(at,1)[0],undoId=_id();if(history.some(u=>u.id===undoId))fail('UNAVAILABLE','Could not allocate undo ID.');history.unshift({id:undoId,kind:'task',workspaceId:w.id,task,nextId,index:at});history.splice(20);return {undoId};}
    case'task.restore':{const i=history.findIndex(u=>u.kind==='task'&&u.id===change.undoId&&u.workspaceId===w.id);if(i<0)fail('NOT_AUTHORIZED','Undo not available in workspace.');const u=history[i];if(w.tasks.length>=1000||s.workspaces.some(x=>x.tasks.some(t=>t.id===u.task.id)))fail('CONFLICT','Cannot restore task.');const at=w.tasks.findIndex(t=>t.id===u.nextId);w.tasks.splice(at<0?Math.min(u.index,w.tasks.length):at,0,u.task);history.splice(i,1);break;}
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
