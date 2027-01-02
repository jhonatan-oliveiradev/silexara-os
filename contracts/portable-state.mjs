// Versioned, data-only snapshots. This is not an approval or execution format.
import {record,id,string,integer,one,invalid,strictJson} from './protocol.mjs';
import {MAX_BACKUP_BYTES} from './import-preview.mjs';
const encoder=new TextEncoder();
const LOCAL_CAPS=['workspace.notes.read','workspace.tasks.read'];
const statuses=['draft','reviewed-local','queued-local'];
const list=(v,max,min=0)=>{
 if(!Array.isArray(v)||v.length<min||v.length>max)invalid('Invalid collection.');
 return v;
};
export function parseLocalState(raw){
 const s=strictJson(raw,MAX_BACKUP_BYTES);
 record(s,['version','revision','selected','workspaces','agents']);
 one(s.version,[1]);integer(s.revision);list(s.workspaces,64,1);integer(s.selected,s.workspaces.length-1);list(s.agents,64);
 const seen=new Set();
 const unique=v=>{id(v);if(seen.has(v))invalid('Duplicate state ID.');seen.add(v);};
 for(const w of s.workspaces){
  record(w,['id','title','note','notes','tasks','missions']);unique(w.id);string(w.title,120);string(w.note,100000,{empty:true});
  for(const t of list(w.tasks,1000)){record(t,['id','title','status']);unique(t.id);string(t.title,120);integer(t.status,2);}
  for(const n of list(w.notes,500)){record(n,['id','body','updated']);unique(n.id);string(n.body,100000,{empty:true});integer(n.updated,8640000000000000);}
  for(const m of list(w.missions,1000)){
   record(m,['id','title','adapterLabel','requestedCapabilities','status']);unique(m.id);string(m.title,2000);string(m.adapterLabel,120);
   const caps=list(m.requestedCapabilities,2);if(caps.some(c=>!LOCAL_CAPS.includes(c))||new Set(caps).size!==caps.length)invalid('Invalid local mission capabilities.');
   one(m.status,statuses);if(!caps.length&&m.status!=='draft')invalid('A reviewed mission must have a local capability.');
  }
 }
 for(const a of s.agents){record(a,['id','name','kind','connected']);unique(a.id);string(a.name,120);string(a.kind,120);one(a.connected,[false]);}
 return s;
}
function resetForPortability(s){
 s.revision=0;
 for(const w of s.workspaces)for(const m of w.missions)m.status='draft';
 return s;
}
export function exportPortable(state){
 const s=resetForPortability(parseLocalState(JSON.stringify(state)));
 const archive=JSON.stringify({format:'silexara-local',version:1,state:s});
 if(encoder.encode(archive).byteLength>MAX_BACKUP_BYTES+128)invalid('Archive exceeds size limit.');
 return archive;
}
export function importPortable(raw){
 const envelope=strictJson(raw,MAX_BACKUP_BYTES+128);
 record(envelope,['format','version','state']);one(envelope.format,['silexara-local']);one(envelope.version,[1]);
 return resetForPortability(parseLocalState(JSON.stringify(envelope.state)));
}
