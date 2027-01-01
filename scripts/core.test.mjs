import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const {instance}=await WebAssembly.instantiate(fs.readFileSync(new URL('../web/core.wasm',import.meta.url)),{});
const c=instance.exports;c.__wasm_call_ctors?.();
test('Blood state transitions and invalid requests',()=>{assert.equal(c.task_next(0,1),1);assert.equal(c.task_next(1,1),2);assert.equal(c.task_next(2,0),0);assert.equal(c.task_next(98,1),255);assert.equal(c.task_next(1,8),255)});
test('Blood scopes and workspace bounds',()=>{assert.equal(c.can_route(3,1),1);assert.equal(c.can_route(1,2),0);assert.equal(c.can_route(15,0),0);assert.equal(c.can_route(255,128),0);assert.equal(c.valid_workspace(63,64),1);assert.equal(c.valid_workspace(64,64),0);assert.equal(c.valid_workspace(0,65),0)});
test('Blood review sequence, queue only',()=>{assert.equal(c.mission_next(0,1),255);assert.equal(c.mission_next(0,0),1);assert.equal(c.mission_next(1,1),2);assert.equal(c.mission_next(2,1),255)});
