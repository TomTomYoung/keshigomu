// Run against the three generated, offline HTML files.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const Roster=require('../roster');
const [guide,two,three]=process.argv.slice(2).map(s=>pathToFileURL(s).href);
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errors=[];
 try{
  async function page(width,height,touch,url){
    const p=await b.newPage({offline:true,viewport:{width,height},hasTouch:touch});
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(40000);
    await p.addInitScript(()=>{
      window.measure={clicks:0,taps:0,distance:0};
      let last=null;
      addEventListener('pointermove',e=>{
        if(last) measure.distance+=Math.hypot(e.clientX-last.x,e.clientY-last.y);
        last={x:e.clientX,y:e.clientY};
      });
      addEventListener('click',()=>measure.clicks++);
      addEventListener('touchstart',()=>measure.taps++);
    });
    await p.goto(url);
    return p;
  }
  const p=await page(1365,850,false,guide);
  assert.equal(await p.locator('.tile').count(),179);
  await p.mouse.move(682,425);
  await p.click('[data-id="116"]');
  await p.click('[data-action=compare]');
  await p.click('[data-id="84"]');
  await p.click('[data-dim="3"]');
  console.log('Desktop, 1365x850: compare and switch to 3D',await p.evaluate(()=>measure));
  assert.equal(await p.locator('h2').innerText(),'カスタードプリン');
  assert.match(await p.locator('.go').getAttribute('href'),/keshigomu-3d\/\?fighter=84&rival=116$/);
  assert.equal(await p.locator('.records small').count(),2);
  await p.click('.fav');
  await p.click('[data-filter=fav]');
  assert.equal(await p.locator('.tile').count(),1);
  await p.click('[data-action=unpin]');
  await p.click('[data-action=clear]');
  for(const d of [3,2]){
    await p.click('[data-dim="'+d+'"]');
    const check=await p.evaluate(()=>{
      const root=document.getElementById('guideRoot').shadowRoot;
      const tiles=[...root.querySelectorAll('.tile')];
      return tiles.map(tile=>{
        tile.click();
        const desc=root.querySelector('.bio').textContent;
        const current=+tile.dataset.id;
        if(/NaN|undefined/.test(desc)||!desc.includes(Roster.list[current].name))return -1;
        return current;
      });
    });
    assert.equal(new Set(check).size,179);
    assert(!check.includes(-1));
    await p.selectOption('#order','2');
    assert.equal(await p.locator('.tile').first().getAttribute('data-id'),String(d===3?140:166));
    await p.click('[data-action=clear]');
    await p.click('[data-filter=tofu]');
    assert.equal(await p.locator('.tile').count(),d===3?12:21);
    await p.click('[data-action=clear]');
  }
  await p.fill('input','ふた');
  assert.equal(await p.locator('.tile').count(),2);
  await p.fill('input','179');
  assert.equal(await p.locator('h2').innerText(),'棒磁石');
  await p.fill('input','該当なし');
  assert.equal(await p.locator('.tile').count(),0);
  await p.click('.empty button');
  let total=0;
  for(let g=0;g<Roster.groups.length;g++){
    await p.selectOption('#category',String(g));
    const n=await p.locator('.tile').count();
    assert.equal(n,Roster.list.filter(x=>x.group===g).length);
    total+=n;
  }
  assert.equal(total,179);
  await p.close();
  const phone=await page(390,844,true,guide);
  await phone.tap('[data-id="11"]');
  await phone.tap('[data-action=compare]');
  await phone.tap('[data-id="116"]');
  assert.match(await phone.locator('.go').getAttribute('href'),/keshigomu\/\?fighter=116&rival=11$/);
  console.log('Mobile, 390x844: compare two players',await phone.evaluate(()=>measure));
  await phone.tap('.back');
  assert(await phone.locator('.grid').isVisible());
  await phone.close();
  for (const d of [2,3]){
    const game=await page(390,844,true,(d===2?two:three)+'?fighter=116&rival=11');
    if(d===3)await game.locator('#loading').waitFor({state:'hidden',timeout:32000});
    const tap=s=>game.tap(s);
    const settings=d===2?'#mode':'#setup';
    await tap(settings);
    if(d===2){
      assert.deepEqual(await game.locator('.squadMini canvas').evaluateAll(a=>a.map(x=>+x.dataset.pic)),[116,11]);
      await tap('#sizes [value="3"]');
    }else{
      assert.equal(await game.inputValue('#p00'),'116');
      assert.equal(await game.inputValue('#p10'),'11');
      await game.selectOption('#count','3');
    }
    await tap('#openBook');
    await tap('[data-id="178"]');
    await game.selectOption('#place','6');
    await tap('[data-action=choose]');
    if (d===2)assert.equal(await game.locator('#squads [value="6"] canvas').getAttribute('data-pic'),'178');
    else assert.equal(await game.inputValue('#p12'),'178');
    await tap('#openBook');
    await tap('[data-id="84"]');
    await game.selectOption('#place','0');
    await tap('[data-action=launch]');
    assert.equal(await game.locator('dialog[open]').count(),0);
    await tap(settings);
    if(d===2){
      const ids=await game.locator('.squadMini canvas').evaluateAll(a=>a.map(x=>+x.dataset.pic));
      assert.equal(ids.length,6);
      assert.deepEqual([ids[0],ids[3],ids[5]],[84,11,178]);
    }else{
      assert.equal(await game.inputValue('#p00'),'84');
      assert.equal(await game.inputValue('#p12'),'178');
      assert.equal(await game.inputValue('#count'),'3');
      assert.deepEqual(await game.evaluate(()=>[0,1].flatMap(side=>pieces.filter(p=>p.side===side&&p.p).map(o=>o.p.id))),[84,116,11,11,84,178]);
    }
    console.log(d+'D lineup, launch and re-open: OK');
    await game.close();
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
