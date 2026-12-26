'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../physics');
const C=require('../curd');
const R=require('../roster');

function pair(red=11){
  const world=P.create({...P.defaults(),sides:[[0],[red]]});
  Object.assign(world.pieces[0],{x:250,y:310,a:0});
  Object.assign(world.pieces[1],{x:490,y:310,a:0});
  return world;
}
function play(world,move){
  assert.ok(P.launch(world,move));
  while(P.tick(world)){}
  assert.ok(world.ticks<1800);
  return P.finish(world);
}
function keys(p){return p.curd.nodes.map(b=>b.k).sort((a,b)=>a-b);}
test('tofu names in the roster use deformable material, erasers remain rigid',()=>{
  const items=R.list.filter(x=>x.name.includes('豆腐'));
  for(const f of items){
    const p=pair(f.id).pieces[1];
    assert.ok(p.curd,f.name);
    assert.equal(p.curd.nodes.length,C.N);
    assert.ok(p.curd.bonds.length>3*C.N);
  }
  assert.equal(pair().pieces[0].curd,undefined);
});
test('press changes footprint, height and collision, and releases after the enemy shot',()=>{
  const m=pair(),p=m.pieces[1];
  m.turn=1;
  const probe={x:p.x+p.hx+6,y:p.y,hx:3,hy:3,r:3,a:0};
  assert.equal(P.contact(p,probe),null);
  play(m,{key:'stick',i:1,power:1,spot:{x:24,y:0}});
  assert.ok(p.curd.nodes[12].z<1);
  assert.ok(P.contact(p,probe));
  assert.ok(p.glue);
  play(m,{i:0,power:.10});
  assert.equal(p.glue,0);assert.equal(p.curd.press,0);
  while(p.curd.active)C.relax(p);
  assert.equal(P.contact(p,probe),null);
});
test('subcritical hit compresses the struck patch, then dampens without mass loss',()=>{
  const m=pair(),p=m.pieces[1],original=p.mass;
  P.launch(m,{i:0,power:.46});
  let found=false;
  while(P.tick(m,patch=>{
    assert.ok(patch.food);
    assert.ok(!patch.broken);
    const near=p.curd.nodes[24],far=p.curd.nodes[31];
    assert.ok(near.x-near.u>far.x-far.u+2);
    found=true;
  })){}
  assert.ok(found);
  assert.equal(m.debris.length,0);assert.equal(p.mass,original);
  assert.ok(p.curd.nodes.every(n=>n.x===n.u&&n.y===n.v&&n.z===1));
  assert.ok(p.curd.crack);
});
test('silken tofu loses material on a hit which firm tofu survives, without creating mass',()=>{
  const silk=pair(),firm=pair(12);
  const p=silk.pieces[1],initial={...p};
  for(const world of [silk,firm])assert.equal(play(world,{i:0,power:.55}),null);
  assert.ok(p.mass<initial.mass&&p.inertia<initial.inertia);
  assert.ok(silk.debris.length>=2);
  assert.equal(firm.debris.length,0);
  assert.equal(firm.pieces[1].curd.nodes.length,C.N);
  const pieces=[p,...silk.debris];
  assert.deepEqual(pieces.flatMap(keys).sort((a,b)=>a-b),keys(initial));
  assert.ok(Math.abs(pieces.reduce((t,v)=>t+v.mass,0)-initial.mass)<1e-9);
  assert.ok(silk.debris.every(v=>v.mass<p.mass));
  assert.deepEqual(P.survivors(silk.pieces,1),[p]);
  assert.equal(P.launch(silk,{i:2}),false);
  const fragment=silk.debris[0],x=fragment.x;
  play(silk,{i:1,angle:Math.atan2(fragment.y-p.y,fragment.x-p.x),power:.34});
  assert.ok(Math.abs(fragment.x-x)>60);
});
test('off-centre impact breaks the loaded side and removes contact at the missing corner',()=>{
  const models=[-1,1].map(sign=>{
    const m=pair(),p=m.pieces[1];
    m.pieces[0].y+=sign*50;
    assert.equal(play(m,{i:0,power:.61}),null);
    const lost=m.debris.flatMap(keys);
    assert.ok(lost.length>0);
    const meanRow=lost.reduce((t,k)=>t+(k/C.W|0),0)/lost.length;
    assert.ok((meanRow-3)*sign>0);
    return keys(p);
  });
  assert.notDeepEqual(...models);
  const m=pair(),p=m.pieces[1];
  play(m,{i:0,power:.55});
  const blank=m.debris[0].curd.nodes[0].k,b=p.curd.nodes[0];
  const x=b.u+(blank%C.W-b.k%C.W)*C.D,y=b.v+((blank/C.W|0)-(b.k/C.W|0))*C.D;
  const point={x:p.x+Math.cos(p.a)*x-Math.sin(p.a)*y,y:p.y+Math.sin(p.a)*x+Math.cos(p.a)*y,r:2,hx:2,hy:2,a:0};
  assert.equal(P.contact(p,point),null);
});
test('the AI and aim preview use isolated copies, and a fresh round restores the block',()=>{
  const m=pair();
  play(m,{i:0,power:.55});
  const before=structuredClone(m);
  const a=P.choose(m,1,()=>.36);
  P.trace(m,a);P.preview(m,a);
  assert.deepEqual(m,before);
  const fresh=P.create(m.config,1);
  assert.equal(fresh.debris.length,0);
  assert.equal(C.percent(fresh.pieces[1]),100);
});
