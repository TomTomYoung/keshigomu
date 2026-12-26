// Rigid profiles in centre-of-mass coordinates. The L is a union of two
// rectangles, so its notch is usable. Every hull is convex and CCW.
const Shape=(()=>{
  const bound=(v,x)=>Math.max(-x,Math.min(v,x));
  function radius(p){return Math.hypot(p.hx+Math.abs(p.cx||0),p.hy+Math.abs(p.cy||0));}
  function inertia(p){
    if(!p.hulls)return p.mass*(p.r?p.r*p.r/2:(p.hx*p.hx+p.hy*p.hy)/3);
    let area=0,moment=0;
    for(const poly of p.hulls)for(let i=0;i<poly.length;i++){
      const [x,y]=poly[i],[u,v]=poly[(i+1)%poly.length],d=x*v-y*u;
      area+=d;moment+=d*(x*x+x*u+u*u+y*y+y*v+v*v);
    }
    // The ballast sits near one end. Interpolate its parallel-axis term
    // with the remaining light shell's polar moment.
    const t=p.cx&&p.magnet?Math.abs(p.cx)/(p.hx*.82):0;
    return p.mass*((1-t)*moment/(6*area)+t*((p.hx*.82-Math.abs(p.cx))**2+p.hy**2/3));
  }
  function solid(p){
    const c=Math.cos(p.a||0),s=Math.sin(p.a||0),x=p.hx,y=p.hy;
    return (p.hulls||[[[-x,-y],[x,-y],[x,y],[-x,y]]]).map(poly=>
      poly.map(([u,v])=>[p.x+c*u-s*v,p.y+s*u+c*v]));
  }
  function nearest(poly,x,y){
    let out=false,d=Infinity,px,py,fx,fy;
    for(let j=0;j<poly.length;j++){
      const [a,b]=poly[j],[u,v]=poly[(j+1)%poly.length],dx=u-a,dy=v-b,n=dx*dx+dy*dy;
      if(dx*(y-b)-dy*(x-a)<-1e-7)out=true;
      const f=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/n));
      const i=a+f*dx,k=b+f*dy,r=(x-i)**2+(y-k)**2;
      if(r<d){d=r;px=i;py=k;fx=dy/Math.sqrt(n);fy=-dx/Math.sqrt(n);}
    }
    return {x:px,y:py,d:Math.sqrt(d),out,fx,fy};
  }
  function circle(poly,x,y,r){
    const h=nearest(poly,x,y);
    if(h.out&&h.d>=r)return null;
    const v=h.out?1:-1;
    return {nx:h.d<1e-7?h.fx:(x-h.x)*v/h.d,ny:h.d<1e-7?h.fy:(y-h.y)*v/h.d,
      depth:r-h.d*v,x:h.x,y:h.y};
  }
  function sat(a,b){
    let depth=Infinity,nx,ny,at;
    for(const poly of [a,b])for(let i=0;i<poly.length;i++){
      const [x,y]=poly[i],[u,v]=poly[(i+1)%poly.length],l=Math.hypot(u-x,v-y);
      const dx=(v-y)/l,dy=(x-u)/l;
      let lo=Infinity,hi=-Infinity,min=Infinity,max=-Infinity;
      for(const [s,t] of a){const r=s*dx+t*dy;lo=Math.min(lo,r);hi=Math.max(hi,r);}
      for(const [s,t] of b){const r=s*dx+t*dy;min=Math.min(min,r);max=Math.max(max,r);}
      if(hi<=min||max<=lo)return null;
      if(hi-min<depth){depth=hi-min;nx=dx;ny=dy;at=(hi+min)/2;}
      if(max-lo<depth){depth=max-lo;nx=-dx;ny=-dy;at=-(max+lo)/2;}
    }
    // Clip the opposing support faces along their tangent for the lever arm.
    function face(poly,sgn){
      let top=-Infinity,lo=Infinity,hi=-Infinity;
      for(const [x,y] of poly)top=Math.max(top,(x*nx+y*ny)*sgn);
      for(const [x,y] of poly)if((x*nx+y*ny)*sgn>=top-depth-1e-5){
        const d=y*nx-x*ny;lo=Math.min(lo,d);hi=Math.max(hi,d);
      }
      return [lo,hi];
    }
    const [l,r]=face(a,1),[u,v]=face(b,-1),mid=(Math.max(l,u)+Math.min(r,v))/2;
    return {nx,ny,depth,x:nx*at-ny*mid,y:ny*at+nx*mid};
  }
  function contact(p,q){
    const flip=!p.hulls;
    if(flip)[p,q]=[q,p];
    const reach=radius(p)+radius(q);
    if(Math.abs(p.x-q.x)>reach||Math.abs(p.y-q.y)>reach)return null;
    const A=solid(p),mesh=q.gel||q.curd;
    let best=null;
    const take=h=>{if(h&&(!best||best.depth<h.depth))best=h;};
    if(mesh){
      const c=Math.cos(q.a),s=Math.sin(q.a);
      for(const poly of A)for(const i of mesh.rim){
        const n=mesh.nodes[i];
        take(circle(poly,q.x+n.x*c-n.y*s,q.y+n.y*c+n.x*s,7.7));
      }
    }else if(q.r){for(const poly of A)take(circle(poly,q.x,q.y,q.r));}
    else for(const other of solid(q))for(const poly of A)take(sat(poly,other));
    if(best&&flip){best.nx*=-1;best.ny*=-1;}
    return best;
  }
  // Project a finger or keyboard target to the nearest remaining material.
  function spot(p,x,y){
    let best=Infinity,pt;
    const take=(u,v)=>{const d=(u-x)**2+(v-y)**2;if(d<best){pt={x:u,y:v};best=d;}};
    if(p.hulls){
      for(const poly of p.hulls){
        const h=nearest(poly,x,y);
        if(!h.out)return {x,y};
        take(h.x,h.y);
      }
    }else if(p.curd||p.gel){
      const mesh=p.curd||p.gel;
      if(p.gel&&mesh.type!=='strand'){
        const poly=mesh.nodes.slice(0,32).map(n=>[n.x,n.y]);
        if(!nearest(poly,x,y).out)return {x,y};
      }
      for(const b of mesh.nodes){
        const k=Math.min(1,7.6/(Math.hypot(x-b.x,y-b.y)||1));
        take(b.x+k*(x-b.x),b.y+k*(y-b.y));
      }
    }else if(p.r){
      const k=Math.min(1,p.r/(Math.hypot(x,y)||1));take(x*k,y*k);
    }else take(bound(x,p.hx),bound(y,p.hy));
    return pt;
  }
  function lever(p,at,angle){
    const a=angle-p.a;return at.x*Math.sin(a)-at.y*Math.cos(a);
  }
  return {contact,spot,lever,inertia,radius};
})();
if(typeof module!=='undefined')module.exports=Shape;
