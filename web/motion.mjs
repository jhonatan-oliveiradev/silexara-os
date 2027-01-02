// The only place where anything is set in motion. Times, distances and scales are tokens in tokens.css.
// A movement is a spring without bounce, sampled into keyframes, so the browser runs it off the main thread. Its value and speed are
// known at any moment, and a newer movement of the same element takes both over. Callers never wait to accept input.
// With reduced motion, the same calls become a short fade, or a change at once where there is nothing to fade.
const root=()=>document.documentElement;
const token=name=>getComputedStyle(root()).getPropertyValue('--'+name).trim();
const ms=time=>{const v=token('duration-'+time);return v.endsWith('ms')?parseFloat(v):parseFloat(v)*1000||0};
const size=name=>parseFloat(token(name))||0;
export const reduced=()=>root().dataset.motion==='reduced';

// ---- Mathematics ---------------------------------------------------------------------------------
// Critically damped: response = duration / 1.5, which leaves less than 0.1 % to go when the duration ends. Time in seconds.
export function springAt({from,to,speed=0},time,duration){
 if(time>=duration)return{value:to,speed:0};
 const w=3*Math.PI/duration,a=from-to,b=speed+w*a,e=Math.exp(-w*time);return{value:to+(a+b*time)*e,speed:(b-w*(a+b*time))*e};
}
// How much of a rectangle the largest of the others hides, from 0 to 1.
export const coverage=(r,others)=>Math.max(0,...others.map(o=>Math.max(0,Math.min(r.x+r.w,o.x+o.w)-Math.max(r.x,o.x))*Math.max(0,Math.min(r.y+r.h,o.y+o.h)-Math.max(r.y,o.y))/(r.w*r.h)));
export const farthest=(x,y,w,h)=>Math.hypot(Math.max(x,w-x),Math.max(y,h-y));

// ---- One movement per element --------------------------------------------------------------------
const REST={x:0,y:0,sx:1,sy:1},STILL={x:0,y:0,sx:0,sy:0},AXES=Object.keys(REST),running=new WeakMap();
const SHAPES={early:p=>1-(1-p)**3,late:p=>p**4,even:p=>p};
const box=el=>{const{x,y,width:w,height:h}=el.getBoundingClientRect();return{x,y,w,h}};
function stateAt(m,t){
 const value={},speed={};for(const k of AXES)({value:value[k],speed:speed[k]}=springAt({from:m.from[k],to:m.to[k],speed:m.speed[k]},t,m.time));
 value.o=m.from.o+(m.to.o-m.from.o)*SHAPES[m.shape](springAt({from:0,to:1},t,m.time).value);return{value,speed};
}
const current=el=>{const m=running.get(el);return m&&m.animation.playState!=='finished'?stateAt(m,(m.animation.currentTime??0)/1000):null};
export const moving=el=>Boolean(current(el));
// Ends a movement where the element really is.
export function rest(el){const m=running.get(el);if(!m)return;running.delete(el);m.animation.cancel();for(const a of m.inner)a.cancel();el.classList.remove('is-morphing')}
const css=n=>Number(n.toFixed(4)),transform=v=>`translate(${css(v.x)}px,${css(v.y)}px) scale(${css(v.sx)},${css(v.sy)})`;
// Resolves to true when the element arrives, and to false when something newer took over. What leaves stays out of sight until rest().
function move(el,{from={},to={},speed={},time='base',shape='even',inner=[]}){
 const now=current(el),m={from:{...REST,o:1,...(now?now.value:from)},to:{...REST,o:1,...to},speed:{...STILL,...(now?now.speed:speed)},time:ms(time)/1000,shape};
 return start(el,m,inner);
}
function start(el,m,inner=[]){
 rest(el);const still=reduced();if(still){for(const k of AXES)m.from[k]=m.to[k]=REST[k];m.speed=STILL;m.shape='even';m.time=ms('fade')/1000;inner=[]}
 if(!m.time||!el.animate||(still&&m.from.o===m.to.o))return Promise.resolve(true);
 const steps=still?1:Math.ceil(m.time*120),at=Array.from({length:steps+1},(_,i)=>stateAt(m,m.time*i/steps).value),timing={duration:m.time*1000,easing:'linear',fill:m.to.o<1?'forwards':'none'};
 m.animation=el.animate(at.map(v=>still?{opacity:v.o}:{transform:transform(v),opacity:css(v.o)}),timing);
 m.inner=inner.filter(x=>x.el).map(x=>x.el.animate(at.map(v=>({transform:x.frame(v)})),timing));
 el.classList.toggle('is-morphing',inner.length>0);running.set(el,m);
 return m.animation.finished.then(()=>{el.classList.remove('is-morphing');return true},()=>false);
}
// A single cue on one element, such as a press that springs back.
export function play(el,frames,{time='quick',delay=0}={}){if(reduced()||!el?.animate||!ms(time))return;el.animate(frames,{duration:ms(time),delay,easing:token('ease-enter')})}

