// Preferences, window layouts and notices. Kept apart from workspace data and left out of backups.
import {sanitizeLayout} from './windows.mjs';
import {idMap,idsOf,inherited,validate} from './state.mjs';
export const KEYS={state:'silexara:state:v2',legacyState:'personal-os-preview:v1',recovery:'silexara:state:recovery',original:'silexara:original',prefs:'silexara:prefs:v1',legacyTheme:'silexara:appearance:v1',session:'silexara:session:v1'};
const parse=raw=>{try{return JSON.parse(raw)}catch{return null}};
const tri=v=>typeof v==='boolean'?v:null;
// null means "follow the system".
export function readPrefs(raw,legacyTheme){const p=parse(raw)??{};const ok=t=>t==='light'||t==='dark'?t:null;return{theme:ok(p.theme)??ok(legacyTheme),transparency:tri(p.transparency),motion:tri(p.motion),singleKeys:p.singleKeys!==false}}
export const resolvePrefs=(p,system)=>({theme:p.theme??(system.dark?'dark':'light'),opaque:p.transparency??system.opaque,reduced:p.motion??system.reduced});
const TONES=['info','success','warning','error'],text=(v,max)=>typeof v==='string'&&v.length>0&&v.length<=max;
// A deleted task or mission travels with its notice until the notice is dismissed. state.mjs checks it again before it goes back.
const readUndo=u=>u&&typeof u==='object'&&['tasks','missions'].includes(u.kind)&&text(u.space,80)&&(u.next===null||text(u.next,80))&&u.item&&typeof u.item==='object';
// Layouts are looked up by workspace ID, so the object that holds them inherits nothing.
export const noLayouts=()=>Object.create(null);
const noticesOf=s=>Array.isArray(s?.notices)?s.notices:[],layoutsOf=s=>s?.layouts&&typeof s.layouts==='object'?Object.entries(s.layouts).slice(0,64):[];
const spacesIn=s=>[...layoutsOf(s).map(([id])=>id),...noticesOf(s).map(n=>n?.undo?.space)];
const idsIn=s=>[...spacesIn(s),...noticesOf(s).flatMap(n=>[n?.undo?.next,n?.undo?.item?.id])];
// Opens state and session with one map. `moved` says that both have to be written again, together.
export function readSaved(rawState,rawSession){
 const s=JSON.parse(rawState),saved=parse(rawSession),own=new Set(idsOf(s)),map=idMap([...own,...idsIn(saved)]);
 // An earlier build replaced the ID in the state only, with a dash added for each ID in its way. Follow it there.
 for(const id of new Set(spacesIn(saved)))if(map.has(id)&&!own.has(id)){let to='id-'+id;while(own.has(to+'-'))to+='-';if(own.has(to))map.set(id,to)}
 const state=validate(s,map),session=readSession(rawSession,map);
 for(const n of session.notices)if(n.undo&&!n.undo.homes)Object.assign(n.undo,homesOf(state,n.undo));
 return{state,session,moved:map.size>0}}
// `homes` lists the workspaces that a deleted item can belong to. A new Undo knows its own. One from the earlier build that replaced IDs
// in the state only may name the workspace next to it. The item that came after it settles that, and otherwise the person is asked.
function homesOf(state,undo){
 const own={homes:[undo.space]};if(!undo.space.startsWith('id-')||!inherited(undo.space.slice(3)))return own;
 const near=state.workspaces.filter(w=>w.id.startsWith(undo.space)&&/^-*$/.test(w.id.slice(undo.space.length))),home=undo.next&&near.find(w=>w[undo.kind].some(x=>x.id===undo.next));
 return home?{space:home.id,homes:[home.id]}:near.some(w=>w.id!==undo.space)?{homes:near.map(w=>w.id)}:own}
export function readSession(raw,map=idMap(idsIn(parse(raw)))){
 const s=parse(raw)??{},layouts=noLayouts(),to=id=>map.get(id)??id;
 for(const[id,l]of layoutsOf(s))if(/^[\w-]{1,80}$/.test(id))layouts[to(id)]=sanitizeLayout(l);
 const notices=noticesOf(s).filter(n=>n&&text(n.id,80)&&TONES.includes(n.tone)&&text(n.title,200)&&text(n.body,2400)&&Number.isFinite(n.at)).slice(0,20).map(n=>({id:n.id,tone:n.tone,title:n.title,body:n.body,at:n.at,read:n.read===true,...(readUndo(n.undo)?{undo:{...(({homes,...rest})=>Array.isArray(homes)&&homes.length&&homes.every(x=>text(x,80))?{...rest,homes:homes.slice(0,64).map(to)}:rest)(n.undo),space:to(n.undo.space),next:to(n.undo.next),item:{...n.undo.item,id:to(n.undo.item.id)}}}:{}),...(n.action&&text(n.action.label,40)&&text(n.action.command,80)?{action:{label:n.action.label,command:n.action.command}}:{})}));
 return{layouts,notices};
}
// What opens first, read without checking the data, so that a slow start can show its shape. Returns null when there is nothing saved.
export function peek(rawState,rawSession){
 if(!rawState)return null;const s=parse(rawState),id=s?.workspaces?.[s.selected]?.id,own=layoutsOf(parse(rawSession)).find(([k])=>k===id);return sanitizeLayout(own?.[1])}
export const addNotice=(list,n)=>[n,...list].slice(0,20);
