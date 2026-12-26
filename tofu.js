// Project the exposed edges of the same material columns used for collision.
// All lighting stays in the desk frame as a block turns.
const TofuArt=(()=>{
  'use strict';
  const {W,H,D}=Curd,TAU=2*Math.PI;
  function random(seed){
    return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  }
  function oval(ctx,x,y,a,b,fill,angle=0){
    ctx.beginPath();ctx.ellipse(x,y,a,b,angle,0,TAU);ctx.fillStyle=fill;ctx.fill();
  }
  const textures=new Map(),toppings=new Map();
  function canvas(size){
    const t=document.createElement('canvas');t.width=t.height=size;
    const g=t.getContext('2d');g.translate(size/2,size/2);return g;
  }
  function topping(id){
    if(toppings.has(id))return toppings.get(id);
    const c=canvas(280),rng=random(245+id);
    c.scale(4,4);
    const ginger=id!==12;
    const shade=c.createRadialGradient(0,0,3,0,0,28);
    shade.addColorStop(0,'#542708a8');shade.addColorStop(1,'#a35d1500');
    oval(c,2,5,29,22,shade);
    if(ginger){
      for(let i=0;i<155;i++){
        const a=rng()*TAU,r=Math.sqrt(rng()),x=r*12*Math.cos(a)-7,y=r*10*Math.sin(a)-6;
        const light=36+rng()*25+(1-r)*22;
        oval(c,x,y+1.5,1.5,1.1,'#a85c15',a);
        oval(c,x,y,1+rng()*1.8,.6+rng()*1.5,'hsl('+Math.round(32+rng()*14)+' 94% '+light+'%)',a);
      }
    }
    for(let i=0;i<15;i++){
      const t=i*2.4,r=18*Math.sqrt((15-i)/15),x=r*Math.cos(t)+(ginger?3:0),y=r*.8*Math.sin(t)+(ginger?3:0);
      c.save();c.translate(x,y);c.rotate(rng()*Math.PI);c.scale(1,.55+rng()*.44);
      const size=3.6+rng()*2.6;
      oval(c,1,2,size+1.3,size+.9,'#43300959');
      oval(c,0,0,size+1,size+1,'#2b640f');
      oval(c,0,-.6,size,size,'hsl('+(76+rng()*36)+' 70% '+(33+rng()*25)+'%)');
      oval(c,0,0,size*.55,size*.6,'#285712');
      oval(c,0,.7,size*.46,size*.45,'#bfd957');
      c.beginPath();c.arc(0,0,size*.82,3.5,5.35);
      c.lineWidth=1.35;c.strokeStyle='#ecffb6ce';c.stroke();c.restore();
    }
    toppings.set(id,c.canvas);return c.canvas;
  }
  function texture(id){
    if(textures.has(id))return textures.get(id);
    const c=canvas(640),rng=random(1573+id);
    c.scale(3,3);
    if(id===12||id===13||id===14){
      // Woven impression left by the cotton cloth.
      for(let i=0;i<2;i++){
        c.rotate(Math.PI/2);
        for(let j=-100;j<100;j+=2.8){
          c.beginPath();c.moveTo(-106,j);c.bezierCurveTo(-38,j+1.6,29,j-.7,106,j+.8);
          c.strokeStyle='#91735a25';c.lineWidth=.65;c.stroke();
        }
      }
    }
    for(let i=0;i<5200;i++){
      const x=rng()*200-100,y=rng()*200-100;
      const r=(id===11?.45:.85)*rng()**2+.11;
      oval(c,x,y+.6,r*1.28,r*1.04,'#ffffffcb');
      oval(c,x,y,r,r*.85,'rgba(128,95,50,'+rng()*(id===11?.12:.21)+')');
    }
    if(id===13)for(let k=-80;k<=80;k+=23){
      c.fillStyle='#a85a248c';c.fillRect(k,-100,6,200);
      for(let j=0;j<270;j++)oval(c,k+rng()*9,rng()*192-96,rng()*2,1,'#77360b64');
    }
    textures.set(id,c.canvas);return c.canvas;
  }
  // Trace connected boundary edges on the undeformed lattice just once per
  // split. Their endpoints follow adjacent columns through all later motion.
  const perimeters=new WeakMap();
  function perimeter(m){
    const old=perimeters.get(m.grid);if(old)return old;
    const edges=[],stride=W+1;
    for(const i of m.rim){
      const b=m.nodes[i],x=b.k%W,y=b.k/W|0,k=x+y*stride;
      if(b.edges&1)edges.push([k,k+1,y>0]);
      if(b.edges&2)edges.push([k+1,k+1+stride,x<W-1]);
      if(b.edges&4)edges.push([k+1+stride,k+stride,y<H-1]);
      if(b.edges&8)edges.push([k+stride,k,x>0]);
    }
    const rings=[];
    while(edges.length){
      const start=edges.pop();let edge=start;
      const ring=[];
      do{
        const [k,end,tear]=edge,x=k%stride,y=k/stride|0,links=[];
        for(const i of [x-1,x])for(const j of [y-1,y]){
          if(i>=0&&i<W&&j>=0&&j<H&&m.grid[i+j*W]>=0)links.push(m.grid[i+j*W]);
        }
        ring.push({x,y,links,tear});
        if(end===start[0])break;
        const n=edges.findIndex(e=>e[0]===end);
        if(n<0)break;
        edge=edges.splice(n,1)[0];
      }while(true);
      rings.push(ring);
    }
    perimeters.set(m.grid,rings);return rings;
  }
  const tint={13:'#eab971',14:'#e9d197',21:'#d5e6a1',22:'#c7bfce',23:'#fff0ae',
    24:'#e3ad69',25:'#d58766',26:'#e0c898',27:'#8e8992',28:'#cbab84',29:'#eee1bc',
    30:'#ffe38d',31:'#fff9de',32:'#ffeda9',33:'#fffaf9'};
  function draw(c,p,a){
    const m=p.curd,id=p.id,first=m.nodes[0],ox=first.u-(first.k%W+.5)*D,oy=first.v-((first.k/W|0)+.5)*D;
    const C=Math.cos(a),S=Math.sin(a);
    const sx=3.7*C+10.7*S,sy=10.7*C-3.7*S;
    const rings=perimeter(m).map(r=>r.map(({x,y,links,tear})=>{
      let dx=0,dy=0,z=0;
      for(const i of links){
        const b=m.nodes[i];dx+=b.x-b.u;dy+=b.y-b.v;z+=b.z;
      }
      const n=links.length;
      const jitter=(tear?2.5:id===11?.28:.65);
      const ux=ox+x*D+dx/n+Math.sin(x*12+y*5)*jitter;
      const uy=oy+y*D+dy/n+Math.cos(x*3+y*7)*jitter;
      const h=z/n*2-.95,soft=(tear?6:id===11?8:5);
      return {x:ux,y:uy,tx:ux-sx*h,ty:uy-sy*h,bx:ux+sx*.95,by:uy+sy*.95,tear,soft};
    }));
    // Round the coarse fracture staircase, adding a fine irregular edge
    // only where a bond actually broke.
    for(const ring of rings){
      const points=ring.map(pt=>({...pt}));
      for(let i=0;i<ring.length;i++){
        const before=points[(i+points.length-1)%points.length],here=points[i],next=points[(i+1)%points.length];
        if(!before.tear&&!here.tear)continue;
        const mix=before.tear&&here.tear?.25:.12;
        for(const k of ['tx','ty','bx','by']){
          ring[i][k]+=mix*(before[k]+next[k]-2*here[k]);
        }
      }
    }
    function outline(t){
      const path=new Path2D();
      for(const ring of rings){
        const xy=ring.map(b=>({x:b.bx+(b.tx-b.bx)*t,y:b.by+(b.ty-b.by)*t,soft:b.soft}));
        const last=xy.at(-1),first=xy[0];
        path.moveTo((last.x+first.x)/2,(last.y+first.y)/2);
        for(let i=0;i<xy.length;i++){
          const b=xy[i],next=xy[(i+1)%xy.length];
          path.arcTo(b.x,b.y,(b.x+next.x)/2,(b.y+next.y)/2,b.soft*.71);
          path.lineTo((b.x+next.x)/2,(b.y+next.y)/2);
        }
        path.closePath();
      }
      return path;
    }
    const base=outline(0),top=outline(1);
    c.fillStyle='#ad916e';c.fill(base);
    c.shadowColor='transparent';
    c.lineJoin='round';c.lineCap='round';
    const side=c.createLinearGradient(-sx*4,-sy*4,sx*8,sy*8);
    side.addColorStop(0,'#a2896d');side.addColorStop(.38,'#cfbba1');side.addColorStop(.90,'#eee0c4');side.addColorStop(1,'#bb9f81');
    c.fillStyle=side;
    for(let k=1;k<=8;k++)c.fill(outline(k/8));
    c.lineWidth=1.3;
    const rng=random(53);
    for(const ring of rings)for(let i=0;i<ring.length;i++){
      const b=ring[i],d=ring[(i+1)%ring.length],dx=d.x-b.x,dy=d.y-b.y;
      if(dy*sx-dx*sy<1)continue;
      const dark=(dy*C+dx*S)/D;
      c.beginPath();c.moveTo(b.tx,b.ty);c.lineTo(d.tx,d.ty);c.lineTo(d.bx,d.by);c.lineTo(b.bx,b.by);c.closePath();
      c.fillStyle=dark>0?'rgba(98,68,40,'+Math.min(.25,dark*.19)+')':'#fffdf723';c.fill();
      const dots=b.tear?44:id===11?7:17;
      for(let k=0;k<dots;k++){
        const t=rng(),h=.08+.85*rng();
        const x=b.tx+(d.tx-b.tx)*t+sx*h*1.7,y=b.ty+(d.ty-b.ty)*t+sy*h*1.7;
        const size=.2+rng()*(b.tear?1.85:.82);
        oval(c,x,y,size,size*.77,k%2?'#9170544c':'#fffde6aa');
      }
    }
    const light=c.createLinearGradient(-sx*7,-sy*7,sx*6,sy*6);
    light.addColorStop(0,'#fffffd');light.addColorStop(.48,id===11?'#fffef2':'#fff8e7');
    light.addColorStop(1,id===11?'#e9dfc9':'#e1cfae');
    c.fillStyle=light;c.fill(top);
    c.save();c.clip(top);
    if(tint[id]){c.globalAlpha*=.72;c.fillStyle=tint[id];c.fill(top);c.restore();c.save();c.clip(top);}
    c.drawImage(texture(id),ox+W*D/2-107,oy+H*D/2-107,214,214);
    for(const b of m.nodes){
      const x=b.x-sx*(2*b.z-.95),y=b.y-sy*(2*b.z-.95);
      if(Math.abs(b.z-1)>.035){
        const shade=c.createRadialGradient(x,y,0,x,y,17);
        shade.addColorStop(0,'rgba(120,92,62,'+Math.min(.22,Math.max(0,1-b.z)*.48)+')');
        shade.addColorStop(1,'rgba(120,92,62,0)');
        oval(c,x,y,17,17,shade);
      }
      if(b.wear>.17)for(let k=0;k<6;k++){
        const t=k*4.8+b.k;
        oval(c,x+5*Math.cos(t),y+4*Math.sin(t),1.6,.7,'#bf9a6744',t);
      }
    }
    if(m.crack){
      const {x,y,u,v,depth}=m.crack;
      c.save();c.translate(x-sx,y-sy);c.rotate(Math.atan2(v,u));
      const cut=new Path2D();
      cut.moveTo(12,0);cut.lineTo(-5,2);cut.lineTo(-9,-2);cut.lineTo(-21*depth,4);
      cut.lineTo(-29*depth,2);cut.lineTo(-42*depth,7);
      cut.moveTo(-21*depth,4);cut.lineTo(-25*depth,-7);cut.lineTo(-32*depth,-10);
      c.strokeStyle='#fffeed';c.lineWidth=4;c.stroke(cut);c.strokeStyle='#aa8864';c.lineWidth=1.8;c.stroke(cut);c.restore();
    }
    c.lineWidth=4;c.strokeStyle='#ffffffe8';c.stroke(top);
    c.lineWidth=8;c.strokeStyle='#fffffe59';c.stroke(top);
    c.restore();
    c.lineWidth=1.3;c.strokeStyle='#b49b705f';c.stroke(top);
    for(const ring of rings)for(let i=0;i<ring.length;i++){
      const b=ring[i],d=ring[(i+1)%ring.length];
      if(!b.tear)continue;
      for(let j=0;j<11;j++){
        const t=rng(),r=1.1+rng()*1.5;
        const x=b.tx+(d.tx-b.tx)*t+(rng()-.5)*4,y=b.ty+(d.ty-b.ty)*t+(rng()-.5)*4;
        oval(c,x,y+1,r,r*.78,'#ad977682');
        oval(c,x,y,r,r*.87,j%2?'#fffdee':'#efe6cc');
      }
    }
    // Garnish is bound to one material column, so it can travel with a chip.
    const anchor=m.nodes[m.grid[3+3*W]];
    if(anchor&&![13,14,24,25,30,31,32,33].includes(id)){
      c.save();c.translate(anchor.x+7-sx*anchor.z,anchor.y-sy*anchor.z);
      c.scale(1,Math.max(.72,Math.min(1.18,anchor.z)));
      c.drawImage(topping(id),-35,-35,70,70);c.restore();
    }
  }
  return {draw};
})();
