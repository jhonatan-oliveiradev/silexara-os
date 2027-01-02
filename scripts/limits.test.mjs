// Names that every JavaScript object inherits, and one size rule for editing, export and import.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as st from '../web/state.mjs';import {readSession} from '../web/session.mjs';
const {instance}=await WebAssembly.instantiate(fs.readFileSync(new URL('../web/core.wasm',import.meta.url)),{});const c=instance.exports;c.__wasm_call_ctors?.();
const INHERITED=[...Object.getOwnPropertyNames(Object.prototype),'prototype'],copy=x=>JSON.parse(JSON.stringify(x)),utf8=t=>Buffer.byteLength(t);
const withId=id=>({version:2,selected:0,workspaces:[{id,title:'W',note:'kept',tasks:[{id:'t',title:'a',status:1}],notes:[{id:'n',body:'b',updated:1}],missions:[]}],agents:[]});
const long=(s,n,ch='x')=>{s.workspaces[0].notes=Array.from({length:n},(_,i)=>({id:'n'+i,body:ch.repeat(100000),updated:1}));return s};

test('an id with an inherited name is replaced, and nothing else changes',()=>{for(const id of INHERITED){const s=st.validate(withId(id)),w=s.workspaces[0];assert.ok(!(w.id in {})&&w.id!=='prototype',`${id} stayed`);assert.deepEqual({...w,id:0},{...withId(0).workspaces[0]});assert.deepEqual(st.validate(withId(id)),s,'same answer every time');assert.deepEqual(st.validate(copy(s)),s)}});
test('inherited names are replaced in tasks, notes, missions and agents too, without a clash',()=>{const raw={version:2,selected:0,workspaces:[{id:'id-constructor',title:'W',note:'',tasks:[{id:'constructor',title:'t',status:0}],notes:[{id:'toString',body:'',updated:1}],missions:[{id:'valueOf',title:'m',provider:'p',status:0,scope:1,granted:1}]}],agents:[{id:'hasOwnProperty',name:'n',kind:'k',scope:1}]},s=st.validate(raw),w=s.workspaces[0],ids=[w,...w.tasks,...w.notes,...w.missions,...s.agents].map(x=>x.id);assert.equal(w.id,'id-constructor');assert.equal(new Set(ids).size,5);assert.ok(ids.every(x=>!(x in {})),ids.join());assert.throws(()=>st.validate({...raw,agents:[raw.agents[0],raw.agents[0]]}),/ID/)});
test('a JSON backup with __proto__ as id or as a key is safe',()=>{const s=st.validate(JSON.parse('{"version":2,"selected":0,"__proto__":{"polluted":1},"workspaces":[{"id":"__proto__","title":"W","note":"","tasks":[],"notes":[],"missions":[]}],"agents":[]}'));assert.equal(s.polluted,undefined);assert.equal({}.polluted,undefined);assert.notEqual(s.workspaces[0].id,'__proto__')});
test('layouts have no inherited entries and survive a round trip',()=>{for(const raw of[null,'nope','{}','{"layouts":{}}','{"layouts":[]}'])for(const id of INHERITED)assert.equal(readSession(raw).layouts[id],undefined,`${raw} ${id}`);const s=readSession('{"layouts":{"__proto__":{"view":"more","windows":[]},"w1":{"view":"more","windows":[]}}}');assert.equal(s.layouts.w1.view,'more');assert.equal(readSession(JSON.stringify(s)).layouts.w1.view,'more');assert.equal({}.view,undefined)});
test('layout and undo follow a workspace whose id was replaced',()=>{const id=st.validate(withId('constructor')).workspaces[0].id,s=readSession('{"layouts":{"constructor":{"view":"more","windows":[]}},"notices":[{"id":"1","tone":"info","title":"t","body":"b","at":1,"undo":{"kind":"tasks","space":"constructor","next":null,"item":{"id":"x","title":"y","status":0}}}]}');assert.equal(s.layouts[id]?.view,'more');assert.equal(s.notices[0].undo.space,id)});

