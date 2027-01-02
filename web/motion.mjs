// Movement uses the tokens in tokens.css. With reduced motion, the same calls become a short fade.
const root=()=>document.documentElement;
const token=name=>getComputedStyle(root()).getPropertyValue(name).trim();
export const reduced=()=>root().dataset.motion==='reduced';
const ms=name=>{const v=token('--duration-'+name);return v.endsWith('ms')?parseFloat(v):parseFloat(v)*1000};
const running=new WeakMap();
// Returns a promise that settles when the movement ends or a newer one replaces it. Callers never wait to accept input.
export function play(el,frames,duration='base',ease='enter'){
 running.get(el)?.cancel();
 const time=reduced()?ms('fade'):ms(duration);
 const keys=reduced()?frames.map(({opacity=1})=>({opacity})):frames;
 if(!time||!el.animate)return Promise.resolve();
 const a=el.animate(keys,{duration:time,easing:reduced()?'linear':token('--ease-'+ease),fill:'none'});
 running.set(el,a);
 return a.finished.catch(()=>{});
}
const rise='translateY(var(--travel-base))';
export const appear=(el,duration='quick')=>play(el,[{opacity:0,transform:rise},{opacity:1,transform:'none'}],duration);
export const vanish=(el,duration='quick')=>play(el,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(var(--travel-small))'}],duration,'exit');
export const fade=(el,on)=>play(el,on?[{opacity:0},{opacity:1}]:[{opacity:1},{opacity:0}],'quick',on?'enter':'exit');
export function towards(el,target,leaving){
 const a=el.getBoundingClientRect(),b=target?.getBoundingClientRect();
 if(!b?.width||!a.width)return leaving?vanish(el):appear(el);
 const away={opacity:0,transform:`translate(${b.x+b.width/2-a.x-a.width/2}px,${b.y+b.height/2-a.y-a.height/2}px) scale(.12)`},here={opacity:1,transform:'none'};
 return play(el,leaving?[here,away]:[away,here],'base',leaving?'move':'enter');
}
