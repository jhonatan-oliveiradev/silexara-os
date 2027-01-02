// Shared by the browser checks. Runs each check in its own clean profile, several at a time.
// BROWSER=firefox or BROWSER=webkit runs the same checks in the other engines. The default is Chromium.
const playwright=require('playwright'),fs=require('node:fs'),path=require('node:path');
const engine=process.env.BROWSER||'chromium';if(!['chromium','firefox','webkit'].includes(engine))throw new Error('Unknown BROWSER: '+engine);
const url='file://'+path.resolve(__dirname,'../SILEXARA-OS-0.3.html'),design=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/design.json'),'utf8'));
async function run(name,checks){
 const only=process.argv[2]??'',list=Object.entries(checks).filter(([k])=>k.includes(only));let failed=0,version='';
 const launch=()=>playwright[engine].launch({executablePath:engine==='chromium'&&process.env.CHROMIUM_PATH||undefined});
 const one=async([title,check],browser)=>{
  const errors=[];let context;
  const open=async({state=design,storage={},size=[1440,900],...options}={})=>{
   if(engine==='firefox')delete options.isMobile; // Playwright has no mobile mode for Firefox. Size and touch stay.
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
 // Each lane has its own browser. Firefox gives keyboard focus to one window per process, so pages that share it take focus from each other.
 const queue=[...list];await Promise.all(Array.from({length:Math.min(4,list.length)},async()=>{const browser=await launch();version=browser.version();while(queue.length)await one(queue.shift(),browser);await browser.close()}));
 console.log(`${name}, ${engine} ${version}: ${list.length-failed} of ${list.length} passed`);process.exitCode=failed?1:0;
}
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('silexara:state:v2')));
const settle=p=>p.waitForFunction(()=>!document.getAnimations().some(a=>a.playState==='running'));
module.exports={engine,run,saved,settle,design,url};
