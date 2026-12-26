'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../physics');
const R=require('../roster');
const Shape=require('../geometry');
const {Arenas,Skills}=require('../arenas');
function pair(id=0,red=0,span=3){
  const m=P.create({...P.defaults(),span,allowed:[],sides:[[id],[red]]});
  const [p,q]=m.pieces;
  Object.assign(p,{x:365,y:450,a:0});Object.assign(q,{x:2550,y:1000,a:0});
  return m;
}
function go(m,a={}){
  assert.ok(P.launch(m,{i:m.turn,power:.41,angle:0,...a}));
  while(P.tick(m)){}
  assert.ok(m.ticks<=1800);
  return P.finish(m);
}
function distance(type,id=0){
  const m=pair(id),[p]=m.pieces;
  if(type)m.stage.zones=[{x:474,y:450,rx:105,ry:75,type}];
  go(m);return p.x-365;
}
test('31 new profiles include 14 new erasers and solid outline data',()=>{
  assert.equal(R.list.filter(p=>p.group===11).length,15);
  const names=new Set(R.list.map(p=>p.name));
  assert.equal(names.size,179);
  for(const {id} of R.list.slice(148)){
    const m=pair(id),[p]=m.pieces;
    assert.ok(p.inertia>0&&p.model&&p.trait);
    assert.ok(Shape.radius(p)>0);assert.ok(Number.isFinite(p.drag*p.mass));
  }
  assert.ok(distance('',166)>distance('',165)*5);
  assert.ok(distance('',173)>distance('',174));
  assert.ok(R.list[162].bounce>R.list[163].bounce);
});
test('L notch and missing corners do not collide with a small circular object',()=>{
  for(const id of [153,155,156,160,161]){
    const m=pair(id),[p]=m.pieces,at=(x,y)=>({x:p.x+x-p.cx,y:p.y+y-p.cy,r:4,hx:4,hy:4,a:0});
    const corner=at(p.hx-7,-p.hy+7);
    assert.equal(P.contact(p,corner),null,p.name);
    const solid=at(id===155?-45:0,0);
    const a=P.contact(p,solid),b=P.contact(solid,p);
    assert.ok(a&&b);assert.ok(Math.abs(a.nx+b.nx)<1e-6);
  }
  const m=pair(155),[L,block]=m.pieces;
  Object.assign(block,{x:L.x+32,y:L.y-30,a:0,hx:12,hy:8});
  assert.equal(P.contact(L,block),null);
  block.x-=58;assert.ok(P.contact(L,block));
});
test('the same hit above and below the centre reverses angular impulse, a centre hit goes straight',()=>{
  const hit=(id,x,y)=>{
    const m=pair(id);assert.ok(P.launch(m,{i:0,key:'spot',spot:{x,y},power:.43,angle:0}));return m.pieces[0];
  };
  const upper=hit(0,-73,-33),lower=hit(0,-73,33),straight=hit(0,-73,0);
  assert.ok(upper.spin>0&&lower.spin===-upper.spin);
  assert.equal(Math.abs(straight.spin),0);assert.ok(straight.vx>upper.vx);
  const force=upper.mass*upper.vx;
  assert.ok(Math.abs(upper.inertia*upper.spin-force*33)<.0001);
  const bad=pair();assert.equal(P.launch(bad,{i:0,key:'spot',spot:{x:820,y:510}}),false);
  assert.equal(P.launch(bad,{i:0,key:'spot'}),false);
});
test('offset core changes leverage around the true pivot, including when rotated',()=>{
  const m=pair(159),[p]=m.pieces;
  assert.ok(P.launch(m,{i:0,power:.48,angle:Math.PI/2}));
  assert.ok(p.spin<0);
  const other=pair(159);
  assert.ok(P.launch(other,{i:0,key:'spot',spot:{x:0,y:0},power:.48,angle:Math.PI/2}));
  assert.equal(Math.abs(other.pieces[0].spin),0);
  p.a=Math.PI/2;
  assert.ok(Math.abs(Shape.lever(p,{x:24,y:0},0)+24)<1e-7);
});
test('spot and spin are reusable even with all skills disabled',()=>{
  const m=pair();assert.equal(Skills.spin,undefined);
  for(const key of ['spin','spin','spin','spot','spot','spot']){
    go(m,{key,angle:m.turn?Math.PI:0,power:.09,left:.36,right:.57,release:1,spot:{x:0,y:14}});
    assert.deepEqual(m.used,[[],[]]);
  }
  assert.equal(P.available(m,'spin'),true);assert.equal(P.available(m,'dash'),false);
});
test('each roster entry accepts the projected tap including soft, cut and concave shapes',()=>{
  for(const {id,name} of R.list){
    const m=pair(id),[p]=m.pieces,spot=Shape.spot(p,120,-100);
    assert.ok(P.launch(m,{i:0,key:'spot',spot,power:.51,angle:.43}),name);
    assert.ok(Number.isFinite(p.vx+p.vy+p.spin),name);
  }
});
test('water, sand and glue modify travel, fire consumes material on identical shots',()=>{
  const dry=distance();
  assert.ok(distance('water')>dry*1.45);const m=pair();m.stage.zones=[{x:474,y:450,rx:105,ry:75,type:'fire'}];
  go(m);assert.ok(m.pieces[0].damage>.2&&m.pieces[0].mass<1);
  assert.ok(distance('sand')<dry*.4);assert.ok(distance('glue')<dry*.33);
});
test('magnetic field bends a ferrous shot, not aluminium or brass, and also bends its preview',()=>{
  for(const id of [119,159,167,168,169,170,171,172,173,175]){
    const m=pair(id),[p]=m.pieces;
    m.stage.zones=[{x:530,y:540,rx:230,ry:230,type:'magnet'}];
    const before=structuredClone(m);
    const path=P.trace(m,{i:0,power:.55,angle:0});
    assert.deepEqual(m,before);
    go(m,{power:.55});
    assert.ok(Math.abs(path.at(-1).y-p.y)<.5,p.name);
    assert.equal(p.y>459,!!p.magnet,p.name);
  }
});
test('slime turns sticky, wax slips, glue brakes, and marks age out with turns',()=>{
  for(const id of [116,176,177]){
    const m=pair(id),[p,q]=m.pieces;
    go(m,{power:.67});
    assert.ok(m.marks.length>7);
    const old=structuredClone(m);
    const run=age=>{
      const n=structuredClone(old);
      n.ply=age;n.pieces[0].y=1500;
      Object.assign(n.pieces[1],{x:365,y:450});
      const start=structuredClone(n);
      P.preview(n,{i:1,power:.42,angle:0});
      assert.deepEqual(n,start);
      go(n,{power:.42});return n.pieces[1].x-365;
    };
    if(id===116){assert.ok(run(1)>430);assert.ok(run(2)<110);}
    if(id===176)assert.ok(run(1)<80);
    if(id===177)assert.ok(run(1)>450);
    assert.ok(p.x>365);assert.equal(q.x,2550);
    for(let j=1;j<5;j++){m.moving=true;P.finish(m);}
    assert.equal(m.marks.length,0);
  }
});
test('loose tofu reduces enemy speed more than the same crumb of an ally',()=>{
  function speed(side){
    const m=pair(0,11),[p,q]=m.pieces;
    const piece=structuredClone(q);
    Object.assign(piece,{side,x:509,y:p.y,slot:-1,chunk:true,mass:.09});
    m.debris.push(piece);
    assert.ok(P.launch(m,{i:0,power:.55,angle:0}));
    for(let i=0;i<6;i++)P.tick(m);
    return p.vx;
  }
  assert.ok(speed(1)<.82*speed(0));
});
test('stationery has collision bodies and all six new desks contain the advertised interactions',()=>{
  const m=P.create({...P.defaults(),arena:9});
  assert.deepEqual(new Set(m.blocks.map(b=>b.kind)),new Set(['ruler','roll','case','sharpener','clip']));
  for(const b of m.blocks){
    const [p]=m.pieces;p.x=b.x;p.y=b.y;
    assert.ok(P.contact(p,b));
  }
  for(const [i,t] of ['water','fire','sand','magnet'].entries())assert.ok(Arenas[10+i].zones.some(z=>z.type===t));
  assert.deepEqual(new Set(Arenas[14].zones.map(z=>z.type)),new Set(['water','fire','sand','glue','magnet']));
});
