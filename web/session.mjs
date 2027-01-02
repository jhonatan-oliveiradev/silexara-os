// Preferences, window layouts and notices. Kept apart from workspace data and left out of backups.
import {sanitizeLayout} from './windows.mjs';
import {safeId} from './state.mjs';
export const KEYS={state:'silexara:state:v2',legacyState:'personal-os-preview:v1',recovery:'silexara:state:recovery',prefs:'silexara:prefs:v1',legacyTheme:'silexara:appearance:v1',session:'silexara:session:v1'};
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
export function readSession(raw){
 const s=parse(raw)??{},layouts=noLayouts();
 if(s.layouts&&typeof s.layouts==='object')for(const[id,l]of Object.entries(s.layouts).slice(0,64))if(/^[\w-]{1,80}$/.test(id))layouts[safeId(id)]=sanitizeLayout(l);
 const notices=(Array.isArray(s.notices)?s.notices:[]).filter(n=>n&&text(n.id,80)&&TONES.includes(n.tone)&&text(n.title,200)&&text(n.body,2400)&&Number.isFinite(n.at)).slice(0,20).map(n=>({id:n.id,tone:n.tone,title:n.title,body:n.body,at:n.at,read:n.read===true,...(readUndo(n.undo)?{undo:{...n.undo,space:safeId(n.undo.space)}}:{}),...(n.action&&text(n.action.label,40)&&text(n.action.command,80)?{action:{label:n.action.label,command:n.action.command}}:{})}));
 return{layouts,notices};
}
export const addNotice=(list,n)=>[n,...list].slice(0,20);
