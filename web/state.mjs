const id=()=>globalThis.crypto.randomUUID();
const fail=msg=>{throw new Error(msg)};
const str=(v,max)=>typeof v==='string'&&v.length<=max;
const name=v=>str(v,120)&&v.trim().length>0;
const isId=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(v);
const bounded=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
const w=(title)=>({id:id(),title,tasks:[],note:'',missions:[]});
export const fresh=()=>({version:1,selected:0,workspaces:[w('My workspace')],agents:[]});
export function validate(s){
 if(!s||s.version!==1||!Array.isArray(s.workspaces)||s.workspaces.length<1||s.workspaces.length>64||!bounded(s.selected,s.workspaces.length-1)||!Array.isArray(s.agents)||s.agents.length>64)fail('Unsupported or invalid workspace backup.');
 let ids=new Set(); const unique=x=>{if(!isId(x)||ids.has(x))fail('Duplicate or invalid ID.');ids.add(x)};
 const out={version:1,selected:s.selected,workspaces:s.workspaces.map(v=>{
  if(!v||!name(v.title)||!str(v.note,100000)||!Array.isArray(v.tasks)||v.tasks.length>1000||!Array.isArray(v.missions)||v.missions.length>1000)fail('Invalid workspace.');
  unique(v.id);
  return {id:v.id,title:v.title,note:v.note,tasks:v.tasks.map(t=>{if(!t||!name(t.title)||!bounded(t.status,2))fail('Invalid task.');unique(t.id);return{id:t.id,title:t.title,status:t.status}}),missions:v.missions.map(m=>{if(!m||!str(m.title,2000)||!m.title.trim()||!name(m.provider)||!bounded(m.status,2)||!bounded(m.scope,15)||m.scope===0||!bounded(m.granted,15)||(m.granted&m.scope)!==m.scope)fail('Invalid mission.');unique(m.id);return{id:m.id,title:m.title,provider:m.provider,status:m.status,scope:m.scope,granted:m.granted}})}
 }),agents:s.agents.map(v=>{if(!v||!name(v.name)||!name(v.kind)||!bounded(v.scope,15))fail('Invalid agent.');unique(v.id);return{id:v.id,name:v.name,kind:v.kind,scope:v.scope}})};
 return out;
}
const active=s=>s.workspaces[s.selected];
export function newWorkspace(s,title){if(!name(title)||s.workspaces.length>=64)fail('Enter a workspace name (up to 120 characters).');s.workspaces.push(w(title.trim()));s.selected=s.workspaces.length-1}
export function changeWorkspace(s,index,c){if(!Number.isInteger(index)||!c.valid_workspace(index,s.workspaces.length))fail('Invalid workspace.');s.selected=index}
export function createTask(s,title){if(!name(title)||active(s).tasks.length>=1000)fail('Enter a task title.');const t={id:id(),title:title.trim(),status:0};active(s).tasks.push(t);return t}
export function advanceTask(s,id,c,reset=false){const t=active(s).tasks.find(x=>x.id===id);if(!t)fail('Unknown task.');const n=c.task_next(t.status,reset?0:1);if(n===255)fail('Invalid task transition.');t.status=n}
export function saveNote(s,note){if(!str(note,100000))fail('Note too long.');active(s).note=note}
export function createMission(s,title,provider,granted,scope,c){if(!str(title,2000)||!title.trim()||!name(provider)||!bounded(granted,15)||!bounded(scope,15)||!c.can_route(granted,scope)||active(s).missions.length>=1000)fail('Mission scope is not authorized.');const m={id:id(),title:title.trim(),provider,granted,scope,status:0};active(s).missions.push(m);return m}
export function reviewMission(s,id,action,c){const m=active(s).missions.find(x=>x.id===id);if(!m||!c.can_route(m.granted,m.scope))fail('Mission not authorized.');const n=c.mission_next(m.status,action);if(n===255)fail('Review required before queuing.');m.status=n}
export function registerAgent(s,nameValue,kind,scope){if(!name(nameValue)||!name(kind)||!bounded(scope,15)||s.agents.length>=64)fail('Invalid agent.');s.agents.push({id:id(),name:nameValue.trim(),kind:kind.trim(),scope})}
