// N0 wire format. Data only: no trusted principal, grant or host paths can be supplied.
export const PROTOCOL=Object.freeze({major:1,minor:0});
export const MAX_REQUEST_BYTES=64*1024;
export const MAX_NOTE_REQUEST_BYTES=640*1024;
export const MAX_NOTE_UNITS=100000;
export const CAPABILITIES=Object.freeze(['workspace.notes.read','workspace.tasks.read','workspace.tasks.write','files.selected.read','files.selected.write','app.launch.selected','browser.public.navigate','browser.public.read','agent.status.read','agent.mission.dispatch']);
export const ERROR_CODES=Object.freeze(['UNSUPPORTED','NOT_AUTHORIZED','REVIEW_REQUIRED','EXPIRED','CANCELLED','CONFLICT','RATE_LIMITED','INVALID_INPUT','UNAVAILABLE']);
export class HostError extends Error{constructor(code,message){super(message);this.name='HostError';this.code=code}}
export const invalid=(message='Invalid request.')=>{throw new HostError('INVALID_INPUT',message)};
export const record=(v,keys)=>{if(v===null||typeof v!=='object'||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype)invalid();const actual=Object.keys(v);if(actual.length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))invalid();return v};
const reserved=new Set(['__proto__','prototype',...Object.getOwnPropertyNames(Object.prototype)]);
export const identifier=v=>typeof v==='string'&&/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,79}$/.test(v)&&!reserved.has(v);
export const id=v=>{if(!identifier(v))invalid('Invalid opaque ID.');return v};
export const string=(v,max,{empty=false}={})=>{if(typeof v!=='string'||v.length>max||!v.isWellFormed()||(!empty&&!v.trim()))invalid('Invalid text.');return v};
export const integer=(v,max=Number.MAX_SAFE_INTEGER)=>{if(!Number.isSafeInteger(v)||v<0||v>max)invalid('Invalid integer.');return v};
export const one=(v,values)=>{if(!values.includes(v))invalid('Unsupported value.');return v};
const capabilities=v=>{if(!Array.isArray(v)||v.length<1||v.length>CAPABILITIES.length||new Set(v).size!==v.length||v.some(c=>!CAPABILITIES.includes(c)))invalid('Unknown or repeated capability.');return v};
const empty=p=>record(p,[]);
const NOTE_BODY_MUTATIONS=new Set(['note.replace','note.create','note.update']);
function mutation(m){if(!m||typeof m!=='object')invalid();switch(m.kind){
 case'workspace.create':case'workspace.rename':record(m,['kind','title']);string(m.title,120);break;
 case'workspace.select':case'workspace.delete':record(m,['kind']);break;
 case'adapter.register':record(m,['kind','name','adapterKind']);string(m.name,120);string(m.adapterKind,120);break;
 case'adapter.remove':record(m,['kind','adapterId']);id(m.adapterId);break;
 case'mission.discard':record(m,['kind','missionId']);id(m.missionId);break;
 case'mission.restore':record(m,['kind','undoId']);id(m.undoId);break;
 case'mission.transition':record(m,['kind','missionId','action']);id(m.missionId);one(m.action,['review-local','queue-local']);break;
 case'task.create':record(m,['kind','title']);string(m.title,120);break;
 case'task.transition':record(m,['kind','taskId','action']);id(m.taskId);one(m.action,['advance','reset']);break;
 case'task.rename':record(m,['kind','taskId','title']);id(m.taskId);string(m.title,120);break;
 case'task.delete':record(m,['kind','taskId']);id(m.taskId);break;
 case'task.restore':record(m,['kind','undoId']);id(m.undoId);break;
 case'note.replace':case'note.create':record(m,['kind','body']);string(m.body,MAX_NOTE_UNITS,{empty:true});break;
 case'note.update':record(m,['kind','noteId','body']);id(m.noteId);string(m.body,MAX_NOTE_UNITS,{empty:true});break;
 case'note.delete':record(m,['kind','noteId']);id(m.noteId);break;
 default:invalid('Unknown mutation.');
}return m}
const validators=new Map(Object.entries({
 info:empty,workspaceList:empty,stateRead:empty,stateExport:empty,
 stateCommit:p=>{record(p,['workspaceId','expectedRevision','change']);id(p.workspaceId);integer(p.expectedRevision);mutation(p.change)},
 pickResource:p=>{record(p,['intent']);one(p.intent,['read','write'])},
 launchApp:p=>{record(p,['appId']);id(p.appId)},
 draftMission:p=>{record(p,['workspaceId','expectedRevision','title','adapterId','capabilities']);id(p.workspaceId);integer(p.expectedRevision);string(p.title,2000);id(p.adapterId);capabilities(p.capabilities)},
 requestReview:p=>{record(p,['workspaceId','missionId','expectedRevision']);id(p.workspaceId);id(p.missionId);integer(p.expectedRevision)},
 decideReview:p=>{record(p,['reviewId','decision']);id(p.reviewId);one(p.decision,['allow-once','deny'])},
 cancelOperation:p=>{record(p,['operationId']);id(p.operationId)},operationStatus:p=>{record(p,['operationId']);id(p.operationId)}
}));
export const METHODS=Object.freeze([...validators.keys()]);
// Parse once, then scan only structural tokens and strings. JSON.parse establishes syntax;
// the scan rejects keys that would be silently overwritten, even with escaped spelling.
export function strictJson(raw,max){
 if(typeof raw!=='string'||raw.length>max||new TextEncoder().encode(raw).byteLength>max)invalid('JSON exceeds size limit.');
 let value;try{value=JSON.parse(raw)}catch{invalid('Malformed JSON.');}
 const tokens=/"(?:[^"\\]|\\[\s\S])*"|[{}\[\]]/g,stack=[];let m;
 while((m=tokens.exec(raw))){const t=m[0];if(t==='{'||t==='['){stack.push(t==='{'?new Set():null);if(stack.length>32)invalid('JSON nesting limit exceeded.');}else if(t==='}'||t===']')stack.pop();else if(stack.at(-1) instanceof Set){let i=tokens.lastIndex;while(/\s/.test(raw[i]??''))i++;if(raw[i]===':'){const k=JSON.parse(t),keys=stack.at(-1);if(keys.has(k))invalid('Duplicate JSON key.');keys.add(k)}}}
 return value;
}
export function parseRequest(raw){const r=strictJson(raw,MAX_NOTE_REQUEST_BYTES);
 record(r,['protocol','requestId','method','params']);record(r.protocol,['major','minor']);integer(r.protocol.major);integer(r.protocol.minor);if(r.protocol.major!==PROTOCOL.major||r.protocol.minor!==PROTOCOL.minor)throw new HostError('UNSUPPORTED','Protocol version unsupported.');id(r.requestId);
 const check=validators.get(r.method);if(!check)throw new HostError('UNSUPPORTED','Unknown method.');check(r.params);
 if(!(r.method==='stateCommit'&&NOTE_BODY_MUTATIONS.has(r.params.change.kind))&&new TextEncoder().encode(raw).byteLength>MAX_REQUEST_BYTES)invalid('JSON exceeds size limit.');
 return r;
}