test('41 notes of 100,000 characters cannot be reached by editing',()=>{const s=st.fresh();assert.throws(()=>{for(let i=0;i<41;i++)st.createNote(s,1,'x'.repeat(100000))},/4 MB/);assert.ok(s.workspaces[0].notes.length>=39);assert.ok(utf8(JSON.stringify(s,null,2))<=4_000_000);assert.deepEqual(st.validate(copy(s)),s)});
test('the limit counts UTF-8 bytes of the exported file, to the byte',()=>{for(const ch of['x','é','字','😀','\u0001','\ud800']){
 const s=long(st.fresh(),0);while(true){try{st.createNote(s,1,ch.repeat(100000/ch.length))}catch{break}}
 const left=4_000_000-utf8(JSON.stringify(s,null,2));assert.ok(left>=0);const scratch='y'.repeat(Math.min(left,100000));
 if(left<=100000){st.saveNote(s,scratch);assert.equal(utf8(st.backup(s)),4_000_000,ch);const before=copy(s);assert.throws(()=>st.saveNote(s,scratch+'y'),/4 MB/);assert.deepEqual(s,before)}
 assert.equal(st.bytes(st.backup(s)),utf8(JSON.stringify(s,null,2)));assert.ok(st.bytes(st.backup(s))<=st.LIMITS.file);assert.deepEqual(st.validate(JSON.parse(st.backup(s))),s)}});
test('at the limit every addition is refused whole, and making room works',()=>{
 const s=st.fresh();st.createTask(s,'a');const a=s.workspaces[0].tasks[0];st.registerAgent(s,'n','k',3);const gone=st.deleteTask(s,a.id);st.createTask(s,'b');const b=s.workspaces[0].tasks[0];
 long(s,39);for(const n of s.workspaces[0].notes)n.updated=1;s.workspaces[0].note='z'.repeat(4_000_000-utf8(JSON.stringify(s,null,2)));assert.ok(s.workspaces[0].note.length<=100000);const before=copy(s);
 const add={task:()=>st.createTask(s,'c'),note:()=>st.createNote(s,1),workspace:()=>st.newWorkspace(s,'W'),mission:()=>st.createMission(s,'m','p',3,1,c),agent:()=>st.registerAgent(s,'n2','k',1),rename:()=>st.renameTask(s,b.id,'bb'),space:()=>st.renameWorkspace(s,s.workspaces[0].id,'Personal!'),text:()=>st.updateNote(s,'n0',s.workspaces[0].notes[0].body.slice(1)+'é',1),undo:()=>st.restore(s,gone)};
 for(const[k,f]of Object.entries(add)){assert.throws(f,/4 MB/,k);assert.deepEqual(s,before,k)}
 st.updateNote(s,'n0','short',1);st.restore(s,gone);assert.equal(s.workspaces[0].tasks.length,2)});
test('data that is already over the limit can shrink, and its backup can be restored',()=>{const s=long(st.fresh(),41),file=JSON.stringify(s,null,2);assert.ok(utf8(file)>4_000_000);assert.ok(utf8(file)<=st.LIMITS?.file);assert.deepEqual(st.validate(JSON.parse(file)),s);st.updateNote(s,'n0','x'.repeat(99999),2);assert.throws(()=>st.updateNote(s,'n0','x'.repeat(100000),3),/4 MB/);st.deleteNote(s,'n1')});
test('import accepts the largest backup a full browser store can hold',()=>{const units=5*1024*1024;assert.ok(st.LIMITS?.file>=units*3)});
test('each refusal says what stands in the way',()=>{
 const s=st.fresh(),w=s.workspaces[0];w.tasks=Array.from({length:1000},(_,i)=>({id:'t'+i,title:'t',status:0}));assert.throws(()=>st.createTask(s,'x'),/1,000 tasks/);assert.throws(()=>st.createTask(s,' '),/Enter a task title/);
 w.missions=Array.from({length:1000},(_,i)=>({id:'m'+i,title:'m',provider:'p',status:0,scope:1,granted:1}));assert.throws(()=>st.createMission(s,'x','p',1,1,c),/1,000 missions/);
 s.agents=Array.from({length:64},(_,i)=>({id:'a'+i,name:'n',kind:'k',scope:1}));assert.throws(()=>st.registerAgent(s,'n','k',1),/64 agents/);
 const f=st.fresh();for(let i=1;i<64;i++)st.newWorkspace(f,'w');assert.throws(()=>st.newWorkspace(f,'w'),/64 workspaces/);
 assert.throws(()=>st.validate({...st.fresh(),version:3}),/newer version/)});
