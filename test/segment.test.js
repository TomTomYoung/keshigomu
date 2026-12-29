'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../segment'),P=require('../physics'),{list}=require('../roster');
function board(id=0){
  const m=P.create({...P.defaults(),sides:[[id],[0]],span:3});
  Object.assign(m.pieces[0],{x:500,y:300,a:0});
  Object.assign(m.pieces[1],{x:1800,y:600,a:0});
  return m;
}
const line=(y=300,x=300,u=700,power=.45)=>({a:{x,y},b:{x:u,y},power});
const cast=(m,{a,b,power})=>S.sweep(m,a,b,power);
const fire=(m,stroke,key='normal',i=0)=>P.launch(m,{i,key,stroke});
test('finite stroke misses before, beyond and above body, including item and iron shots',()=>{
  for(const stroke of [line(300,300,418),line(300,582,810),line(263),line(305,500,500)]){
    const m=board(),before=structuredClone(m);
    assert.equal(cast(m,stroke),null);
    for(const key of ['normal','spot','dash','pen','jump'])assert.equal(fire(m,stroke,key),false);
    assert.deepEqual(m,before);
  }
  const m=board(167);
  assert.ok(!fire(m,line(220,300,700,1)));
  assert.equal(m.hands[0].pain,0);
});
test('first impact on either face, starting within the material, and endpoint contact',()=>{
  const m=board();
  const left=cast(m,line()),right=cast(m,line(300,700,300));
  assert.equal(left.hit.x,419);assert.equal(right.hit.x,581);
  assert.equal(cast(m,line(300,300,419)).hit.t,1);
  assert.equal(cast(m,line(300,502,700)).hit.t,0);
  assert.equal(left.spot.x,-81);
  assert.ok(Math.cos(right.angle)<-.99);
});
test('off-centre impulse splits energy and reverses torque across center',()=>{
  for(const key of ['normal','spot','pen','dash','jump']){
    const results=[0,-25,25].map(d=>{
      const m=board(),stroke=line(300+d),p=m.pieces[0];
      assert.ok(fire(m,stroke,key));
      return {spin:p.spin,v:p.vx,E:p.mass*(p.vx**2+p.vy**2)+p.inertia*p.spin**2};
    });
    const [c,a,b]=results;
    assert.ok(Math.abs(c.spin)<1e-8&&a.spin>0&&b.spin<0);
    assert.ok(a.v<c.v&&Math.abs(a.v-b.v)<1e-6);
    assert.ok(Math.abs(a.E/c.E-1)<1e-6);
  }
});
test('obstacles and other sides block a gesture; own pieces selected in travel order',()=>{
  const m=board(),ob={x:380,y:300,hx:8,hy:20,a:.3};
  m.blocks.push(ob);
  assert.ok(cast(m,line()).blocked);assert.ok(!fire(m,line()));
  m.blocks=[];Object.assign(m.pieces[1],{x:310,y:300});
  assert.ok(cast(m,line()).blocked);assert.ok(!fire(m,line()));
  m.pieces[1].side=0;
  assert.equal(cast(m,line()).i,1);assert.ok(!fire(m,line()));
  assert.ok(fire(m,line(),'normal',1));
  assert.equal(m.pieces[0].vx,0);assert.ok(m.pieces[1].vx>0);
});
test('notches, rotated outlines and real missing tofu cells have no invisible targets',()=>{
  const m=board(155);
  assert.equal(cast(m,line(278,505,580)),null);
  assert.ok(cast(m,line(314,505,580)));
  m.pieces[0].a=Math.PI/2;
  assert.equal(cast(m,line(330,506,550)),null);
  const tofu=board(11);
  for(let k=-34;k<=34;k++){
    const hit=cast(tofu,line(300+k,300,700,1));
    assert.ok(hit&&Math.abs(hit.power-1)<1e-8);
  }
  assert.ok(fire(tofu,line(301,300,700,1)));
  assert.ok(tofu.pieces[0].out&&tofu.curds.length===1);
  assert.ok(tofu.debris.length);
  const bit=tofu.debris[0],cx=bit.x,cy=bit.y;
  const n=bit.curd.nodes[0],c=Math.cos(bit.a),s=Math.sin(bit.a);
  const at={x:cx+n.x*c-n.y*s,y:cy+n.x*s+n.y*c};
  assert.ok(S.intersect(bit,at,{x:at.x+1,y:at.y}));
  const missing=Array.from({length:56},(_,i)=>i).find(i=>bit.curd.grid[i]<0);
  const dx=(missing%8-n.k%8)*15.4,dy=(Math.floor(missing/8)-Math.floor(n.k/8))*15.4;
  const hole={x:at.x+dx*c-dy*s,y:at.y+dx*s+dy*c};
  assert.equal(S.intersect(bit,hole,{x:hole.x+.1,y:hole.y}),null);
});
test('tangent misses, oblique transfer is weaker, center hit locks the iron hand',()=>{
  const m=board(167),r=m.pieces[0].r;
  assert.equal(cast(m,line(300+r)),null);
  const h=cast(m,line(299+r,300,700,1));
  assert.ok(h.power>0&&h.power<.5&&h.angle<0);
  assert.ok(fire(m,line(300,300,700,1)));
  assert.equal(m.hands[0].pain,100);
});
test('all 179 current profiles yield a finite swept contact on remaining material',()=>{
  for(const {id,name} of list){
    const m=board(id),p=m.pieces[0];
    p.a=.37;
    const hit=cast(m,line());
    assert.ok(hit&&!hit.blocked&&Number.isFinite(hit.power+hit.angle),name);
    assert.ok(hit.hit.t>=0&&hit.hit.t<=1,name);
    assert.ok(fire(m,line()),name);
    assert.ok(Number.isFinite(p.vx+p.vy+p.spin),name);
  }
});
