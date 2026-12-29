// Finite, directed sweeps. Parameter t is the fraction of the gesture, not
// time in the simulation. Return the first contact and its outward normal.
const Segment = (() => {
  'use strict';
  const eps=1e-8;
  function disk(x,y,dx,dy,cx,cy,r){
    const u=x-cx,v=y-cy,a=dx*dx+dy*dy,b=u*dx+v*dy,c=u*u+v*v-r*r;
    if(c<-eps)return {t:0,nx:0,ny:0};
    if(b>=0||a<eps)return null;
    const disc=b*b-a*c;
    if(disc<=eps)return null;
    const t=Math.max(0,c/(-b+Math.sqrt(disc)));
    if(t>1+eps)return null;
    return {t:Math.min(t,1),nx:(u+t*dx)/r,ny:(v+t*dy)/r};
  }
  function polygon(x,y,dx,dy,points){
    let enter=-Infinity,exit=Infinity,nx=0,ny=0;
    for(let i=0;i<points.length;i++){
      const [ax,ay]=points[i],[bx,by]=points[(i+1)%points.length];
      const u=by-ay,v=ax-bx,h=u*(x-ax)+v*(y-ay),s=u*dx+v*dy;
      if(Math.abs(s)<eps){if(h>eps)return null;continue;}
      const t=-h/s;
      if(s>0)exit=Math.min(exit,t);
      else if(t>enter){
        const len=Math.hypot(u,v);
        enter=t;nx=u/len;ny=v/len;
      }
      if(enter>exit+eps)return null;
    }
    if(exit<=eps||enter>1+eps||exit-enter<=eps)return null;
    return enter<-eps?{t:0,nx:0,ny:0}:{t:Math.max(0,Math.min(1,enter)),nx,ny};
  }
  function localShape(p,x,y,dx,dy){
    let hit=null;
    const take=h=>{if(h&&(!hit||h.t<hit.t))hit=h;};
    if(p.hulls){
      for(const poly of p.hulls)take(polygon(x,y,dx,dy,poly));
    }else if(p.curd||p.gel){
      const mesh=p.curd||p.gel;
      // Detached cells leave holes. Strands remain separate. A closed soft
      // surface also has a filled interior when the stroke starts inside.
      if(p.gel&&mesh.type!=='strand'){
        const rim=mesh.nodes.slice(0,32);
        for(let i=0;i<rim.length;i++){
          const a=rim[i],b=rim[(i+1)%rim.length];
          take(polygon(x,y,dx,dy,[[0,0],[a.x,a.y],[b.x,b.y]]));
        }
      }
      const radius=7.7;
      for(const n of mesh.nodes)take(disk(x,y,dx,dy,n.x,n.y,radius));
      // Sweep along intact bonds as well as their round ends. This gives a
      // flat block a flat face instead of a comb of artificial grazing hits.
      const links=mesh.bonds||mesh.links;
      for(let i=0;i<links.length;i+=3){
        const a=mesh.nodes[links[i]],b=mesh.nodes[links[i+1]];
        const u=b.x-a.x,v=b.y-a.y,len=Math.hypot(u,v);
        if(len<eps)continue;
        const nx=radius*v/len,ny=-radius*u/len;
        take(polygon(x,y,dx,dy,[[a.x+nx,a.y+ny],[b.x+nx,b.y+ny],
          [b.x-nx,b.y-ny],[a.x-nx,a.y-ny]]));
      }
    }else if(p.r)take(disk(x,y,dx,dy,0,0,p.r));
    else{
      const u=p.hx,v=p.hy;
      take(polygon(x,y,dx,dy,[[-u,-v],[u,-v],[u,v],[-u,v]]));
    }
    return hit;
  }
  function intersect(p,a,b){
    const dx=b.x-a.x,dy=b.y-a.y;
    if(p.out||!Number.isFinite(dx+dy)||dx*dx+dy*dy<eps)return null;
    const c=Math.cos(p.a||0),s=Math.sin(p.a||0),u=a.x-p.x,v=a.y-p.y;
    const h=localShape(p,u*c+v*s,v*c-u*s,dx*c+dy*s,dy*c-dx*s);
    if(!h)return null;
    const x=a.x+h.t*dx,y=a.y+h.t*dy;
    return {x,y,t:h.t,nx:h.nx*c-h.ny*s,ny:h.nx*s+h.ny*c,
      spot:{x:(x-p.x)*c+(y-p.y)*s,y:(y-p.y)*c-(x-p.x)*s}};
  }
  // Friction bounds the tangential impulse of a grazing hit. A stroke
  // starting on the face can push directly along the user's motion.
  function transfer(dx,dy,nx,ny){
    const length=Math.hypot(dx,dy),n=Math.hypot(nx,ny);
    if(!(length>eps))return null;
    dx/=length;dy/=length;
    if(n<eps)return {x:dx,y:dy,gain:1};
    nx/=n;ny/=n;
    const normal=-(dx*nx+dy*ny);
    if(!(normal>eps))return null;
    const limit=.65*normal,tangent=Math.max(-limit,Math.min(limit,dy*nx-dx*ny));
    const x=-normal*nx-tangent*ny,y=-normal*ny+tangent*nx;
    const gain=Math.hypot(x,y);
    return {x:x/gain,y:y/gain,gain:Math.min(1,gain)};
  }
  function sweep(world,a,b,power){
    let hit=null,body;
    for(const p of [...world.pieces,...world.blocks,...world.debris]){
      const h=intersect(p,a,b);
      if(h&&(!hit||h.t<hit.t)){hit=h;body=p;}
    }
    if(!hit)return null;
    const i=world.pieces.indexOf(body);
    if(i<0||body.side!==world.turn)return {hit,blocked:true};
    const j=transfer(b.x-a.x,b.y-a.y,hit.nx,hit.ny);
    if(!j)return null;
    return {i,hit,spot:hit.spot,angle:Math.atan2(j.y,j.x),power:power*j.gain};
  }
  return {intersect,transfer,sweep};
})();
if(typeof module!=='undefined')module.exports=Segment;