// ---- Overlays ------------------------------------------------------------------------------------
export const appear=(el,time='quick')=>move(el,{from:{y:size('travel-base'),o:0},time});
export const vanish=(el,time='quick')=>move(el,{to:{y:size('travel-small'),o:0},time});
export const fade=(el,on)=>move(el,on?{from:{o:0},time:'quick'}:{to:{o:0},time:'quick'});
// A menu grows from the corner that is next to its control.
export function unfold(el,anchor){
 const a=anchor&&box(anchor),b=box(el);if(a)el.style.transformOrigin=`${a.x+a.w/2<b.x+b.w/2?'left':'right'} ${a.y+a.h/2<b.y+b.h/2?'top':'bottom'}`;
 const s=size('scale-depth');return move(el,{from:{sx:s,sy:s,o:0},time:'quick'});
}

// ---- Windows. Their transforms start at the top left corner, see style.css ------------------------
// Where the element is without its movement.
function place(el){const b=box(el),v=current(el)?.value;return v?{x:b.x-v.x,y:b.y-v.y,w:b.w/v.sx,h:b.h/v.sy}:b}
function inTile(el,tile){const r=place(el),t=box(tile),s=t.w/r.w;return{x:t.x+t.w/2-r.w*s/2-r.x,y:t.y+t.h/2-r.h*s/2-r.y,sx:s,sy:s,o:0}}
const back=(el,by=1)=>{const r=place(el),s=1-(1-size('scale-depth'))*by;return{x:r.w*(1-s)/2,y:r.h*(1-s)/2,sx:s,sy:s}};
const shown=tile=>tile?.getClientRects().length>0;
export const launch=(el,tile)=>shown(tile)?move(el,{from:inTile(el,tile),time:'slow',shape:'early'}):appear(el,'slow');
export function retreat(el,tile,closing){
 if(!shown(tile))return vanish(el);
 // The tile answers when the window has all but arrived.
 if(!closing)play(tile,[{transform:`scale(${token('scale-press')})`},{transform:'none'}],{delay:ms('base')/2});
 return move(el,{to:inTile(el,tile),shape:closing?'early':'late'});
}
export const setAside=el=>move(el,{to:{...back(el),o:0},shape:'early'});
export const bringBack=el=>move(el,{from:{...back(el),o:0},shape:'early'});
// Only what was hidden fades in, so a window in plain sight never flickers.
export const raise=(el,hidden)=>hidden>0&&!moving(el)?move(el,{from:{...back(el,hidden),o:1-hidden},shape:'early'}):null;
// Goes from where the window was seen to its new place and size. The frame changes size and the content does not: every part undoes the scale.
// `was` comes from seen(), before the change. `hand` is the speed of the pointer in px per second.
export const seen=el=>({...box(el),speed:current(el)?.speed,o:current(el)?.value.o??1});
export function morph(el,was,{hand,parts=[],end}={}){
 rest(el);const r=box(el);if(!r.w||['x','y','w','h'].every(k=>Math.abs(was[k]-r[k])<.5))return;
 const v=was.speed??STILL,speed=hand?{...STILL,...hand}:{x:v.x,y:v.y,sx:v.sx*was.w/r.w,sy:v.sy*was.h/r.h};
 const inner=[...parts.map(p=>({el:p,x:p.offsetLeft,y:p.offsetTop})).map(({el,x,y})=>({el,frame:v=>`translate(${css(x/v.sx-x)}px,${css(y/v.sy-y)}px) scale(${css(1/v.sx)},${css(1/v.sy)})`})),{el:end,frame:v=>`translateX(${css(r.w*(v.sx-1))}px)`}];
 start(el,{from:{x:was.x-r.x,y:was.y-r.y,sx:was.w/r.w,sy:was.h/r.h,o:was.o},to:{...REST,o:1},speed,time:ms('base')/1000,shape:'early'},inner);
}

// ---- Redraws -------------------------------------------------------------------------------------
// Drawing replaces elements. Those that share a data-flow with an earlier one go on from where that one was seen.
// New ones fade in when they come one at a time. A changed data-state gives a cue.
export function carry(area,draw){
 const all=()=>[...area.querySelectorAll('[data-flow]')],was=new Map(all().slice(0,80).map(x=>[x.dataset.flow,{...seen(x),state:x.dataset.state}])),width=area.clientWidth;
 draw();if(!was.size||reduced()||moving(area)||area.clientWidth!==width||!area.getClientRects().length)return;
 const fresh=[];
 for(const x of all().slice(0,80)){const old=was.get(x.dataset.flow);if(!old){if(x.dataset.flow.startsWith('row:'))fresh.push(x);continue}
  if(old.state!==x.dataset.state)play(x,[{transform:`scale(${token('scale-press')})`,opacity:.4},{transform:'none',opacity:1}]);
  // A mark changes size with its item. A row only moves.
  else if(old.w){const r=box(x);morph(x,x.dataset.flow.startsWith('mark:')?old:{...old,x:r.x,w:r.w,h:r.h})}}
 if(fresh.length===1)move(fresh[0],{from:{o:0},time:'base'});
}

