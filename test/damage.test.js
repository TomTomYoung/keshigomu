'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../physics');
const D=require('../damage');
const {list}=require('../roster');
const {Skills}=require('../arenas');
const make=(id,extra={})=>P.create({...P.defaults(),span:3,sides:[[id,0],[0,0]],...extra});
function play(m,a){
  assert.ok(P.launch(m,a),JSON.stringify(a));
  while(P.tick(m)){}
  assert.ok(m.ticks<=1800);
  return P.finish(m);
}
test('force increases finger damage, dense iron hurts more and moderate blows accumulate',()=>{
  for(const p of list){
    const pain=power=>D.handAfter(D.hands()[0],p,'normal',power).pain;
    assert.ok(pain(.3)<=pain(.6)&&pain(.6)<pain(1),p.name);
  }
  for(const id of [119,167,168,172]){
    assert.equal(D.handAfter(D.hands()[0],list[id],'spot',1).pain,100);
  }
  let h=D.hands()[0];
  for(let i=0;i<3;i++)h=D.handAfter(h,list[0],'normal',1);
  assert.deepEqual(h,{pain:60,locked:true});
  assert.equal(D.turns(h),2);
});
test('iron locks the whole side for three own turns, including spot, spin and boost',()=>{
  const m=make(167,{size:2,allowed:[]});
  assert.equal(play(m,{i:0,angle:0,power:1}),null);
  assert.equal(m.hands[0].pain,100);
  for(const n of [3,2,1]){
    assert.equal(play(m,{i:2,power:.08,angle:Math.PI}),null);
    assert.equal(D.turns(m.hands[0]),n);
    const before=structuredClone(m);
    for(const key of ['normal','spot','spin','dash','jump']){
      assert.equal(P.available(m,key),false);
      assert.equal(P.launch(m,{i:1,key,spot:{x:0,y:0},release:1,left:1,right:1}),false);
    }
    assert.equal(P.choose(m,2).key,'rest');
    assert.deepEqual(m,before);
    assert.equal(play(m,{i:1,key:'rest'}),null);
  }
  assert.equal(m.hands[0].pain,0);
  play(m,{i:2,power:.08,angle:Math.PI});
  assert.ok(P.launch(m,{i:1,power:.08}));
});
test('all six tools work during recovery, no charge on invalid placements or previews',()=>{
  assert.deepEqual(D.items,Object.keys(Skills).slice(3));
  for(const key of D.items){
    const m=make(167),act={i:0,key,angle:0,x:1440,y:900,power:.23,clicks:2};
    m.hands[0]={pain:100,locked:true};
    assert.ok(!P.available(m,'dash')&&!P.available(m,'jump'));
    const before=structuredClone(m);
    if(!['pen','bolt'].includes(key))assert.equal(P.launch(m,{...act,x:-10}),false);
    P.trace(m,act);P.preview(m,act);P.choose(m,0,()=>.4);
    assert.deepEqual(m,before);
    assert.equal(play(m,act),null);
    assert.deepEqual(m.hands[0],{pain:66,locked:true});
    assert.deepEqual(m.used[0],[key]);
    assert.deepEqual(m.hands[1],D.hands()[1]);
    const healthy=make(167);
    assert.ok(P.launch(healthy,{...act,power:1}));
    assert.equal(healthy.hands[0].pain,0);
  }
});
test('80% remains playable, fractional excess retires, fire and cracks combine',()=>{
  const m=make(0),p=m.pieces[0];
  p.mass=.2;
  assert.equal(P.broken(p),80);
  assert.ok(P.launch(m,{i:0,power:.1}));
  assert.ok(!p.out);
  assert.ok(!D.retired(D.damage(.4,50)));
  assert.ok(D.retired(D.damage(.39999,50)));
  const cracked=make(11);
  const shot={i:0,power:.9};
  const predicted=P.forecast(cracked,shot).damage;
  assert.ok(predicted>80&&predicted<100);
  assert.equal(play(cracked,shot),1);
  assert.equal(P.broken(cracked.pieces[0]),predicted);
  const hi=make(0);
  hi.pieces[0].mass=.1999;
  assert.equal(play(hi,{i:0,power:.1}),1);
  assert.ok(hi.pieces[0].retired);
  assert.equal(hi.retirements[0].loss,81);
  assert.equal(hi.curds.length,0);
});
test('a full shot can crush tofu in place without contact and resolves all victory rules',()=>{
  for(const win of ['all','captain','first']){
    const m=make(11,{size:2,win}),p=m.pieces[0],at={x:p.x,y:p.y};
    const act={i:0,power:1,angle:0};
    const before=structuredClone(m);
    assert.deepEqual(P.trace(m,act),[]);
    assert.ok(P.preview(m,act)[0].out);
    assert.deepEqual(m,before);
    assert.equal(play(m,act),win==='all'?null:1);
    assert.equal(m.curds.length,1);
    assert.equal(m.curds[0].x,at.x);assert.equal(m.curds[0].y,at.y);
    assert.ok(m.debris.length>0&&p.out&&p.retired);
    assert.equal(P.survivors(m.pieces,0).length,1);
    assert.equal(P.create(m.config,1).curds.length,0);
  }
});
test('chips and cracks together can retire a struck piece, with a single patch',()=>{
  const m=make(0),[p,q]=m.pieces;
  const fresh=make(11).pieces[0];
  Object.assign(q,fresh,{x:490,y:310,a:0,side:1,index:1,cracks:79});
  Object.assign(p,{x:250,y:310,a:0});
  assert.equal(play(m,{i:0,power:.55}),0);
  assert.equal(m.curds.length,1);
  assert.ok(q.out&&q.retired&&m.debris.length);
});
test('curd terrain persists independently of loose chips, brakes either side, jump clears it',()=>{
  const m=make(11,{size:2});
  play(m,{i:0,power:1});
  for(let i=0;i<8;i++)P.finish(m);
  assert.equal(m.curds.length,1);
  // Isolate the patch by removing the independently movable fragments.
  m.debris=[];
  const {x,y}=m.curds[0];
  for(const i of [1,2]){
    const p=m.pieces[i];m.turn=p.side;
    Object.assign(p,{x,y,a:0});
    const distance=key=>P.preview(m,{i,key,power:.38,angle:0})[i].x-x;
    const path=P.trace(m,{i,power:.38,angle:0});
    assert.ok(path.some(q=>q.ground==='mash'));
    const slow=distance('normal'),jump=distance('jump');
    const zones=m.curds;m.curds=[];
    const dry=distance('normal');m.curds=zones;
    assert.ok(slow<dry*.4&&jump>slow*2);
    assert.ok(Math.abs(path.at(-1).x-x-slow)<1);
    p.y+=440;
  }
});
test('firm tofu withstands more than silken, pen spares only the hand, CPU avoids self-destruction',()=>{
  const silk=make(11),firm=make(12);
  assert.ok(P.forecast(silk,{i:0,power:.84}).damage>P.forecast(firm,{i:0,power:.84}).damage);
  for(const id of [8,11,12,15,26,34,84,111]){
    const m=make(id);
    const action=P.choose(m,0,()=>.99);
    assert.ok(!D.retired(P.forecast(m,action).damage));
    assert.equal(play(m,{i:0,key:'pen',clicks:3,power:.85}),1);
    assert.equal(m.hands[0].pain,0);
    assert.equal(m.curds.length,D.tofu(id)?1:0);
  }
});
