'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../physics');
const {Arenas,Skills}=require('../arenas');
const {list}=require('../roster');
function world(extra={}){return P.create({...P.defaults(),...extra});}
function play(m,action){
  assert.equal(P.launch(m,action),true,JSON.stringify(action));
  while(P.tick(m)){}
  assert.ok(m.ticks<=1800,'unsettled shot');
  for(const p of m.pieces)assert.ok(Number.isFinite(p.x+p.y+p.a));
  return P.finish(m);
}
function line(options={}){
  const m=world(options);
  Object.assign(m.pieces[0],{x:250,y:310,a:0});
  Object.assign(m.pieces[1],{x:780,y:310,a:0});
  return m;
}
test('all fighters can start on every stage and in every team size',()=>{
  assert.equal(list.length,179);
  for(const [id,f] of list.entries()){
    assert.equal(f.id,id);assert.ok(f.mass>0 && f.drag>0 && f.bounce>=0 && f.soft>=0);
    for(const stage of Arenas)for(let size=1;size<=4;size++){
      const team=Array(4).fill(id);
      const m=world({size,arena:stage.id,sides:[team,team]});
      for(const [i,p] of m.pieces.entries()){
        assert.ok(!P.outside(p.x,p.y,stage));
        for(const q of [...m.pieces.slice(i+1),...m.blocks]){
          assert.equal(P.contact(p,q),null,stage.name+' '+p.name);
        }
      }
    }
  }
});
test('all initial eraser layouts are clear, including alternate starts',()=>{
  for(const stage of Arenas)for(let round=0;round<5;round++)for(let size=1;size<=4;size++){
    const team=Array(4).fill(0);
    const m=P.create({...P.defaults(),size,arena:stage.id,sides:[team,team]},round);
    assert.equal(m.turn,round%2);
    for(const [i,p] of m.pieces.entries())for(const q of [...m.pieces.slice(i+1),...m.blocks]){
      assert.equal(P.contact(p,q),null);
    }
  }
});
test('one selected ally per turn, no enemy or fallen selection, friendly collisions',()=>{
  const m=world({size:3});
  const [blue,ally,other]=m.pieces;
  Object.assign(ally,{x:160,y:300,a:0});Object.assign(blue,{x:330,y:300,a:0});
  other.out=true;
  assert.equal(P.launch(m,{i:2}),false);
  assert.equal(P.launch(m,{i:3}),false);
  assert.ok(P.launch(m,{i:1,power:.3}));
  assert.equal(P.launch(m,{i:0}),false);
  while(P.tick(m)){}
  assert.ok(blue.x>330);
  assert.equal(P.finish(m),null);
  assert.equal(m.turn,1);
  assert.equal(P.launch(m,{i:0}),false);
  play(m,{i:5,power:.12,angle:Math.PI});
  assert.equal(m.turn,0);assert.equal(m.ply,2);
});
test('first casualty, captain and elimination rules distinguish the same position',()=>{
  const {pieces:p}=world({size:3});
  p[4].out=true;
  assert.equal(P.outcome(p,'first'),0);
  assert.equal(P.outcome(p,'captain'),null);
  p[3].out=true;
  assert.equal(P.outcome(p,'captain'),0);
  assert.equal(P.outcome(p),null);
  p[0].out=true;
  assert.equal(P.outcome(p,'captain'),'draw');
  assert.equal(P.outcome(p,'first'),'draw');
  p[5].out=true;
  assert.equal(P.outcome(p),0);
  p[1].out=p[2].out=true;
  assert.equal(P.outcome(p),'draw');
});
test('permission lists, one use per army per round, fresh stock on the next round',()=>{
  const m=world({allowed:['dash']});
  for(const key of Object.keys(Skills))if(key!=='dash')assert.equal(P.launch(m,{key,i:0}),false);
  assert.equal(play(m,{key:'dash',i:0,power:.1}),null);
  assert.ok(P.available(m,'dash'));
  play(m,{key:'dash',i:1,power:.1});
  assert.equal(P.launch(m,{key:'dash',i:0}),false);
  assert.ok(P.available(P.create(m.config,1),'dash'));
});
test('wide desk, downhill drift, ridge and ice all affect play',()=>{
  const run=arena=>{
    const m=world({arena}),[p,q]=m.pieces,{x,y}=p,copy={...q};
    play(m,{i:0,power:.23});
    assert.equal(q.x,copy.x);assert.equal(q.y,copy.y);
    return [p.x-x,p.y-y];
  };
  assert.ok(Arenas[1].w*Arenas[1].h>1.9*Arenas[0].w*Arenas[0].h);
  assert.ok(run(2)[1]>10);
  assert.ok(run(7)[0]<run(0)[0]);
  assert.ok(run(4)[0]>run(0)[0]*1.8);
});
test('jump clears the central pit and airborne pieces pass over an obstacle',()=>{
  const run=key=>{
    const m=world({arena:6});
    Object.assign(m.pieces[0],{x:412,y:341,a:0});
    return play(m,{key,i:0,power:.55});
  };
  assert.equal(run('normal'),1);assert.equal(run('jump'),null);
  for(const key of ['normal','jump']){
    const m=world({arena:3,pin:true}),p=m.pieces[0];
    Object.assign(p,{x:420,y:360,a:0});
    P.launch(m,{key,i:0,power:.7});
    for(let t=0;t<21;t++)P.tick(m);
    assert.equal(p.vx>0,key==='jump');
  }
});
test('bumper sends the incoming piece back faster',()=>{
  const m=world({arena:5}),p=m.pieces[0];
  Object.assign(p,{x:m.stage.w/2-p.hx-42,y:m.stage.h/2,a:0});
  P.launch(m,{i:0,power:.5});const v=p.vx;P.tick(m);
  assert.ok(p.vx < -v);
});
test('spin requires both ends, release changes direction and thumb pressure increases torque',()=>{
  function spin(release,load,braced=false){
    const m=line(),p=m.pieces[0];
    assert.ok(P.launch(m,{key:'spin',i:0,power:.38,left:load,right:load,release,braced}));
    const rate=p.spin;while(P.tick(m)){}
    return [rate,p.y-310];
  }
  assert.equal(P.launch(line(),{key:'spin',i:0,release:1,left:0,right:1}),false);
  assert.ok(spin(1,1)[1]>0 && spin(-1,1)[1]<0);
  assert.ok(spin(1,1,true)[0]>spin(1,1)[0]);
  assert.ok(spin(1,1)[0]>spin(1,.4)[0]);
});
test('pressing holds through one opposing turn and a weak grip can break',()=>{
  for(const power of [.23,1]){
    const m=line(),p=m.pieces[0];
    play(m,{key:'stick',i:0,power});
    assert.ok(p.glue>0);
    play(m,{i:1,angle:Math.PI,power:1});
    assert.equal(p.x===250,power===1);assert.equal(p.glue,0);
  }
});
test('spring clicks and dash increase speed, rocket pencil can win without moving',()=>{
  const speed=(key,clicks)=>{
    const m=line();P.launch(m,{i:0,key,clicks,power:.7});return m.pieces[0].vx;
  };
  assert.ok(speed('normal')<speed('pen',1));
  assert.ok(speed('pen',1)<speed('pen',2)&&speed('pen',2)<speed('pen',3));
  assert.ok(Math.abs(speed('dash')/speed('normal')-1.32)<1e-6);
  const m=line();assert.equal(play(m,{key:'bolt',i:0}),0);
  assert.equal(m.pieces[0].x,250);
});
test('pinned ruler and tape reject overlaps, block the opponent, then expire',()=>{
  for(const key of ['ruler','tape']){
    const m=line({pin:true}),place={key,i:0,angle:Math.PI/2,y:310};
    assert.equal(P.launch(m,{...place,x:250}),false);
    assert.equal(P.launch(m,{...place,x:0}),false);assert.ok(P.available(m,key));
    play(m,{...place,x:500});
    assert.equal(m.blocks.length+m.traps.length,1);
    play(m,{i:1,angle:Math.PI,power:.54});
    assert.equal(m.blocks.length+m.traps.length,0);
    const q=m.pieces[1];assert.ok(q.x>500);assert.equal(q.glue,0);
    if(key==='tape')assert.ok(q.x<=595);
    else assert.ok(q.x>640);
  }
});
test('AI plays legal moves across all arenas with each victory rule',()=>{
  let seed=8723;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(const {id:arena} of Arenas)for(const win of ['all','first','captain']){
    const m=world({arena,win,size:4,allowed:win==='first'?[]:Object.keys(Skills)});
    for(let j=0;j<6;j++){
      const before=structuredClone(m);
      const action=P.choose(m,j%3,rand);
      assert.deepEqual(m,before);
      assert.ok(P.available(m,action.key));
      if(play(m,action)!==null)break;
    }
  }
});
test('spin and slope guides match the actual free trajectory without spending a move',()=>{
  for(const arena of [0,2,7]){
    const m=world({arena}),initial=structuredClone(m);
    const action={i:0,key:'spin',power:.38,angle:0,release:1,left:.7,right:.84,braced:true};
    const path=P.trace(m,action);
    assert.deepEqual(m,initial);
    assert.ok(path.length>2);
    play(m,action);
    assert.ok(P.distance(path.at(-1),m.pieces[0])<.2);
  }
});
