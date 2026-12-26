// Exercise actual gameplay contacts, including the off-centre pen shot
// that used to make two overlapping bundles of noodles explode apart.
'use strict';
const assert=require('node:assert/strict');
const P=require('../physics');
const {list}=require('../roster');
let shots=0,hits=0,maxTicks=0,maxExtent=0;
for(const {id} of list)for(const [k,other] of [id,116,84,0,111].entries()){
  const m=P.create({...P.defaults(),sides:[[id],[other]]}),[a,b]=m.pieces;
  a.x=330;a.y=300;b.x=595;b.y=295;
  assert.ok(P.launch(m,{i:0,key:k===0?'pen':'normal',clicks:3,angle:0,power:1}));
  const marker=id+' vs '+other;
  do{
    for(const p of [...m.pieces,...m.debris]){
      assert.ok(Number.isFinite(p.x+p.y+p.vx+p.vy+p.spin+p.mass+p.inertia),marker);
      maxExtent=Math.max(maxExtent,p.hx,p.hy);
      assert.ok(p.hx<235&&p.hy<235,marker);
      if(m.ticks%20===0&&p.gel)for(const n of p.gel.nodes)assert.ok(Number.isFinite(n.x+n.y+n.vx+n.vy),marker);
    }
  }while(P.tick(m,()=>hits++));
  assert.ok(m.ticks<=1800,marker);maxTicks=Math.max(maxTicks,m.ticks);shots++;
}
console.log({shots,hits,maxTicks,maxExtent});
