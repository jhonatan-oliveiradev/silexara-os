import {h,icon} from '../dom.mjs';
import {badge,button,keycap,navItem,pageHeader,segmented,settingGroup,settingRow,sidebar,toggle} from '../components.mjs';
import {SHORTCUTS} from '../shortcuts.mjs';
export const info={id:'settings',title:'Settings',icon:'settings',detail:'Theme, comfort, data'};
export const SECTIONS=[{id:'appearance',label:'Appearance',icon:'contrast',detail:'Theme, comfort'},{id:'keyboard',label:'Keyboard',icon:'keyboard',detail:'All shortcuts'},{id:'data',label:'Data and privacy',icon:'shield',detail:'Backup and storage'},{id:'about',label:'About',icon:'info',detail:'Version'}];
const theme=ctx=>settingRow('Theme','Light or dark, with the same hierarchy.',segmented({label:'Theme',key:'theme',value:ctx.effective.theme,options:[{value:'light',label:'Light'},{value:'dark',label:'Dark'}],onChange:(theme,from)=>ctx.prefer({theme},from)}));
const comfort=ctx=>[settingRow('Reduce transparency','Glass surfaces become solid.',toggle({label:'Reduce transparency',key:'transparency',on:ctx.effective.opaque,onChange:transparency=>ctx.prefer({transparency})})),settingRow('Reduce motion','Movement becomes a short fade.',toggle({label:'Reduce motion',key:'motion',on:ctx.effective.reduced,onChange:motion=>ctx.prefer({motion})}))];
// First use shows the same three rows.
export const firstChoices=ctx=>settingGroup(null,theme(ctx),...comfort(ctx));
const pages={
 appearance(ctx){return[pageHeader('Appearance','Changes apply at once.'),
  settingGroup('Look',theme(ctx),settingRow('Accent','One accent, used for the main action and focus.',h('span',{class:'accent-sample'},h('span',{class:'swatch'}),'Ember'))),
  settingGroup('Comfort',...comfort(ctx))]},
 keyboard(ctx){const groups=[...new Set(SHORTCUTS.map(s=>s.group))];return[pageHeader('Keyboard','Everything works without a pointer.'),
  settingGroup('Typing',settingRow('Single-key shortcuts','N opens a new task when you are not typing.',toggle({label:'Single-key shortcuts',key:'single-keys',on:ctx.prefs.singleKeys,onChange:singleKeys=>ctx.prefer({singleKeys})}))),
  ...groups.map(g=>settingGroup(g,...SHORTCUTS.filter(s=>s.group===g).map(s=>h('div',{class:'key-row'},h('span',{class:'strong'},s.label),h('span',{class:'keys'},s.keys.map(keycap))))))]},
 data(ctx){return[pageHeader('Data and privacy','You hold the only copy.'),
  settingGroup('On this device',settingRow('Storage','Tasks, notes and missions stay in this browser profile.',ctx.save.ok?badge({label:'Saved locally',icon:'success',tone:'success'}):badge({label:'Not saved',icon:'error',tone:'error'})),settingRow('Telemetry','Nothing is sent. There is no account.',badge({label:'None',icon:'shield'}))),
  settingGroup('Backup',settingRow('Export backup','One JSON file with every workspace.',button({label:ctx.phone?'Export':'Export backup',name:'Export backup',key:'export-backup',disabled:Boolean(ctx.loadError),onClick:()=>ctx.run('export-backup')})),settingRow('Import backup','Replaces what is here after you confirm.',button({label:ctx.phone?'Import':'Import backup',name:'Import backup',key:'import-backup',onClick:()=>ctx.run('import-backup')})),
  ...(ctx.hasCopies?[settingRow('Earlier copies','Your data as it was before a repair or an empty start.',button({label:ctx.phone?'Save':'Save copies',name:'Save copies',key:'export-copies',onClick:()=>ctx.run('export-copies')}))]:[]))]},
 about(){const facts=[['Status','Development preview 0.3'],['Core','Blood 0.0.30, WebAssembly'],['Runs in','A browser. It is not an operating system yet'],['License','MIT. Inter and Geist Mono: OFL 1.1']];return[pageHeader('About Silexara','An independent, open-source workspace.'),h('dl',{class:'group facts'},facts.map(([k,v])=>h('div',{class:'fact'},h('dt',{class:'strong'},k),h('dd',{class:'muted'},v))))]},
};
export function view(ctx,{narrow}){
 const picked=SECTIONS.find(s=>s.id===ctx.ui.section)??(narrow?null:SECTIONS[0]),go=id=>ctx.set({section:id});
 if(!picked)return{header:{title:'Settings',back:ctx.phone?{label:'More',key:'settings-back',run:()=>ctx.run('more')}:null,actions:[]},body:h('div',{class:'main rows'},h('div',{class:'row-list'},SECTIONS.map(s=>h('button',{type:'button',class:'result','data-key':'section:'+s.id,onClick:()=>{go(s.id);ctx.focus('settings-back')}},icon(s.icon),h('span',{class:'strong'},s.label),h('span',{class:'muted'},s.detail)))))};
 const back=narrow?{label:'All settings',key:'settings-back',run:()=>{ctx.set({section:null});ctx.focus('section:'+picked.id)}}:null;
 const body=pages[picked.id](ctx);
 return{header:{title:picked.label,back,actions:[]},side:narrow?null:sidebar('Settings sections','Settings',SECTIONS.map(s=>navItem({label:s.label,icon:s.icon,key:'section:'+s.id,selected:s===picked,onClick:()=>go(s.id)}))),
  body:h('div',{class:'main','data-scroll':'main:'+picked.id},narrow&&!ctx.phone&&h('div',{class:'toolbar'},button({label:'All settings',icon:'back',kind:'ghost',key:'settings-back',onClick:back.run})),body)};
}
