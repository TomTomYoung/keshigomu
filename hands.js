// Direct, per-shot input. Contacts exist only while the pointers are down.
const Hands=(()=>{
  const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
  function layout(p,v,pt,a){
    const x=v.x+pt.x*v.s,y=v.y+pt.y*v.s;
    const size=Math.min(v.width,v.height),reach=clamp(size*.23,68,95);
    const scale=Math.max(v.s,(reach-12)/Math.max(p.hx+Math.abs(p.cx||0),p.hy+Math.abs(p.cy||0)));
    const cx=clamp(x,reach+16,v.width-reach-16);
    const cy=clamp(y,v.box.y+Math.min(reach+23,v.box.h*.45),v.box.y+v.box.h-Math.min(reach+23,v.box.h*.45));
    const r=Math.max(reach,p.hx*scale+13),s=Math.max(47,Math.min(76,p.hy*scale+23));
    const C=Math.cos(a),S=Math.sin(a);
    const handles=[[-r,0],[r,0],[0,-s],[0,s]].map(([u,w],i)=>({i,x:cx+u*C-w*S,y:cy+u*S+w*C}));
    return {cx,cy,x,y,scale,a,C,S,handles};
  }
  function spot(g,p,x,y,shape){
    const u=(x-g.cx)/g.scale,v=(y-g.cy)/g.scale;
    const a=u*g.C+v*g.S,b=v*g.C-u*g.S;
    const hit=shape.spot(p,a,b);
    return hit&&Math.hypot(a-hit.x,b-hit.y)*g.scale<=16?hit:null;
  }
  function nearest(g,x,y){
    let best=null,d=30;
    for(const h of g.handles){
      const k=Math.hypot(h.x-x,h.y-y);
      if(k<d){best=h.i;d=k;}
    }
    return best;
  }
  function pull(fingers,g,v,release){
    const ends=[...fingers.values()].filter(t=>t.i<2);
    if(!ends.length)return null;
    let dx=0,dy=0;
    const load=[0,0];
    for(const h of ends){
      const x=h.x-h.ex,y=h.y-h.ey;
      dx+=x;dy+=y;load[h.i]=Math.min(1,Math.hypot(x,y)/v.pull);
    }
    const power=Math.min(1,Math.hypot(dx,dy)/(v.pull*ends.length));
    const h=ends.find(h=>h.i===release)||ends[0];
    const sign=(h.i===1?1:-1)*((g.C*(h.y-h.ey)-g.S*(h.x-h.ex))>0?1:-1);
    const leverage=clamp(Math.abs(g.C*dy-g.S*dx)/(Math.hypot(dx,dy)||1),0,1);
    const l=load[0],r=load[1],other=ends.length===1;
    return {angle:Math.atan2(dy,dx)+(v.tall?Math.PI/2:0),power,release:sign,
      left:Math.max(.18,other?l+r:l),right:Math.max(.18,other?l+r:r),
      leverage:.25+.75*leverage,braced:[...fingers.values()].filter(t=>t.i>=2).length===2};
  }
  return {layout,spot,nearest,pull};
})();
if(typeof module!=='undefined')module.exports=Hands;