// ---- Workspaces ----------------------------------------------------------------------------------
let sheet,ghost;
// A picture of the old content, out of reach of scripts, focus and screen readers. It lives in a closed shadow root and keeps no state.
function picture(el){
 if(!sheet){sheet=new CSSStyleSheet();sheet.replaceSync([...document.styleSheets].flatMap(s=>[...s.cssRules]).filter(r=>!(r instanceof CSSFontFaceRule)).map(r=>r.cssText).join('\n'))}
 const host=document.createElement('div'),b=box(el),copy=el.cloneNode(true),from=[el,...el.querySelectorAll('*')],to=[copy,...copy.querySelectorAll('*')];
 host.className='picture';host.inert=true;host.setAttribute('aria-hidden','true');Object.assign(host.style,{left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px'});copy.style.height='100%';
 const shadow=host.attachShadow({mode:'closed'});shadow.adoptedStyleSheets=[sheet];shadow.append(copy);document.body.append(host);
 from.forEach((x,i)=>{if('value'in x&&x.matches('input,textarea,select'))to[i].value=x.value;if(x.scrollTop)to[i].scrollTop=x.scrollTop});return host;
}
// The change itself happens at once. Direction is 1 when the new workspace is on the right.
export function travel(stage,direction,change){
 ghost?.remove();ghost=null;if(reduced()){change();fade(stage,true);return}
 const old=picture(stage),far=size('travel-space')*direction;ghost=old;rest(stage);change();
 move(old,{to:{x:-far,o:0},shape:'early'}).then(()=>{old.remove();if(ghost===old)ghost=null});move(stage,{from:{x:far,o:0},shape:'early'});
}

// ---- Theme ---------------------------------------------------------------------------------------
let wave=null,pressed=null;
// The browser gives the page one flat picture while the palette spreads. A press ends that at once, and the click still lands on what is under it.
function pressThrough(){
 const html=e=>e.target===root();
 addEventListener('pointerdown',e=>{pressed=null;if(wave&&html(e)){pressed=wave;wave.skipTransition()}},true);
 addEventListener('click',e=>{const was=pressed;pressed=null;if(!was||!html(e))return;const at={x:e.clientX,y:e.clientY};was.finished.finally(()=>{const el=document.elementFromPoint(at.x,at.y)?.closest('button,a,input,textarea,select,[tabindex]');el?.focus({preventScroll:true});el?.click()})},true);
}
let listening=false;
export const centerOf=el=>{if(!el?.getClientRects().length)return null;const b=box(el);return{x:b.x+b.w/2,y:b.y+b.h/2}};
// The new palette spreads from a point over the old one, without blending them, so text keeps its contrast at every moment.
// Without a point, with reduced motion or in a browser without view transitions, the palette changes at once.
export function spread(point,change){
 wave?.skipTransition();
 const apply=()=>{root().dataset.changing='';change();getComputedStyle(root()).color;if(!wave)requestAnimationFrame(()=>{if(!wave)delete root().dataset.changing})};
 if(!point||reduced()||!document.startViewTransition||document.hidden){wave=null;apply();return}
 if(!listening){listening=true;pressThrough()}
 const v=document.startViewTransition(apply),end=()=>{if(wave===v){wave=null;delete root().dataset.changing}};wave=v;
 v.ready.then(()=>{const at=`at ${point.x}px ${point.y}px`;root().animate({clipPath:[`circle(0 ${at})`,`circle(${Math.ceil(farthest(point.x,point.y,innerWidth,innerHeight))}px ${at})`]},{duration:ms('theme'),easing:token('ease-move'),pseudoElement:'::view-transition-new(root)'})}).catch(()=>{});
 v.finished.then(end,end);v.updateCallbackDone.catch(()=>{});
}

// ---- Feedback ------------------------------------------------------------------------------------
// Not possible: a short shake. The reason is always there in words as well.
export const refuse=el=>{const d=size('travel-small');play(el,[0,-d,d,-d/2,0].map(x=>({transform:`translateX(${x}px)`})),{time:'base'})};
export const confirm=el=>play(el,[{transform:'scale(.6)',opacity:0},{transform:'none',opacity:1}]);
