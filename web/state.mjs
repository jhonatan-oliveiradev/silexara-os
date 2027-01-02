const id=()=>globalThis.crypto.randomUUID();
const fail=msg=>{throw new Error(msg)};
const str=(v,max)=>typeof v==='string'&&v.length<=max;
const name=v=>str(v,120)&&v.trim().length>0;
const isId=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(v);
const bounded=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
// Names that every object inherits, such as constructor, must never be an ID: one day something looks them up.
// One map for everything that is opened together: state, layouts and Undo. A new ID never meets one that is already there.
export const inherited=v=>v in Object.prototype||v==='prototype';
export function idMap(ids){
 const given=new Set(ids),map=new Map();
 for(const v of given)if(typeof v==='string'&&inherited(v)){let to='id-'+v;for(let n=2;given.has(to);n++)to=`id-${v}-${n}`;map.set(v,to)}
 return map}
export const idsOf=s=>(Array.isArray(s?.workspaces)?s.workspaces:[]).flatMap(v=>[v,v?.tasks,v?.notes,v?.missions].flat()).concat(s?.agents).map(x=>x?.id);
// One size rule. Size is the UTF-8 length of the exported file. Editing may not grow it past `state`.
// Import takes more, so that every backup comes back, also one from before this rule: browsers keep about 5 Mi UTF-16 units, at most 3 bytes each.
export const LIMITS={state:4_000_000,file:16_000_000};
export const backup=s=>JSON.stringify(s,null,2);
export const bytes=text=>new TextEncoder().encode(text).length;
const FULL='Your data has reached 4 MB. Delete something to make room.';
// Any workspace can be selected later, so the widest position counts.
const size=s=>bytes(backup({...s,selected:s.workspaces.length-1}));
// Every edit that can add bytes goes through here. The whole result is measured, with everything the edit changes, and then kept or taken back.
// Data that is over the limit from before can still change as long as it does not grow.
function change(s,target,values){
 const old=Object.fromEntries(Object.keys(values).map(k=>[k,target[k]]));Object.assign(target,values);const now=size(s);if(now<=LIMITS.state)return;
 Object.assign(target,old);if(now>size(s))fail(FULL);Object.assign(target,values)}
// Schema 2 adds several notes per workspace. `note` stays as the scratchpad, so schema 1 data loses nothing.
export const SCHEMA=2;
const w=(title)=>({id:id(),title,tasks:[],note:'',notes:[],missions:[]});
export const fresh=(title='Personal')=>({version:SCHEMA,selected:0,workspaces:[w(name(title)?title.trim():'Personal')],agents:[]});
export function validate(s,map=idMap(idsOf(s))){
 if(Number.isInteger(s?.version)&&s.version>SCHEMA)fail('This data was saved by a newer version of SILEXARA.');
 if(!s||(s.version!==1&&s.version!==SCHEMA)||!Array.isArray(s.workspaces)||s.workspaces.length<1||s.workspaces.length>64||!bounded(s.selected,s.workspaces.length-1)||!Array.isArray(s.agents)||s.agents.length>64)fail('Unsupported or invalid workspace backup.');
 const ids=new Set();
 const unique=x=>{if(!isId(x)||ids.has(x))fail('Duplicate or invalid ID.');ids.add(x);return map.get(x)??x};
 const out={version:SCHEMA,selected:s.selected,workspaces:s.workspaces.map(v=>{
  if(!v||!name(v.title)||!str(v.note,100000)||!Array.isArray(v.tasks)||v.tasks.length>1000||!Array.isArray(v.missions)||v.missions.length>1000)fail('Invalid workspace.');
  const notes=s.version===1?[]:v.notes;
  if(!Array.isArray(notes)||notes.length>500)fail('Invalid workspace.');
  return {id:unique(v.id),title:v.title,note:v.note,notes:notes.map(n=>{if(!n||!str(n.body,100000)||!bounded(n.updated,8640000000000000))fail('Invalid note.');return{id:unique(n.id),body:n.body,updated:n.updated}}),tasks:v.tasks.map(t=>{if(!t||!name(t.title)||!bounded(t.status,2))fail('Invalid task.');return{id:unique(t.id),title:t.title,status:t.status}}),missions:v.missions.map(m=>{if(!m||!str(m.title,2000)||!m.title.trim()||!name(m.provider)||!bounded(m.status,2)||!bounded(m.scope,15)||m.scope===0||!bounded(m.granted,15)||(m.granted&m.scope)!==m.scope)fail('Invalid mission.');return{id:unique(m.id),title:m.title,provider:m.provider,status:m.status,scope:m.scope,granted:m.granted}})}
 }),agents:s.agents.map(v=>{if(!v||!name(v.name)||!name(v.kind)||!bounded(v.scope,15))fail('Invalid agent.');return{id:unique(v.id),name:v.name,kind:v.kind,scope:v.scope}})};
 return out;
}
const active=s=>s.workspaces[s.selected];
export function newWorkspace(s,title){if(!name(title))fail('Enter a workspace name (up to 120 characters).');if(s.workspaces.length>=64)fail('There are already 64 workspaces. Delete one first.');change(s,s,{workspaces:[...s.workspaces,w(title.trim())],selected:s.workspaces.length})}
export function changeWorkspace(s,index,c){if(!Number.isInteger(index)||!c.valid_workspace(index,s.workspaces.length))fail('Invalid workspace.');s.selected=index}
export function createTask(s,title){if(!name(title))fail('Enter a task title.');if(active(s).tasks.length>=1000)fail('This workspace already has 1,000 tasks. Delete one first.');const v=active(s),t={id:id(),title:title.trim(),status:0};change(s,v,{tasks:[t,...v.tasks]});return t}
export function advanceTask(s,id,c,reset=false){const t=active(s).tasks.find(x=>x.id===id);if(!t)fail('Unknown task.');const n=c.task_next(t.status,reset?0:1);if(n===255)fail('Invalid task transition.');t.status=n}
export function saveNote(s,note){if(!str(note,100000))fail('Note too long.');change(s,active(s),{note})}
export function createMission(s,title,provider,granted,scope,c){if(!str(title,2000)||!title.trim()||!name(provider)||!bounded(granted,15)||!bounded(scope,15)||!c.can_route(granted,scope))fail('Mission scope is not authorized.');if(active(s).missions.length>=1000)fail('This workspace already has 1,000 missions. Discard one first.');const v=active(s),m={id:id(),title:title.trim(),provider,granted,scope,status:0};change(s,v,{missions:[...v.missions,m]});return m}
export function reviewMission(s,id,action,c){const m=active(s).missions.find(x=>x.id===id);if(!m||!c.can_route(m.granted,m.scope))fail('Mission not authorized.');const n=c.mission_next(m.status,action);if(n===255)fail('Review required before queuing.');m.status=n}
export function registerAgent(s,nameValue,kind,scope){if(!name(nameValue)||!name(kind)||!bounded(scope,15))fail('Invalid agent.');if(s.agents.length>=64)fail('There are already 64 agents.');change(s,s,{agents:[...s.agents,{id:id(),name:nameValue.trim(),kind:kind.trim(),scope}]})}

