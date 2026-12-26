'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const Physics=require('../physics'),FX=require('../effects'),Roster=require('../roster');
const sheet={complete:true,naturalWidth:2048};
const view={tall:false,s:1,x:0,y:0,box:{x:0,y:0,w:1000,h:620}};
const point=(x,y)=>({x,y});
function paint(fx,v=view){
  const rows=[],positions=[],colors=[],scales=[];
  const ctx=new Proxy({
    drawImage(_,x,y){
      assert.equal(x%128,0);assert.equal(y%128,0);
      assert.ok(x>=0&&x<2048&&y>=0&&y<FX.rows.length*128);
      rows.push(FX.rows[y/128]);
    },
    translate(x,y){assert.ok(Number.isFinite(x+y));positions.push([x,y]);},
    scale(x,y){scales.push([x,y]);},
    fill(){colors.push(this.fillStyle);}
  },{get:(obj,k)=>obj[k]||(()=>{})});
  fx.front(ctx,v,point,sheet);
  return {rows,positions,colors,scales};
}
function play(a,b,angle,arena=0){
  const fx=FX.create({matches:false}),m=Physics.create({...Physics.defaults(),arena,sides:[[a],[b]]});
  const act={i:0,key:'normal',power:1,angle};
  const sim=Physics.preview(m,act),ids=new Set(),colors=new Set();
  assert.ok(Physics.launch(m,act));fx.fire(m,act);
  let moving=true;
  while(moving){
    moving=Physics.tick(m,fx.hit,p=>fx.fall(p,m));fx.step(m);
    if(m.ticks%3===0){
      const out=paint(fx);
      for(const row of out.rows)ids.add(row);
      for(const col of out.colors)colors.add(col);
      fx.advance(1/60);
    }
  }
  assert.deepEqual(m.pieces,sim);
  return {ids,colors};
}
test('screen effects preserve solver outcome, fast contact and drop emit once at their locations',()=>{
  const {ids}=play(0,0,-.5199);
  assert.deepEqual([...ids],['flash','heavy','corona','geyser']);
});
test('when slime breaks custard both colours appear, tofu uses its own crumbs',()=>{
  const {ids,colors}=play(116,84,-.4659);
  assert.ok(ids.has('split'));assert.ok(colors.has('#fcb02b'));assert.ok(colors.has('#2bf5c0'));
  assert.ok(play(167,11,-.5319).colors.has('#f6eac9'));
});
test('magnetic entry is tied to the force, water and sand emit their own particles',()=>{
  assert.ok(play(167,0,-.0594,13).ids.has('loop'));
  assert.ok(!play(169,0,-.0594,13).ids.has('loop'));
  assert.ok(play(0,0,-.191,10).colors.has('#36dfff'));
  assert.ok(play(0,0,-.192,12).ids.has('stomp'));
  assert.ok(play(0,0,-.19,11).ids.has('corona'));
});
test('spot is in body coordinates, mirrored spins and reset are visible',()=>{
  const m=Physics.create(),p=m.pieces[0],fx=FX.create({matches:false});
  fx.fire(m,{i:0,key:'spot',spot:{x:19,y:-12},power:1,angle:-.4});
  const hit=paint(fx);
  assert.deepEqual(hit.rows,['drive','quick']);
  assert.deepEqual(hit.positions[0],[p.x+19*Math.cos(p.a)+12*Math.sin(p.a),p.y+19*Math.sin(p.a)-12*Math.cos(p.a)]);
  for(const release of [-1,1]){
    fx.reset();fx.fire(m,{i:0,key:'spin',release,power:.81});
    const {rows,scales}=paint(fx);
    assert.deepEqual(rows,['orbit']);assert.deepEqual(scales.at(-1),[1,release]);
  }
  fx.advance(.6);assert.deepEqual(paint(fx).rows,[]);
});
test('reduced motion drops pending effects and suppresses new ones',()=>{
  const reduce={matches:false},fx=FX.create(reduce),m=Physics.create();
  const normal={i:0,power:1};
  fx.fire(m,normal);assert.deepEqual(paint(fx).rows,['flash']);
  reduce.matches=true;fx.advance(.016);fx.fire(m,normal);fx.pointWon(1);
  assert.deepEqual(paint(fx).positions,[]);
  reduce.matches=false;assert.deepEqual(paint(fx).positions,[]);
});
test('every roster entry can launch and has a valid contact animation',()=>{
  const fx=FX.create({matches:false});
  for(const {id} of Roster.list){
    const m=Physics.create({...Physics.defaults(),sides:[[id],[0]]});
    const [p,q]=m.pieces;
    fx.reset();fx.fire(m,{i:0,power:.9});assert.deepEqual(paint(fx).rows,['flash']);
    const h={x:421,y:305,nx:1,ny:0};
    fx.hit(h,1000,p,q);
    const expected=p.model==='metal'?['nova','quick']:[FX.reaction(h,1000,p,q)[0]];
    assert.deepEqual(paint(fx).rows,['flash',...expected]);
  }
});
