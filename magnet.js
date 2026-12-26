// Softened pole forces at the actual ends of the bar. Each force is applied at
// a point, so a near miss can turn the bar even if its centre hardly moves.
const Magnet=(()=>{
  function step(m,dt){
    const bars=m.pieces.filter(p=>p.model==='magnet'&&!p.out&&!p.jump);
    if(!bars.length)return;
    const objects=[...m.pieces,...m.blocks].filter(p=>!p.out&&!p.jump&&p.magnet);
    for(const p of objects)p.fieldLink=null;
    const ends=p=>{
      const x=Math.cos(p.a)*p.hx*.8,y=Math.sin(p.a)*p.hx*.8;
      return [{x:p.x-x,y:p.y-y,s:1},{x:p.x+x,y:p.y+y,s:-1}];
    };
    function apply(p,u,x,y){
      if(p.glue||p.fixed)return;
      p.vx+=x/p.mass;p.vy+=y/p.mass;
      p.spin=Math.max(-22,Math.min(22,p.spin+((u.x-p.x)*y-(u.y-p.y)*x)/p.inertia));
    }
    // Static friction holds a settled assembly. A new impact frees it again.
    for(const a of bars)for(const b of objects){
      const pair=b.model==='magnet';
      if((pair&&b.index<=a.index)||Math.hypot(a.x-b.x,a.y-b.y)>455)continue;
      const d=Math.hypot(a.x-b.x,a.y-b.y),speed=Math.hypot(a.vx-b.vx,a.vy-b.vy);
      const strength=Math.max(0,Math.min(1,(2.25-m.ticks*dt)*2));
      if(!strength||(!speed&&m.ticks>5)||speed<80&&d<Math.min(a.hx,a.hy)+Math.min(b.hx,b.hy)+22)continue;
      let best=Infinity;const localSpeed=speed<120&&d<158?.5:1;
      for(const u of ends(a))for(const v of pair?ends(b):[b]){
        const x=v.x-u.x,y=v.y-u.y,r=Math.hypot(x,y);
        if(r>=376||r<1)continue;
        const sign=pair?-u.s*v.s:1;
        const f=sign*(pair?6600:4550*b.magnet)*strength*localSpeed*dt*(1-r/376)**2/Math.max(64,r);
        apply(a,u,x*f,y*f);apply(b,v,-x*f,-y*f);
        if(r<best){best=r;b.fieldLink={x:u.x,y:u.y,repel:sign<0};}
      }
    }
  }
  return {step};
})();
if(typeof module!=='undefined')module.exports=Magnet;
