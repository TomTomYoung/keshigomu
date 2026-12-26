'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const P=require('../physics'),Surface=require('../surface'),Shape=require('../geometry'),Hands=require('../hands');
const create=(arena=0,a=0,b=0,extra={})=>P.create({...P.defaults(),arena,sides:[[a],[b]],...extra});
const settle=m=>{while(P.tick(m)){}assert.ok(m.ticks<=1800);return P.finish(m);};
function track(id=0){
  const m=create(0,id,0,{span:3}),[p,q]=m.pieces;
  Object.assign(p,{x:365,y:450,a:0});Object.assign(q,{x:2550,y:1000,a:0});
  return m;
}
const zone=(type,x=474,rx=105)=>({x,y:450,rx,ry:75,type});
test('an off-centre hit can send a loose ruler into the opposing cap, and persist',()=>{
  const m=create(9,159,173),b=m.blocks.find(b=>b.kind==='ruler'),a=b.a,x=b.x;
  const before=structuredClone(m),action={i:0,power:1,angle:-.245};
  const forecast=P.preview(m,action);
  assert.deepEqual(m,before);P.launch(m,action);
  const hits=[];
  while(P.tick(m,(_,s,p,q)=>hits.push([p.name,q.name]))){}
  assert.deepEqual(hits,[['片重り消しゴム','定規'],['ペットボトルの蓋','定規']]);
  assert.deepEqual(m.pieces,forecast);assert.ok(Math.abs(b.a-a)>.5&&b.x>x+460);
  assert.equal(P.finish(m),0);assert.ok(m.blocks.includes(b));assert.equal(m.stage.blocks[2].x,x);
  const pinned=create(9,159,173,{pin:true});P.launch(pinned,action);settle(pinned);
  assert.equal(pinned.blocks[2].x,x);assert.equal(pinned.blocks[2].a,a);
});
test('all loose props accept momentum and can leave without scoring, bumpers stay anchored',()=>{
  const names=new Set();
  for(const index of [3,9])for(const original of create(index).blocks){
    names.add(original.kind);const m=track();m.blocks=[original];
    Object.assign(original,{x:540,y:450,a:0});
    P.launch(m,{i:0,power:.7});let moved=false;
    while(P.tick(m))moved||=original.vx>0;
    assert.ok(moved,original.kind);
    Object.assign(original,{x:m.stage.w-1,y:450,vx:490,out:false});m.blocks=[original];P.tick(m);
    assert.equal(m.blocks.length,0);assert.equal(P.outcome(m.pieces),null);
  }
  assert.equal(names.size,7);
  assert.ok(create(5).blocks.every(p=>p.fixed));
});
test('item ruler is loose by default, and removed after the opposing shot',()=>{
  const m=track();P.launch(m,{key:'ruler',i:0,x:2150,y:1000,angle:Math.PI/2});settle(m);
  const b=m.blocks[0];assert.ok(!b.fixed);
  P.launch(m,{i:1,angle:Math.PI,power:.83});settle(m);
  assert.ok(b.x<2000);assert.equal(m.blocks.length,0);
});
test('water soaks, transfers, leaves a trail, dries out and quenches a burning object',()=>{
  const m=track(),[p,q]=m.pieces;m.stage.zones=[zone('water')];
  P.launch(m,{i:0,power:.41});settle(m);
  assert.ok(p.damp>.7&&p.x>965);assert.ok(m.marks.some(t=>t.type==='water'));
  q.burn=1;Surface.exchange(m,p,q);assert.ok(q.damp>0&&q.steam>0&&!q.burn);
  for(let i=0;i<4;i++)P.finish(m);
  assert.equal(p.damp,0);assert.equal(q.damp,0);
});
test('fire removes solid mass, changes collision shape, spreads and never boosts the shot',()=>{
  const m=track(155),[p,q]=m.pieces;m.stage.zones=[zone('fire')];
  const initial=structuredClone(p);
  P.launch(m,{i:0,power:.6});const v=p.vx;
  P.tick(m);assert.ok(p.burn&&p.vx<v);Surface.exchange(m,p,q);assert.ok(q.burn);
  settle(m);assert.ok(p.hx<initial.hx&&p.mass<initial.mass&&p.inertia<initial.inertia);
  assert.ok(Math.abs(p.hulls[0][0][0])<Math.abs(initial.hulls[0][0][0]));
  assert.deepEqual(track(155).pieces[0].hulls,initial.hulls);
});
test('burnout is a defeat, metal stays intact, tofu sears, and water can save a burning shot',()=>{
  for(const id of [0,167,11]){
    const m=track(id),[p]=m.pieces;const mass=p.mass;
    m.stage.zones=[zone('fire')];P.launch(m,{i:0,power:.22});
    const winner=settle(m);
    if(!id){assert.equal(winner,1);assert.ok(p.ash&&m.scars.length);continue;}
    assert.equal(winner,null);assert.equal(p.mass,mass);if(id===11)assert.ok(p.toast);
  }
  const m=track(),[p]=m.pieces;m.stage.zones=[zone('fire',404,46),zone('water',588,58)];
  P.launch(m,{i:0,power:.57});let fire=false,steam=false;
  while(P.tick(m)){fire||=!!p.burn;steam||=!!p.steam;}
  assert.ok(fire&&steam&&!p.burn&&p.damp&&!p.out&&p.damage<.2);
});
test('an oil stroke conducts a flame only along the connected spill, preview cannot ignite live fuel',()=>{
  const m=track();m.stage.zones=[zone('fire',544,64)];
  m.pools.push({...zone('oil',1520,65),lit:false,fuel:1});
  const before=structuredClone(m),oil={key:'oil',i:0,x:541,y:450,angle:0,extent:426};
  P.preview(m,oil);assert.deepEqual(m,before);
  assert.ok(P.launch(m,oil));P.tick(m);assert.ok(m.pools[1].lit&&!m.pools.at(-1).lit);
  for(let i=0;i<160;i++)P.tick(m);
  assert.ok(m.pools.at(-1).lit);settle(m);
  assert.ok(m.pools.slice(1).every(z=>!z.fuel&&!z.lit));assert.equal(m.pools[0].fuel,1);
});
test('oil in contact makes an eraser easier to burn and a steel disk carries flame only on its coating',()=>{
  for(const id of [0,167]){
    const m=track(id),[p]=m.pieces,before=p.mass;
    m.pools.push({...zone('oil'),lit:false,fuel:1});
    m.stage.zones=[zone('fire',687,46)];
    P.launch(m,{i:0,power:.75});let coat=false,burn=false;
    while(P.tick(m)){coat||=!!p.oily;burn||=!!p.burn;assert.ok(m.ticks<=1800);}
    assert.ok(coat&&burn);if(!id)assert.ok(p.out);else assert.equal(p.mass,before);
  }
});
test('carving rejects targets on a body, the hole persists and does not leak to another game',()=>{
  const m=track(),[p,q]=m.pieces;Object.assign(q,{x:927,y:450});
  const act={i:0,key:'carve',x:365,y:450,extent:140};
  assert.equal(P.launch(m,act),false);act.x=702;
  P.preview(m,act);assert.equal(m.stage.holes.length,0);P.launch(m,act);settle(m);
  assert.ok(m.stage.holes[0].carved);assert.equal(track().stage.holes.length,0);
  P.launch(m,{i:1,angle:Math.PI,power:.58});assert.equal(settle(m),0);
  assert.ok(q.out&&!p.out);
});
test('bar poles repel or attract, and a magnet pulls iron but not aluminium',()=>{
  for(const [id,rotation,sign] of [[178,0,-1],[178,Math.PI,1],[167,0,-1],[169,0,0]]){
    const m=create(0,178,id),[a,b]=m.pieces;
    Object.assign(a,{x:340,y:300,a:0});Object.assign(b,{x:id===178?580:506,y:300,a:rotation});
    const before=structuredClone(m);
    P.trace(m,{i:0,power:.3,angle:0});assert.deepEqual(m,before);
    P.launch(m,{i:0,power:.08,angle:-Math.PI/2});
    for(let i=0;i<8;i++)P.tick(m);
    assert.equal(Math.sign(b.vx),sign);settle(m);
  }
});
test('direct hit follows the local tap and releasing opposite ends reverses torque',()=>{
  const m=create(),[p]=m.pieces,v={box:{y:0,h:740},width:1180,height:740,x:0,y:0,s:.7,pull:120};
  const g=Hands.layout(p,v,p,p.a);
  for(const d of [-24,24]){
    const hit=Hands.spot(g,p,g.cx-d*g.S*g.scale,g.cy+d*g.C*g.scale,Shape);
    assert.ok(Math.abs(hit.y-d)<.001);
  }
  const fingers=new Map(g.handles.map(h=>[h.i,{...h,ex:h.x,ey:h.y+(h.i<2?86:0)}]));
  const a=Hands.pull(fingers,g,v,0),b=Hands.pull(fingers,g,v,1);
  assert.ok(a.braced&&b.braced);assert.equal(a.release,-b.release);
  fingers.clear();assert.equal(Hands.pull(fingers,g,v),null);
});
