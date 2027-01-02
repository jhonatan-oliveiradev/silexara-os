import test from 'node:test';import assert from 'node:assert/strict';
import * as wm from '../web/windows.mjs';
const stage={w:1440,h:762};
test('open, focus, minimize and close keep one active window and return to Home',()=>{
 let l=wm.freshLayout();assert.equal(wm.active(l),null);
 l=wm.open(l,'tasks');l=wm.open(l,'notes');assert.equal(wm.active(l),'notes');
 l=wm.open(l,'tasks');assert.equal(l.windows.length,2);assert.equal(wm.active(l),'tasks');
 l=wm.minimize(l,'tasks');assert.equal(wm.active(l),'notes');l=wm.close(l,'notes');assert.equal(l.view,'home');
 l=wm.open(l,'tasks');assert.equal(wm.active(l),'tasks');l=wm.close(l,'tasks');assert.deepEqual(l,wm.freshLayout());
 assert.deepEqual(wm.open(l,'unknown'),l);
});
test('Home sets windows aside without closing them',()=>{let l=wm.open(wm.open(wm.freshLayout(),'tasks'),'notes');l=wm.show(l,'home');assert.equal(wm.active(l),null);assert.equal(l.windows.length,2);l=wm.cycle(l);assert.equal(wm.active(l),'notes')});
test('cycling reaches every window in both directions',()=>{let l=wm.freshLayout();for(const a of['tasks','notes','agents'])l=wm.open(l,a);const seen=[];for(let i=0;i<3;i++){l=wm.cycle(l);seen.push(wm.active(l))}assert.deepEqual(seen,['tasks','notes','agents']);l=wm.cycle(l,-1);assert.equal(wm.active(l),'notes')});
test('rectangles match the Figma frames',()=>{const w=mode=>({mode,x:0,y:0,w:0,h:0});
 assert.deepEqual(wm.rectOf(w('default'),stage),{x:80,y:16,w:1280,h:730});
 assert.deepEqual(wm.rectOf(w('left'),stage),{x:24,y:16,w:688,h:730});
 assert.deepEqual(wm.rectOf(w('right'),stage),{x:728,y:16,w:688,h:730});
 assert.deepEqual(wm.rectOf(w('default'),{w:1024,h:630}),{x:80,y:16,w:864,h:598});
 assert.deepEqual(wm.rectOf(w('default'),{w:768,h:886}),{x:16,y:16,w:736,h:854});
 assert.deepEqual(wm.rectOf(w('left'),{w:768,h:886}),wm.rectOf(w('default'),{w:768,h:886}));
});
test('moved windows stay reachable and maximize restores the last free size',()=>{
 let l=wm.place(wm.open(wm.freshLayout(),'tasks'),'tasks',{x:-9000,y:9000,w:600,h:400});
 const r=wm.rectOf(l.windows[0],stage);assert.ok(r.x+r.w>=160&&r.y<=stage.h-wm.TITLE_H&&r.y>=0);
 l=wm.toggleMax(l,'tasks');assert.equal(l.windows[0].mode,'max');l=wm.toggleMax(l,'tasks');assert.equal(l.windows[0].mode,'free');assert.equal(l.windows[0].w,600);
});
test('resize respects the minimum and keeps the opposite edge still',()=>{const r={x:100,y:100,w:600,h:400};const o=wm.resizeRect(r,'nw',900,900);assert.equal(o.w,wm.MIN_W);assert.equal(o.h,wm.MIN_H);assert.equal(o.x+o.w,700);assert.equal(o.y+o.h,500);assert.equal(wm.resizeRect(r,'n',0,-500).y,0)});
test('edges snap, and tiling pairs the top two windows',()=>{assert.equal(wm.snapTarget(2,300,stage),'left');assert.equal(wm.snapTarget(1438,300,stage),'right');assert.equal(wm.snapTarget(700,0,stage),'max');assert.equal(wm.snapTarget(700,300,stage),null);let l=wm.tilePair(wm.open(wm.open(wm.freshLayout(),'tasks'),'notes'));assert.equal(wm.find(l,'notes').mode,'left');assert.equal(wm.find(l,'tasks').mode,'right')});
test('broken saved layouts are repaired',()=>{assert.deepEqual(wm.sanitizeLayout(null),wm.freshLayout());const l=wm.sanitizeLayout({view:'windows',windows:[{app:'tasks',mode:'zzz',x:'a'},{app:'tasks'},{app:'evil'},null]});assert.deepEqual(l.windows,[{app:'tasks',mode:'default',min:false,x:0,y:0,w:0,h:0}]);assert.equal(wm.sanitizeLayout({view:'windows',windows:[]}).view,'home')});
