/* Coordinates in desk units. The renderer can rotate the whole desk on a phone. */
const Physics = (() => {
  'use strict';
  const W = 1000, H = 620, A = 81, B = 36, CORNER = 34;
  const DT = 1/180, SPEED = 1660, DRAG = 970, SPIN_DRAG = 8;
  // Both bodies have mass 1. I is the moment of inertia about the centre.
  const I = (A*A + B*B)/3;
  const cross = (x,y,u,v) => x*v-y*u;
  const clamp = (n,l,h) => Math.max(l, Math.min(n,h));
  const layouts = [
    [285,423,-.23, 715,197,.19],
    [344,474,.12, 660,154,-.32],
    [251,225,.38, 741,380,-.18],
    [408,467,-.30, 597,140,.34],
    [269,364,.06, 770,270,-.47]
  ];
  function body(x,y,a) {
    return {x,y,a, vx:0,vy:0,spin:0, out:false};
  }
  function setup(round=0) {
    const [x,y,a,u,v,b] = layouts[round%layouts.length];
    return [body(x,y,a),body(u,v,b)];
  }
  function shoot(p, angle, power) {
    const speed = SPEED * clamp(power,0,1);
    p.vx = speed*Math.cos(angle);
    p.vy = speed*Math.sin(angle);
  }
  function outside(x,y) {
    const dx = Math.max(0,CORNER-x,x-W+CORNER);
    const dy = Math.max(0,CORNER-y,y-H+CORNER);
    return dx*dx+dy*dy > CORNER*CORNER;
  }
  function move(p) {
    const speed = Math.hypot(p.vx,p.vy);
    const f = speed ? Math.max(0,1-DRAG*DT/speed) : 0;
    p.x += p.vx*DT*(1+f)/2;
    p.y += p.vy*DT*(1+f)/2;
    p.vx *= f;
    p.vy *= f;
    const spin = Math.sign(p.spin)*Math.max(0,Math.abs(p.spin)-SPIN_DRAG*DT);
    p.a += (spin+p.spin)*DT/2;
    p.spin = spin;
  }

  // Separating axes of both oriented rectangles. Clip the incident edge to
  // the reference face, so a flush strike transfers momentum without spin.
  function contact(p,q) {
    const dx=q.x-p.x, dy=q.y-p.y;
    if (dx*dx+dy*dy > 4*(A*A+B*B)) return null;
    const c=Math.cos(p.a), s=Math.sin(p.a), d=Math.cos(q.a), t=Math.sin(q.a);
    const axes=[[c,s,A],[-s,c,B],[d,t,A],[-t,d,B]];
    const cos=Math.abs(c*d+s*t), sin=Math.abs(c*t-s*d);
    const span=[A*(1+cos)+B*sin, B*(1+cos)+A*sin];
    let depth=Infinity, id=0, nx, ny;
    for (let k=0;k<4;k++) {
      const [x,y]=axes[k], dist=dx*x+dy*y;
      const overlap=span[k%2]-Math.abs(dist);
      if (overlap<=0) return null;
      if (overlap<depth) {
        depth=overlap; id=k;
        nx=dist<0?-x:x; ny=dist<0?-y:y;
      }
    }
    const ref=id<2?p:q, inc=id<2?q:p, offset=id<2?2:0;
    const ux=id<2?nx:-nx, uy=id<2?ny:-ny;
    const rx=ref.x+ux*axes[id][2], ry=ref.y+uy*axes[id][2];
    const limit=axes[id^1][2];
    const dot=i=>axes[i][0]*ux+axes[i][1]*uy;
    const j=Math.abs(dot(offset))>Math.abs(dot(offset+1))?offset:offset+1;
    const [ix,iy,len]=axes[j], [ex,ey,width]=axes[j^1];
    const sign=dot(j)>0?-1:1;
    const ox=inc.x+sign*ix*len, oy=inc.y+sign*iy*len;
    let lo=-width, hi=width;
    // Keep points within the side planes and behind the contact plane.
    const side=cross(ux,uy,ox-rx,oy-ry), rate=cross(ux,uy,ex,ey);
    function clip(value,slope) {
      if (slope>1e-9) hi=Math.min(hi,-value/slope);
      if (slope< -1e-9) lo=Math.max(lo,-value/slope);
    }
    clip(side-limit,rate); clip(-side-limit,-rate);
    clip((ox-rx)*ux+(oy-ry)*uy,ex*ux+ey*uy);
    const mid=clamp((lo+hi)/2,-width,width);
    return {nx,ny,depth,x:ox+mid*ex,y:oy+mid*ey};
  }

  function resolve(p,q,hit) {
    const {x,y,nx,ny,depth}=hit;
    const ax=x-p.x, ay=y-p.y, bx=x-q.x, by=y-q.y;
    const shift=depth*.5+.0001;
    p.x-=nx*shift; p.y-=ny*shift;
    q.x+=nx*shift; q.y+=ny*shift;
    const rel=(u,v)=>(q.vx-p.vx-q.spin*by+p.spin*ay)*u+
                      (q.vy-p.vy+q.spin*bx-p.spin*ax)*v;
    const mass=(u,v)=>2+(cross(ax,ay,u,v)**2+cross(bx,by,u,v)**2)/I;
    function impulse(u,v,f) {
      p.vx-=u*f; p.vy-=v*f;
      q.vx+=u*f; q.vy+=v*f;
      p.spin-=cross(ax,ay,u,v)*f/I;
      q.spin+=cross(bx,by,u,v)*f/I;
    }
    const approach=-rel(nx,ny);
    if (approach<=0) return 0;
    const bounce=approach>95?.68:0;
    const force=approach*(1+bounce)/mass(nx,ny);
    impulse(nx,ny,force);
    const friction=clamp(-rel(-ny,nx)/mass(-ny,nx),-.24*force,.24*force);
    impulse(-ny,nx,friction);
    return approach;
  }
  // One shot includes all secondary collisions, until *both* bodies settle.
  function step(pair, onHit, onFall) {
    for (const p of pair) if (!p.out) move(p);
    const [p,q]=pair;
    if (!p.out && !q.out) {
      const hit=contact(p,q);
      if (hit) {
        const speed=resolve(p,q,hit);
        if (speed>80 && onHit) onHit(hit,speed);
      }
    }
    let moving=false;
    for (const p of pair) {
      if (p.out) continue;
      if (outside(p.x,p.y)) {
        p.out=true;
        if (onFall) onFall(p);
      } else if (p.vx || p.vy || p.spin) moving=true;
    }
    return moving;
  }
  function outcome([blue,red]) {
    if (blue.out && red.out) return 'draw';
    if (red.out) return 0;
    if (blue.out) return 1;
    return null;
  }
  function simulate(pair,who,angle,power) {
    const copy=pair.map(p=>({...p}));
    shoot(copy[who],angle,power);
    for (let i=0;i<1800 && step(copy);i++) { /* fixed-step preview */ }
    return copy;
  }

  // Search a small cone then add an execution error. The AI uses the same
  // board, maximum pull and collision solver as the human player.
  function plan(pair,level,random=Math.random) {
    const [target,me]=pair;
    const dx=target.x-me.x, dy=target.y-me.y;
    const direct=Math.atan2(dy,dx);
    const cone=Math.min(.84,155/Math.hypot(dx,dy));
    const n=[4,12,35][level];
    const error=[.36,.16,.035][level];
    const safety=p=>Math.min(p.x,W-p.x,p.y,H-p.y);
    let best=-Infinity, angle=direct, power=.8;
    for (let i=0;i<n;i++) {
      const dir=direct+cone*(i===0?0:random()*2-1);
      const strength=[.72,.83,.88][level]+random()*.29;
      const pull=Math.min(1,strength);
      const [them,us]=simulate(pair,1,dir,pull);
      const value=us.out?(them.out?-150:-2000):them.out?1000+safety(us):
        .65*safety(us)-safety(them)+.24*Math.hypot(them.x-target.x,them.y-target.y);
      if (value>best) {best=value; angle=dir; power=pull;}
    }
    return {angle:angle+error*(random()*2-1),
            power:clamp(power-(random()-.15)*error,.48,1)};
  }
  return {W,H,A,B,CORNER,DT,SPEED,DRAG,setup,shoot,step,contact,outside,outcome,simulate,plan,clamp};
})();
if (typeof module!=='undefined') module.exports=Physics;
