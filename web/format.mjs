const pad=n=>String(n).padStart(2,'0');
const fmt=(d,o)=>d.toLocaleDateString('en-GB',o);
export const clock=d=>`${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const longDate=d=>`${fmt(d,{weekday:'long'})}, ${d.getDate()} ${fmt(d,{month:'long'})}`;
export const greeting=d=>d.getHours()<12?'Good morning.':d.getHours()<18?'Good afternoon.':'Good evening.';
const day=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();
export function when(at,now){const d=new Date(at),days=Math.round((day(now)-day(d))/864e5);return days<=0?clock(d):days===1?'Yesterday':`${d.getDate()} ${fmt(d,{month:'short'})}${d.getFullYear()===now.getFullYear()?'':' '+d.getFullYear()}`}
export const savedAt=(at,now)=>{const w=when(at,now);return /^\d\d:/.test(w)?'at '+w:w==='Yesterday'?'yesterday':'on '+w};
const WORDS=['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'];
export const openTasks=(n,space)=>n===0?`No open tasks in ${space}.`:`${WORDS[n]??n} ${n===1?'task is':'tasks are'} open in ${space}.`;
export const plural=(n,one,many=one+'s')=>`${n} ${n===1?one:many}`;
