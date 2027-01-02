import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {makeOfflineHost} from '../../contracts/fake-host.mjs';
const core=(await WebAssembly.instantiate(await fs.readFile(new URL('../../web/core.wasm',import.meta.url)),{})).instance.exports;core.__wasm_call_ctors?.();
const legacy=JSON.stringify({version:2,selected:0,workspaces:[{id:'w',title:'Personal',note:'Texto 🐈',notes:[{id:'n',body:'# Olá\nMundo',updated:1}],tasks:[{id:'t',title:'Task',status:2}],missions:[{id:'m',title:'Read',provider:'local',status:1,scope:1,granted:1}]}],agents:[{id:'a',name:'Local',kind:'local',scope:15}]});
const req=(method,params={})=>({protocol:{major:1,minor:0},requestId:'req',method,params});
test('portable export preserves content and resets mission state and revision on import',async()=>{
 const h=makeOfflineHost({archive:legacy,core});
 assert.equal((await h.send(req('stateCommit',{workspaceId:'w',expectedRevision:0,change:{kind:'mission.transition',missionId:'m',action:'review-local'}}))).ok,true);
 const r=await h.send(req('stateExport'));assert.equal(r.ok,true);
 const portableArchive=r.result.archive;
 const imported=makeOfflineHost({portableArchive,core});
 const actual=(await imported.send(req('stateRead'))).result, expected=(await h.send(req('stateRead'))).result;
 expected.revision=0;expected.workspaces[0].missions[0].status='draft';
 assert.deepEqual(actual,expected);assert.equal(actual.agents[0].connected,false);
 assert.equal((await imported.send(req('requestReview',{workspaceId:'w',missionId:'m',expectedRevision:0}))).error.code,'UNSUPPORTED');
});
test('portable import rejects forged grants, IDs, duplicated keys and invalid schema',async()=>{
 const h=makeOfflineHost({archive:legacy,core});const r=await h.send(req('stateExport'));assert.equal(r.ok,true);
 const mutate=f=>{let b=JSON.parse(r.result.archive);f(b);return JSON.stringify(b)};
 for(const archive of [
  mutate(b=>b.state.agents[0].connected=true), mutate(b=>b.state.workspaces[0].missions[0].grant='forged'),
  mutate(b=>b.state.workspaces[0].missions[0].requestedCapabilities=['agent.mission.dispatch']),
  mutate(b=>b.state.workspaces[0].notes[0].id='t'),mutate(b=>b.version=2),
  mutate(b=>b.state.workspaces[0].notes[0].body='\ud800'),
  r.result.archive.replace('"version":1','"version":1,"version":1')]){
  assert.throws(()=>makeOfflineHost({portableArchive:archive,core}),e=>e.code==='INVALID_INPUT');
 }
});
