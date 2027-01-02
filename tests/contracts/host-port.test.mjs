import test from 'node:test';import assert from 'node:assert/strict';
import {parseRequest,MAX_REQUEST_BYTES,CAPABILITIES} from '../../contracts/protocol.mjs';
const msg=(method,params={},protocol={major:1,minor:0})=>JSON.stringify({protocol,requestId:'req-1',method,params});
const code=(fn,want)=>assert.throws(fn,e=>e.code===want);
test('strict wire request accepts supported version and exact method',()=>assert.equal(parseRequest(msg('info')).method,'info'));
test('protocol mismatch fails closed',()=>{code(()=>parseRequest(msg('info',{}, {major:2,minor:0})),'UNSUPPORTED');code(()=>parseRequest(msg('info',{}, {major:1,minor:1})),'UNSUPPORTED')});
test('rejects extra fields, principal and unknown method',()=>{code(()=>parseRequest(msg('info',{principal:'admin'})),'INVALID_INPUT');code(()=>parseRequest(msg('exec',{command:'foo'})),'UNSUPPORTED');code(()=>parseRequest('{"protocol":{"major":1,"minor":0},"requestId":"a","method":"info","params":{},"granted":true}'),'INVALID_INPUT')});
test('rejects malformed, oversized Unicode, reserved ids and duplicate capabilities',()=>{code(()=>parseRequest('{}'),'INVALID_INPUT');code(()=>parseRequest('é'.repeat(MAX_REQUEST_BYTES)),'INVALID_INPUT');code(()=>parseRequest(msg('draftMission',{workspaceId:'constructor',expectedRevision:0,title:'test',adapterId:'local',capabilities:['workspace.notes.read']})),'INVALID_INPUT');code(()=>parseRequest(msg('draftMission',{workspaceId:'w',expectedRevision:0,title:'test',adapterId:'local',capabilities:['workspace.notes.read','workspace.notes.read']})),'INVALID_INPUT')});
test('shell and unknown capabilities have no route',()=>{assert.ok(!CAPABILITIES.includes('shell'));for(const capability of ['shell','shell.execute','workspace.all.read'])code(()=>parseRequest(msg('draftMission',{workspaceId:'w',expectedRevision:0,title:'test',adapterId:'local',capabilities:[capability]})),'INVALID_INPUT')});
test('native methods accept only opaque IDs and constrained intent',()=>{code(()=>parseRequest(msg('launchApp',{appId:'../../bin/sh'})),'INVALID_INPUT');code(()=>parseRequest(msg('pickResource',{intent:'read',path:'/home/user'})),'INVALID_INPUT');code(()=>parseRequest(msg('decideReview',{reviewId:'r',decision:'allow-always'})),'INVALID_INPUT');assert.equal(parseRequest(msg('decideReview',{reviewId:'r',decision:'allow-once'})).params.decision,'allow-once')});
test('duplicate JSON keys including escaped equivalents are rejected',()=>{code(()=>parseRequest('{"protocol":{"major":1,"minor":0},"requestId":"req-1","method":"info","m\\u0065thod":"info","params":{}}'),'INVALID_INPUT');code(()=>parseRequest('{"protocol":{"major":9,"major":1,"minor":0},"requestId":"req-1","method":"info","params":{}}'),'INVALID_INPUT')});
test('draft revision is mandatory and malformed unicode is invalid',()=>{code(()=>parseRequest(msg('draftMission',{workspaceId:'w',title:'x',adapterId:'local',capabilities:['workspace.notes.read']})),'INVALID_INPUT');code(()=>parseRequest(msg('draftMission',{workspaceId:'w',expectedRevision:0,title:'\ud800',adapterId:'local',capabilities:['workspace.notes.read']})),'INVALID_INPUT')});
for(const golden of JSON.parse((await import('node:fs')).readFileSync(new URL('./fixtures/wire-v1.json',import.meta.url),'utf8')))test(`wire golden: ${golden.name}`,()=>{if(golden.error)code(()=>parseRequest(golden.input),golden.error);else assert.equal(parseRequest(golden.input).method,golden.method)});

test('note writes accept the full 100000 UTF-16-unit shell limit, including escaped JSON',()=>{
 const params=body=>({workspaceId:'_local',expectedRevision:0,change:{kind:'note.replace',body}});
 for(const body of ['x'.repeat(100000),'😀'.repeat(50000),'\u0001'.repeat(100000)])assert.equal(parseRequest(msg('stateCommit',params(body))).params.change.body,body);
 code(()=>parseRequest(msg('stateCommit',params('x'.repeat(100001)))),'INVALID_INPUT');
 code(()=>parseRequest(msg('stateCommit',params('\ud800'))),'INVALID_INPUT');
 code(()=>parseRequest(msg('info')+' '.repeat(MAX_REQUEST_BYTES)),'INVALID_INPUT');
});
test('legacy opaque data IDs may begin with underscore or hyphen',()=>{
 const p={workspaceId:'-workspace',expectedRevision:0,change:{kind:'task.transition',taskId:'_task',action:'advance'}};
 assert.deepEqual(parseRequest(msg('stateCommit',p)).params,p);
});
