// CHROMIUM=... node tools/models/check.cjs guide.html game3d.html [output-directory]
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {C}=require('./draft.cjs');
const [viewer,game,out]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 for(const [w,h,mobile,embedded] of [[1365,850,false,false],[390,844,true,false],[390,844,true,true]]){
  const p=await browser.newPage({offline:true,hasTouch:mobile,viewport:{width:w,height:h}});
  p.setDefaultTimeout(30000);
  const errors=[];
  p.on('pageerror',e=>{console.log('error',e.message.slice(0,170));errors.push(e.message);});
  await p.addInitScript(disableGL=>{
    if(disableGL){
      const orig=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(name,...a){return name==='webgl2'?null:orig.call(this,name,...a);};
    }
    let last;
    window.distance=window.taps=window.clicks=0;
    addEventListener('pointermove',e=>{
      if(last)window.distance+=Math.hypot(last[0]-e.clientX,last[1]-e.clientY);
      last=[e.clientX,e.clientY];
    });
    addEventListener('click',()=>window.clicks++);
    addEventListener('touchstart',()=>window.taps++);
  },mobile&&!embedded);
  const hit=s=>mobile?p.tap(s):p.click(s);
  const snap=async name=>{if(out)await p.screenshot({path:out+'/'+name+w+(embedded?'game':'')+'.png'});};
  await p.goto(pathToFileURL(embedded?game:viewer).href+'?view=3');
  if(embedded){await p.locator('#loading').waitFor({state:'hidden'});await hit('#setup');await hit('#openBook');}
  if(!mobile)await p.mouse.move(682,425);
  await hit('[data-id="11"]');await hit('[data-action="inspect"]');
  await p.locator('.sheet svg').waitFor({state:'attached'});
  console.log({w,embedded},'list to solid',await p.evaluate(()=>({clicks,taps,distance})));
  await hit('[data-key="sheet"]');
  console.log('to drawing',await p.evaluate(()=>({clicks,taps,distance})));
  await snap('drawing');
  await hit('[data-key="next"]');
  await p.locator('.sheet svg').waitFor({state:'visible'});
  assert.match(await p.locator('.header strong').innerText(),/プリン/);
  await hit('[data-key="model"]');
  await hit('[data-key="under"]');
  await hit('[data-key="default"]');
  await snap('object');
  if(!embedded){
    for(const key of ['cad','glb']){
     const [download]=await Promise.all([p.waitForEvent('download'),hit('[data-key='+key+']')]);
     const data=fs.readFileSync(await download.path());
     console.log(download.suggestedFilename(),data.length);
     if(key==='cad')C.valid(JSON.parse(data));else assert.equal(data.readUInt32LE(8),data.length);
    }
    if(!mobile){
      const a=await p.locator('.workbench canvas').boundingBox();
      await p.mouse.move(a.x+a.width*.5,a.y+a.height*.5);await p.mouse.down();
      await p.mouse.move(a.x+a.width*.8,a.y+a.height*.8,{steps:5});await p.mouse.up();
      await snap('after');
    }
  }
  await hit('[data-key="close"]');
  await p.locator('.inspector').waitFor({state:'detached'});
  assert.match(await p.locator('.profile h2').innerText(),/プリン/);
  await snap('catalog');
  if(embedded){await hit('[data-action="launch"]');assert.equal(await p.evaluate(()=>live(0)[0].p.id),84);}
  assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
