// Window manager. Pure functions over a plain layout, so it can be tested without a DOM.
// layout = { view, windows: [{ app, mode, min, x, y, w, h }] }. The last window is on top.
export const WINDOW_APPS=['tasks','notes','files','agents','orla','settings'];
export const VIEWS=['home','windows','workspaces','more'];
const MODES=['default','max','left','right','free'];
export const MIN_W=360,MIN_H=240,TITLE_H=52;
const GAP=16,EDGE=24;
export const freshLayout=()=>({view:'home',windows:[]});
const int=v=>Number.isFinite(v)?Math.round(v):0;
const clamp=(v,min,max)=>Math.max(min,Math.min(v,Math.max(min,max)));

// Stored layouts are convenience, not user data: drop what does not fit instead of failing.
export function sanitizeLayout(raw){
 const out=freshLayout(),seen=new Set();
 if(!raw||!Array.isArray(raw.windows))return out;
 for(const w of raw.windows){
  if(!w||!WINDOW_APPS.includes(w.app)||seen.has(w.app))continue;
  seen.add(w.app);
  out.windows.push({app:w.app,mode:MODES.includes(w.mode)?w.mode:'default',min:w.min===true,x:int(w.x),y:int(w.y),w:int(w.w),h:int(w.h)});
 }
 if(VIEWS.includes(raw.view))out.view=raw.view;
 return settle(out);
}
const settle=l=>l.view==='windows'&&!visible(l).length?{...l,view:'home'}:l;
export const visible=l=>l.windows.filter(w=>!w.min);
export const active=l=>l.view==='windows'?visible(l).at(-1)?.app??null:null;
export const find=(l,app)=>l.windows.find(w=>w.app===app);
const raise=(l,app,patch)=>{const w=find(l,app);return w?{...l,windows:[...l.windows.filter(x=>x.app!==app),{...w,...patch}]}:l};
const patch=(l,app,change)=>({...l,windows:l.windows.map(w=>w.app===app?{...w,...change}:w)});

export function open(l,app){
 if(!WINDOW_APPS.includes(app))return l;
 if(!find(l,app))return{view:'windows',windows:[...l.windows,{app,mode:'default',min:false,x:0,y:0,w:0,h:0}]};
 return{...raise(l,app,{min:false}),view:'windows'};
}
export const focus=(l,app)=>{const w=find(l,app);return w&&!w.min?{...raise(l,app,{}),view:'windows'}:l};
export const close=(l,app)=>settle({...l,windows:l.windows.filter(w=>w.app!==app)});
// A minimized window goes to the bottom, so cycling reaches it last.
export const minimize=(l,app)=>{const w=find(l,app);return w?settle({...l,windows:[{...w,min:true},...l.windows.filter(x=>x.app!==app)]}):l};
export const show=(l,view)=>VIEWS.includes(view)?settle({...l,view}):l;
export const toggleMax=(l,app)=>{const w=find(l,app);return w?patch(l,app,{mode:w.mode==='max'?(w.w?'free':'default'):'max'}):l};
export const tile=(l,app,side)=>find(l,app)?patch(l,app,{mode:side}):l;
export const place=(l,app,r)=>find(l,app)?patch(l,app,{mode:'free',x:int(r.x),y:int(r.y),w:int(r.w),h:int(r.h)}):l;
// Tile the top two windows side by side, the focused one on the left.
export function tilePair(l){const v=visible(l);if(v.length<2)return l;const a=v.at(-1).app,b=v.at(-2).app;return{...tile(tile(l,a,'left'),b,'right'),view:'windows'}}
export function cycle(l,step=1){
 const v=visible(l);if(!v.length)return l;
 if(l.view!=='windows')return{...l,view:'windows'};
 return step>0?focus(l,v[0].app):{...l,windows:[l.windows.find(w=>w===v.at(-1)),...l.windows.filter(w=>w!==v.at(-1))]};
}
export const canTile=stage=>(stage.w-EDGE*2-GAP)/2>=400;
export function rectOf(win,stage){
 const full={x:stage.w>=1024?80:16,y:GAP,w:stage.w-(stage.w>=1024?160:32),h:stage.h-GAP*2};
 if(win.mode==='max')return{x:8,y:8,w:stage.w-16,h:stage.h-16};
 if((win.mode==='left'||win.mode==='right')&&canTile(stage)){const w=Math.floor((stage.w-EDGE*2-GAP)/2);return{x:win.mode==='left'?EDGE:stage.w-EDGE-w,y:GAP,w,h:full.h}}
 if(win.mode==='free')return clampRect(win,stage);
 return full;
}
// The title bar always stays reachable.
export function clampRect(r,stage){
 const w=clamp(r.w,MIN_W,stage.w-16),h=clamp(r.h,MIN_H,stage.h-16);
 return{x:clamp(r.x,160-w,stage.w-160),y:clamp(r.y,0,stage.h-TITLE_H),w,h};
}
export function resizeRect(r,dir,dx,dy){
 const o={...r};
 if(dir.includes('e'))o.w=Math.max(MIN_W,r.w+dx);
 if(dir.includes('s'))o.h=Math.max(MIN_H,r.h+dy);
 if(dir.includes('w')){o.w=Math.max(MIN_W,r.w-dx);o.x=r.x+r.w-o.w}
 if(dir.includes('n')){const top=Math.max(0,Math.min(r.y+dy,r.y+r.h-MIN_H));o.h=r.y+r.h-top;o.y=top}
 return o;
}
export function snapTarget(x,y,stage){if(y<=4)return'max';if(!canTile(stage))return null;if(x<=12)return'left';if(x>=stage.w-12)return'right';return null}
