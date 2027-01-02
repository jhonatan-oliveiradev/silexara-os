import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {springAt,coverage,farthest} from '../web/motion.mjs';import {peek} from '../web/session.mjs';
const read=p=>fs.readFileSync(new URL('../web/'+p,import.meta.url),'utf8'),near=(a,b,by=.001)=>assert.ok(Math.abs(a-b)<=by,`${a} is not ${b}`);
test('a spring leaves its start at rest and is home when its time ends',()=>{const s={from:-400,to:0};assert.deepEqual(springAt(s,0,.24),{value:-400,speed:0});near(springAt(s,.2399,.24).value,0,.5);assert.deepEqual(springAt(s,.24,.24),{value:0,speed:0})});
test('from rest it never goes past its goal',()=>{let last=-400;for(let t=0;t<=.36;t+=.005){const{value}=springAt({from:-400,to:0},t,.36);assert.ok(value>=last&&value<=0,`${value} at ${t}`);last=value}});
test('a movement taken over half way keeps its place and its speed',()=>{const a={from:0,to:100},half=springAt(a,.08,.36),b={from:half.value,to:0,speed:half.speed},first=springAt(b,0,.24);near(first.value,half.value);near(first.speed,half.speed);assert.ok(half.speed>0);assert.ok(springAt(b,.008,.24).value>half.value,'it still moves on for a moment before it turns')});
test('speed is the slope of the value',()=>{const s={from:20,to:300,speed:-900},d=1e-5;for(const t of[.01,.06,.15])near(springAt(s,t,.24).speed,(springAt(s,t+d,.24).value-springAt(s,t-d,.24).value)/(2*d),1)});
test('coverage is the part of a window that others hide',()=>{const r={x:0,y:0,w:100,h:100};assert.equal(coverage(r,[]),0);assert.equal(coverage(r,[{x:200,y:0,w:50,h:50}]),0);assert.equal(coverage(r,[r]),1);assert.equal(coverage(r,[{x:50,y:0,w:100,h:100},{x:90,y:0,w:100,h:100}]),.5)});
test('the theme circle reaches the farthest corner',()=>{near(farthest(0,0,300,400),500);near(farthest(300,400,300,400),500);near(farthest(150,200,300,400),250)});
test('what opens first is known before the data is checked, and bad data is no error',()=>{
 const state=JSON.stringify({version:2,selected:1,workspaces:[{id:'a'},{id:'b'}]}),win=(app,o={})=>({app,mode:'default',min:false,x:0,y:0,w:0,h:0,...o});
 assert.equal(peek(null,null),null);assert.deepEqual(peek('{broken','x'),{view:'home',windows:[]});assert.deepEqual(peek(state,null),{view:'home',windows:[]});
 assert.equal(peek(state,JSON.stringify({layouts:{b:{view:'windows',windows:[win('tasks'),win('notes')]}}})).windows.at(-1).app,'notes')});
test('movement has one owner: no other module or style names a time, a curve or an animation of its own',()=>{
 for(const f of fs.readdirSync(new URL('../web/',import.meta.url),{recursive:true}).filter(f=>f.endsWith('.mjs')&&f!=='motion.mjs')){const s=read(f);assert.ok(!/\.animate\(|cubic-bezier|startViewTransition|@keyframes/.test(s),f)}
 const css=read('style.css');assert.ok(!/cubic-bezier|transition:\s*all/.test(css));for(const m of css.matchAll(/(?:transition|animation):([^;}]+)/g))assert.ok(!/(?<![\w-])\d*\.?\d+m?s\b/.test(m[1]),m[0])});
test('motion tokens match the Figma collection in both modes',()=>{const css=read('tokens.css'),std=css.slice(0,css.indexOf('[data-theme=dark]')),red=css.slice(css.indexOf('[data-motion=reduced]'));
 for(const[n,a,b]of[['duration-press','100ms','0ms'],['duration-quick','160ms','0ms'],['duration-base','240ms','120ms'],['duration-slow','360ms','120ms'],['duration-theme','480ms','0ms'],['travel-space','32px','0px'],['scale-press','.96','1'],['scale-depth','.96','1']]){assert.ok(std.includes(`--${n}:${a};`),n);assert.ok(red.includes(`--${n}:${b}`),n+' reduced')}});
