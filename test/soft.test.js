'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Soft=require('../soft');
const P=require('../physics');
const {list}=require('../roster');
const {Arenas,Board}=require('../arenas');
const make=(blue=116,red=84,span=1)=>P.create({...P.defaults(),span,sides:[[blue],[red]]});
const shot=(m,action)=>{
  assert.ok(P.launch(m,action));
  while(P.tick(m)){}
  assert.ok(m.ticks<=1800);
  return P.finish(m);
};
test('every roster entry has an explicit physical material and a matching body',()=>{
  let gel=0,curd=0,rigid=0;
  for(const {id} of list){
    const [p]=make(id).pieces;
    assert.ok(Soft.kind(id));
    if(p.curd){curd++;assert.equal(Soft.kind(id),'tofu');}
    else if(p.gel){
      assert.equal(Soft.kind(id),p.gel.type);gel++;
      const x=p.hx,old=p.gel.nodes[0].x;
      const loaded=Soft.copy(p);
      Soft.excite(loaded,0,1,null,true);
      assert.ok(loaded.hx>x);assert.equal(p.gel.nodes[0].x,old);
      assert.ok(Number.isFinite(loaded.inertia));
    }else{rigid++;assert.equal(Soft.kind(id),'rigid');}
  }
  assert.deepEqual([gel,curd,rigid],[121,21,37]);
});
test('slime stretches behind the shot, spreads across an impact and relaxes',()=>{
  const [a]=make().pieces;
  a.a=0;
  const x=a.hx,y=a.hy,stretched=Soft.copy(a);
  Soft.excite(stretched,0,1);
  assert.ok(stretched.hx>2*x);
  const tip=stretched.gel.nodes[16];
  const probe={x:a.x+tip.x,y:a.y+tip.y,hx:5,hy:5,r:5};
  assert.equal(P.contact(a,probe),null);
  assert.ok(P.contact(stretched,probe));
  Soft.hit(a,{nx:1,ny:0,x:a.x+x,y:a.y},1,920,1100);
  assert.ok(a.hy>1.3*y);assert.ok(a.gel.nodes[0].x<a.gel.nodes[0].u-20);
  for(let j=0;j<230;j++)Soft.relax(a);
  assert.equal(a.hy,y);assert.equal(a.gel.active,0);
});
test('custard top has independent inertia and its overhang can make contact',()=>{
  const [p]=make(84).pieces;
  p.a=0;
  const q=Soft.copy(p);
  Soft.excite(q,0,1);
  const lip=q.gel.nodes[40];
  const probe={x:q.x+lip.x-8,y:q.y+lip.y,r:3,hx:3,hy:3};
  assert.equal(P.contact(p,probe),null);assert.ok(P.contact(q,probe));
  let min=0,max=0;
  for(let i=0;i<180;i++){
    Soft.relax(q);min=Math.min(min,q.gel.capX);max=Math.max(max,q.gel.capX);
  }
  assert.equal(q.x,p.x);assert.equal(q.vx,0);assert.ok(min< -20&&max>9);
  assert.equal(q.mass,p.mass);
});
test('slime, custard, konjac and pressed mochi keep different responses',()=>{
  const extent=[];
  for(const id of [116,84,2,61]){
    const m=make(id),[p]=m.pieces,base=p.hx;
    shot(m,{i:0,key:'stick',power:1});
    extent.push(p.hx/base);
    assert.ok(p.glue>0&&p.gel.press>0);
    shot(m,{i:1,power:.12,angle:0});
    assert.equal(p.glue,0);assert.equal(p.gel.press,0);
  }
  assert.ok(extent[0]>extent[1]&&extent[1]>extent[2]);assert.ok(extent[3]>1.12);
});
test('strong contacts tear custard into independent pieces and break the egg yolk',()=>{
  for(const id of [84,111,53,116]){
    const m=make(id),[p]=m.pieces;
    const mass=p.mass,drag=p.drag;
    Soft.hit(p,{nx:1,ny:0,x:p.x+p.hx,y:p.y},1,1740,1720,m);
    if(id===111){
      assert.ok(p.gel.ruptured&&p.drag<drag&&p.gel.spread>1);
    }else if(id===116)assert.equal(p.mass,mass);
    else{
      assert.ok(p.mass<mass&&m.debris.length>=2);
      if(id===84){
        for(let j=0;j<230;j++)Soft.relax(p);
        const left=p.gel.nodes[16],right=p.gel.nodes[0];
        assert.ok(right.x<Math.abs(left.x)*.75,'missing custard cannot grow back');
      }
      assert.ok(m.debris.every(d=>d.chunk&&d.morsel===p.gel.type));
      assert.ok(Math.abs(m.debris.reduce((a,b)=>a+b.mass,p.mass)-mass)<1e-10);
    }
  }
});
test('tokoroten has eight separately bending strands',()=>{
  const [p]=make(53).pieces;
  p.a=0;
  const {nodes,links}=p.gel;
  assert.equal(nodes.length,80);
  for(let i=0;i<links.length;i+=3)assert.equal(Math.floor(links[i]/10),Math.floor(links[i+1]/10));
  Soft.excite(p,0,1);
  assert.ok(Math.abs(nodes[0].x-nodes[20].x)>10);
});
test('all stages × six scales × four team sizes × five openings are playable',()=>{
  for(const stage of Arenas)for(const span of Board.sizes)for(let size=1;size<=4;size++)for(let round=0;round<5;round++){
    const m=P.create({...P.defaults(),span,arena:stage.id,size,sides:[[116,11,2,0],[84,12,111,53]]},round);
    assert.equal(m.stage.w,stage.w*span);assert.equal(m.stage.h,stage.h*span);
    for(const [i,p] of m.pieces.entries()){
      assert.ok(!P.outside(p.x,p.y,m.stage));
      for(const q of [...m.blocks,...m.pieces.slice(i+1)])assert.equal(P.contact(p,q),null,stage.name+'/'+span+'/'+size+'/'+round);
    }
  }
});
test('wide desk changes the physical distance, AI closes the gap over successive turns',()=>{
  const m=make(116,84,12),[p,q]=m.pieces;
  const start=P.distance(p,q),old=p.x;
  for(let j=0;j<3;j++)assert.equal(shot(m,P.choose(m,0,()=>.5)),null);
  assert.ok(P.distance(p,q)<start-1000);
  assert.ok(p.x-old>0);
  const normal=make(116,84,3),[a,b]=normal.pieces,x=b.x;
  assert.equal(shot(normal,{i:0,power:1,angle:Math.atan2(b.y-a.y,x-a.x)}),null);
  assert.equal(b.x,x);
});
test('an unmodified player can hit, wobble and shed mass at game speed',()=>{
  const m=make(0,84),[a,b]=m.pieces;
  Object.assign(a,{x:270,y:300,a:0});Object.assign(b,{x:550,y:300,a:0});
  const mass=b.mass;
  let peak=0;
  P.launch(m,{i:0,key:'pen',clicks:3,angle:0,power:1});
  while(P.tick(m))peak=Math.max(peak,Math.hypot(b.gel.capX,b.gel.capY));
  assert.ok(peak>10);assert.ok(b.mass<mass);assert.ok(b.x>550);
});
