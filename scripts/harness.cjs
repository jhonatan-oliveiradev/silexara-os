// Shared by the browser checks. Runs each check in its own clean profile, several at a time.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const url='file://'+path.resolve(__dirname,'../SILEXARA-OS-0.3.html'),design=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/design.json'),'utf8'));
async function run(name,checks){
 const only=process.argv[2]??'',list=Object.entries(checks).filter(([k])=>k.includes(only)),browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});let failed=0;
 const one=async([title,check])=>{
  const errors=[];let context;
  const open=async({state=design,storage={},size=[1440,900],...options}={})=>{
   context=await browser.newContext({viewport:{width:size[0],height:size[1]},acceptDownloads:true,timezoneId:'UTC',...options});context.setDefaultTimeout(5000);
   const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()));
   const seed={...(state?{'silexara:state:v2':JSON.stringify(state)}:{}),...storage};
   await p.goto(url);await p.waitForSelector('html[data-ready=true]');
   // Under load, Chromium can reload a file:// page before it has kept what was just stored. Then the data is stored again.
   for(let n=0;n<5;n++){
    await p.evaluate(s=>{localStorage.clear();for(const[k,v]of Object.entries(s))localStorage.setItem(k,v)},seed);await p.reload();await p.waitForSelector('html[data-ready=true]');
    if(await p.evaluate(keys=>keys.every(k=>localStorage.getItem(k)!=null),Object.keys(seed)))return p;
   }
   throw new Error('The test data was not stored.')};
  try{await check(open,errors);if(errors.length)throw new Error('Page errors: '+errors.join(' | '));console.log('ok   '+title)}
  catch(e){failed++;console.log('FAIL '+title+'\n     '+String(e.stack).split('\n').slice(0,14).join('\n     '))}
  finally{await context?.close()}
 };
 const queue=[...list];await Promise.all(Array.from({length:4},async()=>{while(queue.length)await one(queue.shift())}));await browser.close();
 console.log(`${name}: ${list.length-failed} of ${list.length} passed`);process.exitCode=failed?1:0;
}
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('silexara:state:v2')));
const settle=p=>p.waitForFunction(()=>!document.getAnimations().some(a=>a.playState==='running'));
module.exports={run,saved,settle,design,url};
