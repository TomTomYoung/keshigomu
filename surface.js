// Ground contact in desk coordinates. Only a moving, grounded body samples
// fields. Preview, AI, and live games use the same routine and separate ink.
const Surface=(()=>{
  const label={water:'水で濡れた',fire:'着火',steam:'消火',heat:'加熱',oil:'オイル付着',glue:'のりで減速',sand:'砂で減速',magnet:'磁力で引き寄せ',wax:'ろうで滑走',slime:'スライムで滑走',sticky:'粘着で減速',mash:'崩れた豆腐で減速',curd:'豆腐片で減速',rim:'穴の縁',ash:'焼失'};
  function signal(m,p,type){
    if(p.chunk)return;
    m.effect={name:p.name,type,ticks:m.ticks};
  }
  function pour(m,b){
    const n=Math.ceil(b.extent/39);
    for(let i=0;i<=n;i++){
      const d=b.extent*i/(n||1),x=b.x+Math.cos(b.a)*d,y=b.y+Math.sin(b.a)*d;
      if(x<14||x>m.stage.w-14||y<14||y>m.stage.h-14||m.stage.holes.some(h=>Math.hypot(x-h.x,y-h.y)<h.r))break;
      m.pools.push({type:'oil',x,y,rx:b.r,ry:b.r,fuel:1,lit:false,placed:true,line:m.ply});
    }
    m.checkFuel=true;
  }
  function overlaps(a,b){
    return ((a.x-b.x)/(a.rx+b.rx))**2+((a.y-b.y)/(a.ry+b.ry))**2<1;
  }
  function advance(m,dt){
    if(!m.pools.length||(!m.flames&&!m.checkFuel))return;
    const fronts=[];
    if(m.checkFuel){
      m.checkFuel=false;
      for(const z of m.pools)if(z.fuel&&!z.lit&&m.stage.zones.some(f=>f.type==='fire'&&overlaps(z,f)))z.lit=true;
    }
    m.flames=false;
    for(const z of m.pools)if(z.lit){
      const before=z.fuel;
      z.fuel=Math.max(0,before-dt*.73);
      if(before>.93&&z.fuel<=.93)fronts.push(z);
      if(!z.fuel)z.lit=false;
      else m.flames=true;
    }
    for(const z of fronts)for(const q of m.pools)if(!q.lit&&q.fuel&&overlaps(z,q))q.lit=m.flames=true;
  }
  function rate(p){
    if(p.fixed||p.model==='metal'||p.model==='magnet'||[119,121,138,141,143,144,145].includes(p.id)||p.kind==='clip'||p.gel?.type==='glass')return 0;
    if(p.curd||p.gel&&p.gel.type!=='ball')return 0;
    if(p.kind==='pencil'||p.model==='wax')return .46;
    if(p.kind==='sharpener'||p.model==='pad')return .13;
    return p.kind==='case'?.23:.29;
  }
  function wet(m,p,amount){
    if(p.burn||p.hot){p.steam=.48;signal(m,p,'steam');}
    p.hot=p.burn=0;p.wet=.46;p.damp=Math.max(p.damp||0,amount);p.oily=0;
  }
  function light(m,p){
    if(p.damp>0){
      p.steam=.48;p.damp=Math.max(0,p.damp-.6);p.wet=0;
      return 'steam';
    }
    p.hot=.51;
    if(!rate(p)&&!p.oily)return 'heat';
    if(!p.burn)p.burn=p.oily?1.95:1.12;
    return 'fire';
  }
  // Collision geometry and inertia shrink with the remaining solid. Never edit
  // the shared catalogue hulls. Soft food chars at its surface instead.
  function consume(m,p,dt){
    const k=rate(p);
    if(!k)return;
    const old=p.damage||0;
    p.damage=Math.min(1,old+dt*k*(p.oily?2.12:1));
    const f=Math.sqrt(Math.max(.05,1-p.damage)/Math.max(.05,1-old));
    p.mass*=f*f;p.inertia*=f**4;
    if(!p.gel&&!p.curd){
      p.scale=(p.scale||1)*f;p.hx*=f;p.hy*=f;
      if(p.r)p.r*=f;
      if(p.cx)p.cx*=f;if(p.cy)p.cy*=f;
      if(p.hulls)p.hulls=p.hulls.map(h=>h.map(([x,y])=>[x*f,y*f]));
    }
    if(p.damage>=1){
      p.out=p.ash=true;p.vx=p.vy=p.spin=p.burn=0;signal(m,p,'ash');
      m.scars.push({x:p.x,y:p.y,r:35});
    }
  }
  function exchange(m,p,q){
    if(p.fixed||q.fixed||p.chunk||q.chunk)return;
    const wetOne=p.damp>.24?p:q.damp>.24?q:null;
    if(wetOne){
      const other=wetOne===p?q:p;
      if(!other.damp){wet(m,other,wetOne.damp*.45);wetOne.damp*=.64;}
      return;
    }
    for(const [a,b] of [[p,q],[q,p]]){
      if(a.oily>.45&&!b.oily)b.oily=.38;
      if((a.burn||a.hot)&&!b.burn&&!b.hot&&!b.steam){
        const kind=light(m,b);b.surfaceType=kind;signal(m,b,kind);
      }
    }
  }
  function touches(z,p,pad){
    let dx=z.x-p.x,dy=z.y-p.y;
    if(p.prop&&!p.r){
      if(Math.abs(dx)>z.rx+p.hx+p.hy||Math.abs(dy)>z.ry+p.hx+p.hy)return false;
      const c=Math.cos(p.a),s=Math.sin(p.a);
      const t=Math.max(-p.hx+pad,Math.min(p.hx-pad,dx*c+dy*s));
      dx-=t*c;dy-=t*s;
    }
    return Math.abs(dx)<z.rx+pad&&Math.abs(dy)<z.ry+pad&&(dx/(z.rx+pad))**2+(dy/(z.ry+pad))**2<1;
  }
  function sample(m,p,dt){
    const w=m.stage;
    if(p.wet)p.wet=Math.max(0,p.wet-dt);
    if(p.hot)p.hot=Math.max(0,p.hot-dt);
    if(p.steam)p.steam=Math.max(0,p.steam-dt);
    let slide=p.wet?.28:p.damp?.76:p.oily?.31:1,brake=1,angular=1,kind='',flame=false,water=false;
    const pad=Math.min(p.hx,p.hy)*.55;
    for(const z of w.zones){
      if(z.type==='oil')continue;
      if(z.type==='magnet'){
        if(!p.magnet||(!p.vx&&!p.vy))continue;
        const dx=z.x-p.x,dy=z.y-p.y,d=Math.hypot(dx,dy);
        if(d>=z.rx)continue;
        const k=(1-d/z.rx)*p.magnet*dt*4950/(d+50);
        p.vx+=dx*k;p.vy+=dy*k;
        if(d<70){brake=Math.max(brake,3.3);angular=2;}
        kind='magnet';continue;
      }
      if(!touches(z,p,pad))continue;
      kind=z.type;
      if(kind==='water'){water=true;slide=.23;}
      if(kind==='sand'){brake=4.75;slide=1;angular=4;p.wet=0;p.hot=0;p.damp=0;p.oily=0;p.burn=0;}
      if(kind==='glue'){brake=6.2;angular=6;slide=1;}
      if(kind==='fire')flame=true;
    }
    for(const z of m.pools){
      if(!z.fuel||!touches(z,p,pad))continue;
      if(!water){
        p.oily=1;kind='oil';slide=.18;
        if(flame||p.burn||p.hot)z.lit=m.flames=true;
        if(z.lit)flame=true;
      }
    }
    if(water){
      wet(m,p,1);kind=p.steam?'steam':'water';flame=false;
    }else if(flame){
      if(!p.inFire)kind=light(m,p);
      else kind=p.steam?'steam':p.burn?'fire':'heat';
      if(p.burn&&rate(p)>0)p.burn=Math.max(.18,p.burn);
      if(!p.steam)p.hot=.51;
    }
    if(p.burn){
      consume(m,p,dt*(flame&&!p.vx&&!p.vy?3.8:1));p.burn=Math.max(0,p.burn-dt);
      if(!p.burn){p.oily=0;p.hot=0;}
    }else if(p.hot&&(p.curd||p.gel))p.toast=Math.min(1,(p.toast||0)+dt*.73);
    p.inFire=flame;
    for(const h of w.holes)if(h.carved){
      const dx=h.x-p.x,dy=h.y-p.y,d=Math.hypot(dx,dy);
      if(d>h.r&&d<h.r+28&&(p.vx||p.vy)){
        const k=dt*2950/d;p.vx+=dx*k;p.vy+=dy*k;
        brake=Math.max(brake,1.65);kind='rim';
      }
    }
    for(const t of m.marks){
      if(t.owner===p.index&&t.born===m.ply)continue;
      const x=p.x-t.x,y=p.y-t.y,r=t.r+pad;
      if(x*x+y*y>=r*r)continue;
      const type=t.type==='slime'&&m.ply-t.born>=2?'sticky':t.type;
      if(type==='glue'||type==='sticky'){
        brake=Math.max(brake,type==='glue'?5.8:3.6);angular=Math.max(angular,3.5);kind=type;
      }else if(brake===1){
        slide=Math.min(slide,.26);kind=type;
        if(type==='water'&&!p.damp)wet(m,p,.4);
      }
    }
    for(const z of m.curds){
      if((z.x-p.x)**2+(z.y-p.y)**2>=(z.r+pad)**2)continue;
      brake=Math.max(brake,3.9);angular=Math.max(angular,3.2);kind='mash';
    }
    p.surfaceType=kind;
    if(kind&&!p.out)signal(m,p,kind);
    p.groundSpin=angular;
    return brake>1?brake:slide;
  }
  function lay(m,p){
    if(p.chunk||p.out||p.projectile||p.jump||p.hot>0)return;
    const type=p.wet&&!p.trail?'water':p.trail;
    if(!type)return;
    const last=p.lastDrop;
    if(last&&last.born===m.ply&&Math.hypot(last.x-p.x,last.y-p.y)<27)return;
    const r=type==='slime'?33:type==='glue'?25:type==='water'?14:21;
    const drop={x:p.x,y:p.y,born:m.ply,r,type,owner:p.index};
    p.lastDrop=drop;m.marks.push(drop);
    if(m.marks.length>640)m.marks.shift();
  }
  function next(m){
    m.marks=m.marks.filter(t=>m.ply-t.born<=(t.type==='glue'?4:t.type==='water'?1:3));
    for(const p of [...m.pieces,...m.blocks,...m.debris]){
      p.damp=Math.max(0,(p.damp||0)-.27);p.oily=Math.max(0,(p.oily||0)-.21);
      if(p.prop&&p.glue===Infinity)p.glue=0;
      p.fieldLink=null;p.wet=p.hot=p.steam=0;p.inFire=false;p.surfaceType='';p.groundSpin=1;
    }
  }
  function cushion(m,p,q,approach){
    if(!q.chunk||!q.curd||p.side===q.side||p.chunk||p.fixed||p.projectile||approach<42)return;
    // Each crumb absorbs only one shock from each body per turn.
    const key=m.ply+'/'+p.index;
    if(q.absorbed===key)return;
    const area=Math.min(1,q.curd.nodes.length/12);
    const k=1-Math.min(.45,(.13+.31*area)/Math.sqrt(p.mass));
    p.vx*=k;p.vy*=k;p.spin*=k;q.absorbed=key;
    signal(m,p,'curd');
  }
  return {label,sample,lay,next,cushion,pour,advance,exchange};
})();
if(typeof module!=='undefined')module.exports=Surface;
