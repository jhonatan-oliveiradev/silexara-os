// One table drives both the key handler and the Keyboard page in Settings.
// Browsers keep Ctrl N, and most systems keep Alt Tab, so those actions have a second key that always arrives.
export const SHORTCUTS=[
 {group:'Everywhere',label:'Open launcher',keys:['Ctrl','K']},
 {group:'Everywhere',label:'All workspaces',keys:['Ctrl','Up']},
 {group:'Everywhere',label:'Switch to workspace 1 to 9',keys:['Ctrl','1–9']},
 {group:'Everywhere',label:'New workspace',keys:['Alt','Shift','N']},
 {group:'Everywhere',label:'New task',keys:['N'],single:true},
 {group:'Everywhere',label:'Undo the last deleted task or mission',keys:['Ctrl','Z']},
 {group:'Everywhere',label:'Close or go back',keys:['Esc']},
 {group:'Windows',label:'Next window',keys:['F6']},
 {group:'Windows',label:'Place on the left or right',keys:['Alt','Shift','Left / Right']},
 {group:'Windows',label:'Maximize or restore',keys:['Alt','Shift','Up']},
 {group:'Windows',label:'Minimize',keys:['Alt','Shift','Down']},
 {group:'Windows',label:'Close window',keys:['Alt','Shift','W']},
 {group:'In lists',label:'Move',keys:['Up','Down']},
 {group:'In lists',label:'Open or run next step',keys:['Enter']},
 {group:'In lists',label:'Rename the task or workspace',keys:['F2']},
 {group:'In lists',label:'Delete the selected item',keys:['Delete']},
 {group:'In lists',label:'Open the item menu',keys:['Shift','F10']},
 {group:'Windows',label:'Open window menu',keys:['Shift','F10']},
];
// where = { editable, multiline, singleKeys }
export function commandFor(e,where={}){
 const mod=e.ctrlKey||e.metaKey,key=e.key??'',code=e.code??'';
 if(mod&&!e.altKey&&!e.shiftKey&&key.toLowerCase()==='k')return'launcher';
 // Text fields keep their own undo.
 if(mod&&!e.altKey&&!e.shiftKey&&!e.repeat&&!where.editable&&key.toLowerCase()==='z')return'undo';
 if(e.ctrlKey&&!e.altKey&&!e.shiftKey&&!e.metaKey&&key==='ArrowUp'&&!where.multiline)return'workspaces';
 if(mod&&!e.altKey&&!e.shiftKey&&/^Digit[1-9]$/.test(code))return'workspace:'+(Number(code.at(-1))-1);
 if(key==='F6'&&!mod&&!e.altKey)return e.shiftKey?'previous-window':'next-window';
 if(e.altKey&&!mod&&key==='Tab')return e.shiftKey?'previous-window':'next-window';
 if(e.altKey&&e.shiftKey&&!mod){
  if(code==='KeyN')return'new-workspace';
  if(code==='KeyW')return'close-window';
  // Option Shift arrows select text on macOS, so text fields keep them.
  if(!where.editable)return{ArrowLeft:'tile-left',ArrowRight:'tile-right',ArrowUp:'toggle-max',ArrowDown:'minimize'}[key]??null;
 }
 if(where.singleKeys&&!where.editable&&!mod&&!e.altKey&&!e.shiftKey&&!e.repeat&&key.toLowerCase()==='n')return'new-task';
 return null;
}
