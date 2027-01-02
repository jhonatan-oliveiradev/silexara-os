import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {makeOfflineHost} from '../../contracts/fake-host.mjs';
import {openLabStore} from '../../contracts/sqlite-lab-store.mjs';
const core=(await WebAssembly.instantiate(await readFile(new URL('../../web/core.wasm',import.meta.url)),{})).instance.exports;core.__wasm_call_ctors?.();
const legacy=JSON.stringify({version:1,selected:0,workspaces:[{id:'w',title:'One',note:'before',tasks:[{id:'t',title:'Task',status:0}],missions:[]}],agents:[]});
const req=(method,params={})=>({protocol:{major:1,minor:0},requestId:'req',method,params});
const replace=(expectedRevision,body)=>req('stateCommit',{workspaceId:'w',expectedRevision,change:{kind:'note.replace',body}});
async function fixture(t){
 const dir=await mkdtemp(join(tmpdir(),'silex-sqlite-lab-'));const path=join(dir,'state.sqlite');
 const stores=[];t.after(async()=>{for(const s of stores.reverse())s.close();await rm(dir,{recursive:true,force:true})});
 return {path,open(){const s=openLabStore(path);stores.push(s);return s;}};
}
test('durable lab recovers state after close/reopen and refuses a second initializer',async t=>{
 const f=await fixture(t),s=f.open(),h=makeOfflineHost({archive:legacy,core,store:s});
 assert.equal((await h.send(replace(0,'after'))).ok,true);s.close();
 const h2=makeOfflineHost({core,store:f.open()});assert.equal((await h2.send(req('stateRead'))).result.workspaces[0].note,'after');
 assert.equal((await h2.send(req('stateRead'))).result.revision,1);
 assert.throws(()=>makeOfflineHost({archive:legacy,core,store:f.open()}),e=>e.code==='CONFLICT');
 assert.equal((await h2.send(req('stateRead'))).result.workspaces[0].note,'after');
});
test('two independent SQLite connections cannot overwrite one revision or retain stale undo',async t=>{
 const f=await fixture(t),h1=makeOfflineHost({archive:legacy,core,store:f.open()}),h2=makeOfflineHost({core,store:f.open()});
 const del=await h1.send(req('stateCommit',{workspaceId:'w',expectedRevision:0,change:{kind:'task.delete',taskId:'t'}}));assert.equal(del.ok,true);
 assert.equal((await h2.send(replace(1,'winner'))).ok,true);
 assert.equal((await h1.send(replace(1,'loser'))).error.code,'CONFLICT');
 assert.equal((await h1.send(req('stateCommit',{workspaceId:'w',expectedRevision:2,change:{kind:'task.restore',undoId:del.result.undoId}}))).error.code,'NOT_AUTHORIZED');
 assert.equal((await h1.send(req('stateRead'))).result.workspaces[0].note,'winner');
});
test('uncommitted write from killed process cannot change a recovered snapshot',{skip:process.platform!=='linux'},async t=>{
 const f=await fixture(t),h=makeOfflineHost({archive:legacy,core,store:f.open()});
 const child=spawnSync(process.execPath,['--input-type=module','-e',`import {DatabaseSync} from 'node:sqlite';const db=new DatabaseSync(process.argv[1]);db.exec('BEGIN IMMEDIATE');db.prepare('UPDATE local_state SET payload=? WHERE id=1').run('invalid');process.kill(process.pid,'SIGKILL')`,f.path],{encoding:'utf8'});
 assert.equal(child.signal,'SIGKILL');
 assert.equal((await h.send(req('stateRead'))).result.workspaces[0].note,'before');
 assert.equal((await h.send(replace(0,'committed'))).ok,true);
 const h2=makeOfflineHost({core,store:f.open()});assert.equal((await h2.send(req('stateRead'))).result.workspaces[0].note,'committed');
});
test('corrupt stored payload fails closed; never initializes over an existing record',async t=>{
 const f=await fixture(t),s=f.open(),h=makeOfflineHost({archive:legacy,core,store:s});
 const db=new DatabaseSync(f.path);try{db.prepare('UPDATE local_state SET payload=? WHERE id=1').run('{"malformed":true}')}finally{db.close()}
 assert.equal((await h.send(req('stateRead'))).error.code,'UNAVAILABLE');
 assert.throws(()=>makeOfflineHost({archive:legacy,core,store:f.open()}),e=>e.code==='UNAVAILABLE');
});
test('SQLite CAS rejects a competing writer after both load the same revision',async t=>{
 const f=await fixture(t),s1=f.open(),s2=f.open();makeOfflineHost({archive:legacy,core,store:s1});
 const a=s1.load(),b=s2.load();a.revision++;b.revision++;a.workspaces[0].note='a';b.workspaces[0].note='b';
 assert.equal(s1.commit(0,a),true);assert.equal(s2.commit(0,b),false);assert.equal(s2.load().workspaces[0].note,'a');
 assert.throws(()=>s2.commit(1,b),e=>e.code==='INVALID_INPUT');
 assert.equal(s1.load().revision,1);
});
test('local mission status persists on reopen but portable export strips it and never executes',async t=>{
 const f=await fixture(t),s=f.open(),h=makeOfflineHost({archive:legacy,core,store:s});
 const draft=await h.send(req('draftMission',{workspaceId:'w',expectedRevision:0,title:'Read',adapterId:'local',capabilities:['workspace.notes.read']}));
 const missionId=draft.result.mission.id;assert.equal((await h.send(req('stateCommit',{workspaceId:'w',expectedRevision:1,change:{kind:'mission.transition',missionId,action:'review-local'}}))).ok,true);s.close();
 const again=makeOfflineHost({core,store:f.open()});const state=(await again.send(req('stateRead'))).result;
 assert.equal(state.workspaces[0].missions[0].status,'reviewed-local');
 const info=(await again.send(req('info'))).result;assert.equal(info.nativeExecution,false);assert.equal(info.mode,'offline-lab-store');
 const portable=await again.send(req('stateExport'));assert.equal(JSON.parse(portable.result.archive).state.workspaces[0].missions[0].status,'draft');
 assert.equal((await again.send(req('requestReview',{workspaceId:'w',missionId,expectedRevision:2}))).error.code,'UNSUPPORTED');
});
