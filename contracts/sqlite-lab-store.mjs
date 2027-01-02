// Node 24 laboratory adapter only. The caller supplies a trusted, private lab
// path, never a renderer path. No production database or IPC is connected.
import {DatabaseSync} from 'node:sqlite';
import {HostError} from './protocol.mjs';
import {parseLocalState} from './portable-state.mjs';
const fail=(code,message)=>{throw new HostError(code,message)};
const unavailable=()=>fail('UNAVAILABLE','Local state storage unavailable.');
export function openLabStore(path){
 let db;
 try{
  db=new DatabaseSync(path);
  db.exec('PRAGMA busy_timeout=1500; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;');
  db.exec('CREATE TABLE IF NOT EXISTS local_state (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL CHECK(revision>=0 AND revision<=9007199254740991), payload TEXT NOT NULL) STRICT');
 }catch{try{db?.close()}catch{}unavailable()}
 let closed=false;
 const safe=fn=>{if(closed)unavailable();try{return fn()}catch(e){if(e instanceof HostError)throw e;unavailable()}};
 const pack=state=>{const payload=JSON.stringify(state);const validated=parseLocalState(payload);return {payload,revision:validated.revision}};
 return Object.freeze({
  load(){return safe(()=>{const row=db.prepare('SELECT revision,payload FROM local_state WHERE id=1').get();if(!row)return null;let value;try{value=parseLocalState(row.payload)}catch{unavailable()}if(value.revision!==row.revision)unavailable();return value})},
  initialize(state){const {payload,revision}=pack(state);if(revision!==0)fail('INVALID_INPUT','Initial state must have revision zero.');return safe(()=>db.prepare('INSERT INTO local_state(id,revision,payload) VALUES(1,?,?) ON CONFLICT(id) DO NOTHING').run(revision,payload).changes===1)},
  commit(expectedRevision,next){const {payload,revision}=pack(next);if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||revision!==expectedRevision+1)fail('INVALID_INPUT','Invalid revision increment.');return safe(()=>db.prepare('UPDATE local_state SET revision=?,payload=? WHERE id=1 AND revision=?').run(revision,payload,expectedRevision).changes===1)},
  close(){if(!closed){db.close();closed=true}}
 });
}
