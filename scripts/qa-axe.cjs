// WCAG 2.2 A and AA rules of axe-core on every screen. axe-core is not a dependency of this repository:
// npm pack axe-core, unpack it, and run AXE=<path to axe.min.js> node scripts/qa-axe.cjs. Automated rules do not prove conformance.
const assert=require('node:assert/strict'),fs=require('node:fs'),{run,settle,design}=require('./harness.cjs');
const source=fs.readFileSync(process.env.AXE||require.resolve('axe-core/axe.min.js'),'utf8'),checks={};
// Inactive rows are left out: WCAG 1.4.3 does not apply to them.
const look=async(p,at)=>{await settle(p);await p.evaluate(source+';0');const found=await p.evaluate(()=>axe.run({exclude:[['.is-off']]},{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}).then(r=>r.violations.map(v=>`${v.id}: ${v.nodes[0].html.slice(0,120)}`)));assert.deepEqual(found,[],at)};
for(const theme of['light','dark'])for(const[name,size]of Object.entries({desktop:[1440,900],phone:[390,844]}))checks[`${name}, ${theme}`]=async open=>{
 const p=await open({state:{...design,selected:1},size,colorScheme:theme});await look(p,'home');
 for(const label of['Tasks','Notes','Files','Orla','Settings','Keyboard','Import','All workspaces','Agents']){await p.keyboard.press('Control+k');await p.keyboard.type(label);await p.keyboard.press('Enter');await look(p,label)}
 await p.getByRole('button',{name:/^Review/}).first().click();await look(p,'review');await p.keyboard.press('Escape');await settle(p);
 await p.getByRole('button',{name:/^Discard/}).first().click();await look(p,'undo notice');
 await p.keyboard.press('Control+k');await look(p,'launcher');await p.keyboard.press('Escape');await settle(p);
 if(name==='desktop'){await p.locator('#bell').click();await look(p,'notices');await p.keyboard.press('Escape');await p.locator('#ws-switch').click();await look(p,'workspace menu')}
};
for(const theme of['light','dark'])checks[`first use, ${theme}`]=async open=>{const p=await open({state:null,colorScheme:theme});for(const next of['Set up','Continue']){await look(p,next);await p.getByRole('button',{name:next,exact:true}).click()}await look(p,'comfort')};
run('Axe',checks);
