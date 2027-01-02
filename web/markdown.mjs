// Small Markdown reader. It returns plain data, and the DOM layer writes it as text nodes, never as HTML.
const INLINE=/(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\*[^*\n]+\*)|(\[[^\]\n]+\]\([^)\s]+\))/;
export function inline(text){
 const out=[];let rest=text;
 while(rest){
  const m=INLINE.exec(rest);
  if(!m){out.push({t:'text',v:rest});break}
  if(m.index)out.push({t:'text',v:rest.slice(0,m.index)});
  const s=m[0];
  if(m[1])out.push({t:'code',v:s.slice(1,-1)});
  else if(m[2])out.push({t:'strong',v:s.slice(2,-2)});
  else if(m[3])out.push({t:'em',v:s.slice(1,-1)});
  else{const[,label,href]=/^\[([^\]]+)\]\(([^)]+)\)$/.exec(s);out.push(/^https?:\/\//i.test(href)?{t:'link',v:label,href}:{t:'text',v:s})}
  rest=rest.slice(m.index+s.length);
 }
 return out;
}
export function parse(source){
 const out=[],rows=source.replace(/\r\n?/g,'\n').split('\n');let para=null,list=null;
 const flush=()=>{para=null;list=null};
 for(let i=0;i<rows.length;i++){
  const row=rows[i];let m;
  if(/^```/.test(row)){flush();const code=[];while(++i<rows.length&&!/^```\s*$/.test(rows[i]))code.push(rows[i]);out.push({t:'code',v:code.join('\n')});continue}
  if(!row.trim()){flush();continue}
  if((m=/^(#{1,6})\s+(.+)$/.exec(row))){flush();out.push({t:'heading',level:Math.min(3,m[1].length),inline:inline(m[2])});continue}
  if((m=/^\s*(?:[-*]|(\d+)[.)])\s+(.+)$/.exec(row))){para=null;const ordered=Boolean(m[1]);if(!list||list.ordered!==ordered){list={t:'list',ordered,items:[]};out.push(list)}list.items.push(inline(m[2]));continue}
  list=null;if(!para){para={t:'paragraph',lines:[]};out.push(para)}para.lines.push(inline(row));
 }
 return out;
}
