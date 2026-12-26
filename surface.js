// Ground contact in desk coordinates. Only a moving, grounded body samples
// fields. Preview, AI, and live games use the same routine and separate ink.
const Surface=(()=>{
  const label={water:'水で滑走',fire:'炎で加速',glue:'のりで減速',sand:'砂で減速',magnet:'磁力で引き寄せ',wax:'ろうで滑走',slime:'スライムで滑走',sticky:'粘着で減速',curd:'豆腐片で減速'};
  function signal(m,p,type){
    if(p.chunk)return;
    m.effect={name:p.name,type,ticks:m.ticks};
  }
  function sample(m,p,dt){
    const w=m.stage,wet=p.wet>0,hot=p.hot>0;
    p.wet=Math.max(0,(p.wet||0)-dt);p.hot=Math.max(0,(p.hot||0)-dt);
    let slide=wet?.28:hot?.63:1,brake=1,angular=1,kind='',flame=false;
    const pad=Math.min(p.hx,p.hy)*.55;
    for(const z of w.zones){
      const dx=z.x-p.x,dy=z.y-p.y;
      if(Math.abs(dx)>z.rx+pad||Math.abs(dy)>z.ry+pad)continue;
      if(z.type==='magnet'){
        if(!p.magnet)continue;
        const d=Math.hypot(dx,dy);
        if(d>=z.rx)continue;
        // Soft centre and drag near the pole prevent perpetual orbit.
        const k=(1-d/z.rx)*p.magnet*dt*4950/(d+50);
        p.vx+=dx*k;p.vy+=dy*k;
        if(d<70){brake=Math.max(brake,3.3);angular=2;}
        kind='magnet';continue;
      }
      if((dx/(z.rx+pad))**2+(dy/(z.ry+pad))**2>1)continue;
      kind=z.type;
      if(kind==='water'){p.wet=.46;p.hot=0;slide=.23;}
      if(kind==='sand'){brake=4.75;slide=1;angular=4;p.wet=0;p.hot=0;}
      if(kind==='glue'){brake=6.2;angular=6;slide=1;}
      if(kind==='fire'){
        if(!p.inFire&&p.boostTurn!==m.ply){
          const k=Math.min(1.38,1+460/(Math.hypot(p.vx,p.vy)||1));
          p.vx*=k;p.vy*=k;p.boostTurn=m.ply;
        }
        flame=true;p.wet=0;p.hot=.46;slide=.55;
      }
    }
    p.inFire=flame;
    for(const t of m.marks){
      if(t.owner===p.index&&t.born===m.ply)continue;
      const x=p.x-t.x,y=p.y-t.y,r=t.r+pad;
      if(x*x+y*y>=r*r)continue;
      const type=t.type==='slime'&&m.ply-t.born>=2?'sticky':t.type;
      if(type==='glue'||type==='sticky'){
        brake=Math.max(brake,type==='glue'?5.8:3.6);angular=Math.max(angular,3.5);kind=type;
      }else if(brake===1){slide=Math.min(slide,.26);kind=type;}
    }
    p.surfaceType=kind;
    if(kind)signal(m,p,kind);
    p.groundSpin=angular;
    return brake>1?brake:slide;
  }
  function lay(m,p){
    if(!p.trail||p.chunk||p.out||p.projectile||p.jump||p.hot>0)return;
    const last=p.lastDrop;
    if(last&&last.born===m.ply&&Math.hypot(last.x-p.x,last.y-p.y)<27)return;
    const type=p.trail,r=type==='slime'?33:type==='glue'?25:21;
    const drop={x:p.x,y:p.y,born:m.ply,r,type,owner:p.index};
    p.lastDrop=drop;m.marks.push(drop);
    if(m.marks.length>640)m.marks.shift();
  }
  function next(m){
    m.marks=m.marks.filter(t=>m.ply-t.born<=(t.type==='glue'?4:3));
    for(const p of m.pieces){p.wet=p.hot=0;p.inFire=false;p.surfaceType='';p.groundSpin=1;}
  }
  function cushion(m,p,q,approach){
    if(!q.chunk||!q.curd||p.side===q.side||p.chunk||p.fixed||p.projectile||approach<42)return;
    // Each crumb absorbs only one shock from each body per turn.
    const key=m.ply*16+p.index;
    if(q.absorbed===key)return;
    const area=Math.min(1,q.curd.nodes.length/12);
    const k=1-Math.min(.45,(.13+.31*area)/Math.sqrt(p.mass));
    p.vx*=k;p.vy*=k;p.spin*=k;q.absorbed=key;
    signal(m,p,'curd');
  }
  return {label,sample,lay,next,cushion};
})();
if(typeof module!=='undefined')module.exports=Surface;
