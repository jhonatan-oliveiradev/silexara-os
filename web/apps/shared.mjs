import {button,statePanel} from '../components.mjs';
// Shown wherever workspace data would be, when what is stored cannot be read. Nothing is overwritten until the person chooses.
export const recovery=(ctx,title)=>statePanel({level:'h2',icon:'error',title,body:/newer version/.test(ctx.loadError.message)?'This data was saved by a newer version of SILEXARA. Open it there, or import a backup. It has not been changed.':'The data saved on this device is not readable. Import a backup to recover it.',actions:[
 button({label:'Import backup',key:'recover-import',onClick:()=>ctx.run('import-backup')}),
 button({label:'Save unreadable data',kind:'ghost',key:'recover-save',onClick:()=>ctx.run('export-recovery')}),
 button({label:'Start empty',kind:'ghost',key:'recover-empty',onClick:()=>ctx.run('start-empty')})]});
// The scratchpad on Home is the single note of v0.2. It stays one text, listed after the notes.
export const noteList=space=>[...space.notes,...(space.note.trim()?[{id:'scratchpad',body:space.note,scratchpad:true}]:[])];
export const SCOPES=[{bit:1,label:'Notes',icon:'notes'},{bit:2,label:'Task titles',icon:'tasks'}];
export const scopeText=scope=>scope===3?'Reads notes and task titles':scope===2?'Reads task titles':'Reads notes';
