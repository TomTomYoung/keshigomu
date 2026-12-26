// Repeatable all-tofu team matches. The normal unit tests are faster.
'use strict';
const assert=require('node:assert/strict');
const P=require('../physics');
let seed=32548;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const select=army=>army[Math.floor(rand()*army.length)];
const shots=['normal','normal','normal','stick','jump','dash','bolt','pen','spin'];
let turns=0,fractures=0,peak=0,maxTicks=0;
for(let run=0;run<45;run++){
  const m=P.create({...P.defaults(),size:4,arena:run%9,sides:[[11,11,12,15],[11,12,11,15]]});
  for(let j=0;j<20;j++){
    const p=select(P.survivors(m.pieces,m.turn)),q=select(P.survivors(m.pieces,1-m.turn));
    const angle=Math.atan2(q.y-p.y,q.x-p.x)+(rand()-.5)*.52;
    const key=select(shots);
    const act={i:m.pieces.indexOf(p),angle,power:rand()*.5+.5,clicks:2,
      key:P.available(m,key)?key:'normal',left:.7,right:.7,release:1};
    assert.ok(P.launch(m,act));
    let k=0;
    while(P.tick(m,hit=>{if(hit.broken)fractures++;})){
      if(++k%30)continue;
      for(const f of [...m.pieces,...m.debris]){
        assert.ok(Number.isFinite(f.x+f.y+f.spin+f.mass+f.inertia));
        for(const b of f.curd.nodes)assert.ok(Number.isFinite(b.x+b.y+b.z+b.dx+b.dy+b.dz));
      }
    }
    const live=[...m.pieces,...m.debris].filter(f=>!f.out);
    for(const [i,f] of live.entries())for(const other of live.slice(i+1)){
      const h=P.contact(f,other);
      assert.ok(!h||h.depth<=.2,'overlap on match '+run+', turn '+j);
    }
    assert.ok(m.ticks<=1800);
    maxTicks=Math.max(maxTicks,m.ticks);peak=Math.max(peak,m.debris.length);turns++;
    if(P.finish(m)!==null)break;
  }
}
console.log({turns,fractures,peak,maxTicks});
