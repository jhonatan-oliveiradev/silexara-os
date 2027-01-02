// Preview archives are never a source of native authority. Only content is migrated.
import {record,id,string,integer,invalid,strictJson} from './protocol.mjs';
export const MAX_BACKUP_BYTES=16*1024*1024;
const list=(v,max,min=0)=>{if(!Array.isArray(v)||v.length<min||v.length>max)invalid('Invalid collection.');return v};
export function importPreview(raw){
 const b=strictJson(raw,MAX_BACKUP_BYTES);
 record(b,['version','selected','workspaces','agents']);if(b.version!==1&&b.version!==2)invalid('Unsupported backup schema.');list(b.workspaces,64,1);integer(b.selected,b.workspaces.length-1);list(b.agents,64);
 const seen=new Set(),warnings=[];let stripped=0,reset=0;
 const unique=v=>{id(v);if(!/^[a-zA-Z0-9_-]+$/.test(v)||seen.has(v))invalid('Duplicate or invalid backup ID.');seen.add(v);return v};
 const workspaces=b.workspaces.map(w=>{
  record(w,b.version===1?['id','title','note','tasks','missions']:['id','title','note','notes','tasks','missions']);unique(w.id);string(w.title,120);string(w.note,100000,{empty:true});
  const tasks=list(w.tasks,1000).map(t=>{record(t,['id','title','status']);return{id:unique(t.id),title:string(t.title,120),status:integer(t.status,2)}});
  const notes=b.version===1?[]:list(w.notes,500).map(n=>{record(n,['id','body','updated']);return{id:unique(n.id),body:string(n.body,100000,{empty:true}),updated:integer(n.updated,8640000000000000)}});
  const missions=list(w.missions,1000).map(m=>{record(m,['id','title','provider','status','scope','granted']);unique(m.id);string(m.title,2000);string(m.provider,120);integer(m.status,2);integer(m.scope,15);integer(m.granted,15);if(!m.scope||(m.scope&m.granted)!==m.scope)invalid('Invalid legacy mission scope.');if(m.scope&12)stripped++;if(m.status!==0)reset++;return{id:m.id,title:m.title,adapterLabel:m.provider,requestedCapabilities:[...(m.scope&1?['workspace.notes.read']:[]),...(m.scope&2?['workspace.tasks.read']:[])],status:'draft'}});
  return{id:w.id,title:w.title,note:w.note,notes,tasks,missions};
 });
 const agents=b.agents.map(a=>{record(a,['id','name','kind','scope']);integer(a.scope,15);return{id:unique(a.id),name:string(a.name,120),kind:string(a.kind,120),connected:false}});
 if(stripped)warnings.push(`${stripped} mission(s) had legacy workspace/shell scopes removed; review required.`);if(reset)warnings.push(`${reset} previously reviewed/queued mission(s) reset to draft.`);if(agents.length)warnings.push('Imported agent registrations are unconnected metadata; no grants restored.');
 return {state:{version:1,revision:0,selected:b.selected,workspaces,agents},warnings};
}
