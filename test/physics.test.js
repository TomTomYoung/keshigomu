'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../physics');

function aim([p,q]) {
  return Math.atan2(q.y-p.y, q.x-p.x);
}
function headOn(offset) {
  const [p,q]=P.setup();
  Object.assign(p,{x:300,y:300,a:0});
  Object.assign(q,{x:464,y:300+offset,a:0});
  P.shoot(p,0,1);
  return [p,q];
}
test('every starting arrangement fits the desk and has two separate erasers',()=>{
  for(let i=0;i<5;i++){
    const pair=P.setup(i);
    assert.equal(P.contact(...pair),null);
    for(const p of pair) for(const x of [-P.A,P.A]) for(const y of [-P.B,P.B]){
      const c=Math.cos(p.a),s=Math.sin(p.a);
      assert.ok(!P.outside(p.x+x*c-y*s,p.y+x*s+y*c));
    }
  }
});
test('the centre can stay on a straight edge but must be inside a rounded corner',()=>{
  assert.equal(P.outside(0,120),false);
  assert.equal(P.outside(P.W+0.01,120),true);
  assert.equal(P.outside(P.W-P.CORNER,P.H),false);
  assert.equal(P.outside(2,2),true);
});
test('friction alone brings the body to rest at v² / 2a',()=>{
  const pair=P.setup(), speed=.3*P.SPEED;
  const [end]=P.simulate(pair,0,0,.3);
  assert.ok(Math.abs(end.x-pair[0].x-speed**2/(2*P.DRAG))<.01);
  assert.equal(end.vx,0);
  assert.equal(P.outcome([end,pair[1]]),null);
});
test('flush strike conserves linear momentum after friction and adds no spin',()=>{
  const pair=headOn(0);
  let hits=0;
  P.step(pair,()=>hits++);
  const [p,q]=pair;
  assert.equal(hits,1);
  assert.ok(q.vx>p.vx);
  assert.ok(Math.abs(p.vx+q.vx-(P.SPEED-P.DRAG*P.DT))<1e-8);
  assert.equal(Math.abs(p.spin)+Math.abs(q.spin),0);
  assert.equal(P.contact(p,q),null);
});
test('a glancing hit produces spin, and mirroring it reverses spin',()=>{
  const left=headOn(-47),right=headOn(47);
  P.step(left);P.step(right);
  assert.ok(Math.abs(left[1].spin)>0);
  assert.ok(Math.abs(left[1].spin+right[1].spin)<1e-8);
});
test('the first setup allows a clean win, a miss, a double fall and a quiet shot',()=>{
  const pair=P.setup();
  const shot=(offset=0,power=1)=>P.outcome(P.simulate(pair,0,aim(pair)+offset,power));
  assert.equal(shot(),0);
  assert.equal(shot(.24),1);
  assert.equal(shot(-.2),'draw');
  assert.equal(shot(0,.3),null);
  assert.deepEqual(pair,P.setup());
});
test('each eraser falls once even when only the second fall makes it a draw',()=>{
  const pair=P.setup(), fallen=[];
  P.shoot(pair[0],aim(pair)-.2,1);
  for(let i=0;i<600;i++)P.step(pair,null,p=>fallen.push(p));
  assert.equal(new Set(fallen).size,2);
  assert.equal(fallen.length,2);
  assert.equal(P.outcome(pair),'draw');
});
test('CPU previews leave the real pieces alone and obey shot limits',()=>{
  let seed=7;
  const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/2**32);
  for(let i=0;i<5;i++) for(const level of [0,1,2]){
    const pair=P.setup(i);
    const {angle,power}=P.plan(pair,level,rand);
    assert.ok(Number.isFinite(angle));
    assert.ok(power>0 && power<=1);
    assert.deepEqual(pair,P.setup(i));
  }
});
test('all shots settle or go out without gaining energy',()=>{
  const inertia=(P.A*P.A+P.B*P.B)/3;
  const energy=pair=>pair.reduce((sum,p)=>sum+p.vx**2+p.vy**2+inertia*p.spin**2,0);
  for(let round=0;round<5;round++) for(let j=-25;j<=25;j++) for(const power of [.5,.75,.88,1]){
    const pair=P.setup(round);
    P.shoot(pair[0],aim(pair)+j*.012,power);
    let steps=0, last=energy(pair);
    while(P.step(pair)){
      const current=energy(pair);
      assert.ok(Number.isFinite(current) && current<=last+.001);
      last=current;
      assert.ok(++steps<900);
    }
  }
});