export function createNote(s,now,body=''){const a=active(s);if(a.notes.length>=500)fail('This workspace already has 500 notes. Delete one first.');if(!str(body,100000))fail('Note too long.');const n={id:id(),body,updated:now};change(s,a,{notes:[n,...a.notes]});return n}
export function updateNote(s,id,body,now){const n=active(s).notes.find(x=>x.id===id);if(!n)fail('Unknown note.');if(!str(body,100000))fail('Note too long.');change(s,n,{body,updated:now})}
export function deleteNote(s,id){const list=active(s).notes,i=list.findIndex(x=>x.id===id);if(i<0)fail('Unknown note.');list.splice(i,1);return (list[i]??list[i-1])?.id??null}
// Access is chosen while a mission is a draft. The Blood core refuses anything the agent was not granted.
export function setMissionScope(s,id,scope,c){const m=active(s).missions.find(x=>x.id===id);if(!m)fail('Unknown mission.');if(m.status!==0)fail('Access can only change while the mission is a draft.');if(!bounded(scope,15)||!c.can_route(m.granted,scope))fail('Allow at least one source that the agent may read.');change(s,m,{scope})}

export function renameTask(s,id,title){const t=active(s).tasks.find(x=>x.id===id);if(!t)fail('Unknown task.');if(!name(title))fail('Enter a title to save the task.');change(s,t,{title:title.trim()})}
export function renameWorkspace(s,id,title){const v=s.workspaces.find(x=>x.id===id);if(!v)fail('Unknown workspace.');if(!name(title))fail('Enter a name to save the workspace.');change(s,v,{title:title.trim()})}
// Removes a workspace and everything in it. The next one opens if it was the current one. The last one always stays.
export function deleteWorkspace(s,id,c){
 const i=s.workspaces.findIndex(x=>x.id===id);if(i<0)fail('Unknown workspace.');if(s.workspaces.length<2)fail('The only workspace cannot be deleted.');
 const left=s.workspaces.length-1,next=i<s.selected?s.selected-1:Math.min(s.selected,left-1);if(!c.valid_workspace(next,left))fail('Invalid workspace.');
 s.workspaces.splice(i,1);s.selected=next}
// Taking out a task or a mission returns all that is needed to put it back: the item, its workspace, its position and the item after it.
const take=(kind,missing)=>(s,id)=>{const v=active(s),list=v[kind],i=list.findIndex(x=>x.id===id);if(i<0)fail(missing);const[item]=list.splice(i,1);return{kind,space:v.id,next:list[i]?.id??null,index:i,item}};
export const deleteTask=take('tasks','Unknown task.');
export const discardMission=take('missions','Unknown mission.');
// Puts it back where it was. The whole state is checked first, because an undo can come from saved session data.
export function restore(s,undo){
 const at=s.workspaces.findIndex(x=>x.id===undo?.space);if(at<0||!['tasks','missions'].includes(undo.kind))fail('Its workspace is no longer here.');
 const list=s.workspaces[at][undo.kind],i=list.findIndex(x=>x.id===undo.next),to=i>=0?i:undo.next&&Number.isInteger(undo.index)?Math.min(Math.max(undo.index,0),list.length):list.length,next=[...list.slice(0,to),undo.item,...list.slice(to)];
 change(s,s.workspaces[at],{[undo.kind]:validate({...s,workspaces:s.workspaces.map((v,n)=>n===at?{...v,[undo.kind]:next}:v)}).workspaces[at][undo.kind]});return s.workspaces[at]}
const plain=line=>line.replace(/^#{1,6}\s+/,'').replace(/^[-*]\s+/,'').replace(/[*`]/g,'').trim();
const lines=body=>body.split('\n').map(plain).filter(Boolean);
export const noteTitle=body=>lines(body)[0]?.slice(0,120)||'Untitled note';
export const noteExcerpt=body=>lines(body)[1]?.slice(0,160)||'No more text';
export const counts=space=>({total:space.tasks.length,todo:space.tasks.filter(t=>t.status===0).length,doing:space.tasks.filter(t=>t.status===1).length,done:space.tasks.filter(t=>t.status===2).length,open:space.tasks.filter(t=>t.status<2).length});
