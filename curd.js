// Local deformable tofu mesh. Each material column carries mass and has a
// moving centre, height and independent bonds to its neighbours. Translation
// and rigid rotation are integrated in physics.js in the desk frame.
const Curd=(()=>{
  'use strict';
  const W=8,H=7,N=W*H,D=15.4,R=D/2,DT=1/180;
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  // Hardness and damping for silken and firm tofu follow the tofu experiment.
  // Break thresholds are game impulses per unit mass in desk coordinates.
  const types={
    8:[.66,.52,1010],11:[.28,.33,635],12:[.81,.69,1060],13:[.86,.65,1180],
    14:[.90,.48,1230],15:[.19,.47,500],16:[.24,.45,555],
    21:[.43,.43,725],22:[.47,.41,780],23:[.30,.35,660],24:[.74,.60,960],
    25:[.62,.54,920],26:[.40,.52,730],27:[.41,.52,740],28:[.48,.50,790],
    29:[.53,.56,830],30:[.23,.30,590],31:[.34,.42,680],32:[.50,.62,830],
    33:[.34,.33,650],34:[.18,.38,495]
  };
  const level=id=>types[id];
  const percent=p=>Math.round(100*p.curd.nodes.length/N);
  function connect(nodes){
    const grid=Array(N).fill(-1),bonds=[],rim=[];
    for(let i=0;i<nodes.length;i++)grid[nodes[i].k]=i;
    for(const [i,p] of nodes.entries()){
      const k=p.k,x=k%W,y=k/W|0;
      const adj=(u,v)=>x+u>=0&&x+u<W&&y+v>=0&&y+v<H?grid[k+v*W+u]:-1;
      p.edges=(adj(0,-1)<0?1:0)|(adj(1,0)<0?2:0)|(adj(0,1)<0?4:0)|(adj(-1,0)<0?8:0);
      if(p.edges)rim.push(i);
      for(const [u,v] of [[1,0],[0,1],[1,1],[-1,1]]){
        const j=adj(u,v);
        if(j<0||u&&v&&adj(u,0)<0&&adj(0,v)<0)continue;
        bonds.push(i,j,Math.hypot(u,v)*D);
      }
    }
    return {grid,bonds,rim};
  }
  function install(p,nodes,unit){
    const [hard,damp,strength]=types[p.id];
    const mass=unit*nodes.length;
    let moment=0,hx=0,hy=0;
    for(const b of nodes){
      moment+=unit*(b.u*b.u+b.v*b.v+D*D/6);
      hx=Math.max(hx,Math.abs(b.u)+R);hy=Math.max(hy,Math.abs(b.v)+R);
    }
    Object.assign(p,{mass,hx,hy,r:0,inertia:moment,
      curd:{hard,damp,strength,unit,nodes,...connect(nodes),active:0,press:0,lock:0,crack:null}});
  }
  function init(p){
    if(!level(p.id))return p;
    const nodes=Array.from({length:N},(_,k)=>{
      const x=(k%W-(W-1)/2)*D,y=((k/W|0)-(H-1)/2)*D;
      return {k,u:x,v:y,x,y,z:1,dx:0,dy:0,dz:0,wear:0,edges:0};
    });
    install(p,nodes,p.mass/N);
    return p;
  }
  function copy(p){
    if(!p.curd)return {...p};
    const m=p.curd;
    // Connectivity is immutable until it is replaced by a fracture.
    return {...p,curd:{...m,nodes:m.nodes.map(b=>({...b})),crack:m.crack&&{...m.crack}}};
  }
  function local(p,x,y){
    const c=Math.cos(p.a),s=Math.sin(p.a);
    return {x:(x-p.x)*c+(y-p.y)*s,y:(y-p.y)*c-(x-p.x)*s};
  }
  function recenter(nodes){
    let x=0,y=0,dx=0,dy=0;
    for(const b of nodes){x+=b.x;y+=b.y;dx+=b.dx;dy+=b.dy;}
    const n=nodes.length;
    x/=n;y/=n;dx/=n;dy/=n;
    for(const b of nodes){b.x-=x;b.y-=y;b.dx-=dx;b.dy-=dy;}
  }
  function relax(p){
    const m=p.curd;
    if(!m)return;
    if(m.lock)m.lock--;
    if(!m.active)return;
    const {nodes,bonds,hard,damp,press}=m;
    if(!--m.active){
      for(const b of nodes){
        b.x=b.u*(1+press);b.y=b.v*(1+press);b.z=1/(1+press)**2;
        b.dx=b.dy=b.dz=0;
      }
      return;
    }
    const k=210+hard*860,drag=1-(5+18*damp)*DT;
    for(const b of nodes){
      b.dx=(b.dx+(b.u*(1+press)-b.x)*k*DT)*drag;
      b.dy=(b.dy+(b.v*(1+press)-b.y)*k*DT)*drag;
      b.x+=b.dx*DT;b.y+=b.dy*DT;
      b.area=0;b.weight=0;
    }
    // Distance constraints transmit pressure inward. Local in-plane
    // compression raises the top surface, spreading lowers it.
    for(let l=0;l<bonds.length;l+=3){
      const a=nodes[bonds[l]],b=nodes[bonds[l+1]],rest=bonds[l+2];
      const x=b.x-a.x,y=b.y-a.y,d=Math.sqrt(x*x+y*y)+1e-8;
      const ratio=d/rest;
      const stiff=(.073+.22*hard)*(1-.55*Math.max(a.wear,b.wear));
      const f=(1-rest*(1+press)/d)*((ratio<.65||ratio>1.45)?.34:stiff);
      const dx=x*f,dy=y*f;
      a.x+=dx;a.y+=dy;b.x-=dx;b.y-=dy;
      a.dx+=dx*34;a.dy+=dy*34;b.dx-=dx*34;b.dy-=dy*34;
      a.area+=ratio;b.area+=ratio;a.weight++;b.weight++;
    }
    for(const b of nodes){
      const z=b.weight?clamp((b.weight/b.area)**2,.54,1.5):1;
      b.dz=(b.dz+(z-b.z)*k*DT)*drag;
      b.z=clamp(b.z+b.dz*DT,.43,1.7);
    }
    recenter(nodes);
  }
  function squeeze(p,power,spot){
    const m=p.curd;
    m.press=power*(.16-.09*m.hard);
    const cx=spot?.x||0,cy=spot?.y||0;
    for(const b of m.nodes){
      const x=b.u-cx,y=b.v-cy,w=1/(1+(x*x+y*y)/1200);
      b.x=b.u*(1+m.press)+x*w*m.press*1.6;
      b.y=b.v*(1+m.press)+y*w*m.press*1.6;
      b.z=1/(1+m.press)**2-w*m.press*1.8;
    }
    recenter(m.nodes);m.active=75;
  }
  function release(p){
    if(p.curd?.press){p.curd.press=0;p.curd.active=96;}
  }
  function pullBack(p,angle,power){
    const m=p.curd,x=Math.cos(angle-p.a),y=Math.sin(angle-p.a);
    for(const b of m.nodes){
      const r=(x*b.u+y*b.v)/Math.max(p.hx,p.hy);
      const f=power*(1.22-m.hard*.86)*Math.max(0,.48-r);
      b.x+=x*f*10;b.y+=y*f*10;b.z+=f*.13;
    }
    recenter(m.nodes);
  }
  function kick(p,angle,power){
    const m=p.curd;
    if(!m)return;
    pullBack(p,angle,power);
    const x=Math.cos(angle-p.a),y=Math.sin(angle-p.a);
    for(const b of m.nodes){
      const r=(x*b.u+y*b.v)/Math.max(p.hx,p.hy);
      const k=power*(1.17-m.hard*.7);
      b.dx-=x*r*290*k;b.dy-=y*r*290*k;b.dz+=k*5*(.4-r);
    }
    recenter(m.nodes);m.active=100;
  }
  // Find a patch of colliding material columns. No invisible box survives a
  // lost corner. The impulse acts at the depth-weighted centre of the patch.
  function contact(p,q){
    const flip=!(p.curd||p.gel);
    if(flip)[p,q]=[q,p];
    const reach=p.hx+p.hy+q.hx+q.hy+38;
    if(Math.abs(p.x-q.x)>reach||Math.abs(p.y-q.y)>reach)return null;
    if((p.gel||q.gel)&&Math.hypot(p.x-q.x,p.y-q.y)>Math.hypot(p.hx,p.hy)+Math.hypot(q.hx,q.hy)+18)return null;
    const A=p.curd||p.gel,B=q.curd||q.gel,ang=p.a-(q.a||0),c=Math.cos(ang),s=Math.sin(ang);
    const C=Math.cos(q.a||0),S=Math.sin(q.a||0);
    const tx=(p.x-q.x)*C+(p.y-q.y)*S,ty=(p.y-q.y)*C-(p.x-q.x)*S;
    let nx=0,ny=0,px=0,py=0,weight=0,depth=0,dx0=1,dy0=0;
    function add(x,y,u,v,d){
      const w=d*d;
      if(d>depth){depth=d;dx0=u;dy0=v;}
      nx+=u*w;ny+=v*w;weight+=w;
      px+=(x+u*(R-.5*d))*w;py+=(y+v*(R-.5*d))*w;
    }
    for(const i of (q.r&&q.r<R*4||q.projectile?A.nodes.keys():A.rim)){
      const a=A.nodes[i],x=tx+a.x*c-a.y*s,y=ty+a.x*s+a.y*c;
      if(Math.abs(x)>q.hx+R+23||Math.abs(y)>q.hy+R+23)continue;
      if(B){
        for(const j of B.rim){
          const b=B.nodes[j],u=b.x-x,v=b.y-y,dd=u*u+v*v;
          if(dd>=D*D)continue;
          const d=Math.sqrt(dd);
          if(d>1e-6)add(x,y,u/d,v/d,D-d);
          else add(x,y,tx<=0?1:-1,0,D);
        }
      }else if(q.r){
        const dd=x*x+y*y,r=q.r+R;
        if(dd>=r*r)continue;
        const d=Math.sqrt(dd);
        add(x,y,d?-x/d:1,d?-y/d:0,r-d);
      }else{
        const u=clamp(x,-q.hx,q.hx)-x,v=clamp(y,-q.hy,q.hy)-y;
        const dd=u*u+v*v;
        if(dd>=R*R)continue;
        if(dd>1e-10){
          const d=Math.sqrt(dd);add(x,y,u/d,v/d,R-d);
        }else if(q.hx-Math.abs(x)<q.hy-Math.abs(y))add(x,y,x>0?-1:1,0,R+q.hx-Math.abs(x));
        else add(x,y,0,y>0?-1:1,R+q.hy-Math.abs(y));
      }
    }
    if(!weight)return null;
    // Airborne landings and fresh fractures can start with interlocked
    // edges. Separate on the nearest of the two blocks' principal axes.
    if(B && depth>R*.72 && (depth>R*1.5||nx*tx+ny*ty>0||Math.hypot(nx,ny)<weight*.65)){
      let best=Infinity,ux=0,uy=0;
      for(const [ax,ay] of [[1,0],[0,1],[c,s],[-s,c]]){
        let amin=Infinity,amax=-Infinity,bmin=Infinity,bmax=-Infinity;
        for(const i of A.rim){
          const b=A.nodes[i],r=(tx+b.x*c-b.y*s)*ax+(ty+b.x*s+b.y*c)*ay;
          amin=Math.min(amin,r);amax=Math.max(amax,r);
        }
        for(const j of B.rim){
          const b=B.nodes[j],r=b.x*ax+b.y*ay;
          bmin=Math.min(bmin,r);bmax=Math.max(bmax,r);
        }
        if(amax-bmin+D<best){best=amax-bmin+D;ux=ax;uy=ay;}
        if(bmax-amin+D<best){best=bmax-amin+D;ux=-ax;uy=-ay;}
      }
      if(best>0){
        const f=flip?-1:1;
        return {nx:(C*ux-S*uy)*f,ny:(S*ux+C*uy)*f,depth:best,
          x:q.x+(C*px-S*py)/weight,y:q.y+(S*px+C*py)/weight};
      }
    }
    let length=Math.hypot(nx,ny);
    if(length<weight*.15){nx=dx0;ny=dy0;length=1;}
    const f=(flip?-1:1)/length;
    return {nx:(C*nx-S*ny)*f,ny:(S*nx+C*ny)*f,depth,
      x:q.x+(C*px-S*py)/weight,y:q.y+(S*px+C*py)/weight};
  }
  function components(nodes){
    const pending=new Map(nodes.map(n=>[n.k,n])),out=[];
    for(const [key,seed] of pending){
      const part=[seed];pending.delete(key);
      for(const b of part){
        for(const k of [b.k-W,b.k+W,b.k-1,b.k+1]){
          if(!pending.has(k)||Math.abs(b.k%W-k%W)>1)continue;
          part.push(pending.get(k));pending.delete(k);
        }
      }
      out.push(part);
    }
    return out;
  }
  // Break bonds around the loaded corner or face, then split by actual
  // four-neighbour connectivity. A detached part keeps its own world pose.
  function fracture(p,spot,u,v,load,world){
    const {nodes,unit}=p.curd,n=nodes.length;
    if(n<10||p.chunk||!world)return;
    const shear=clamp((spot.y*u-spot.x*v)/Math.max(p.hx,p.hy),-1,1);
    const w=.58*shear;
    const a=u-w*v,b=v+w*u;
    const count=clamp(Math.round(n*clamp(.14+.245*(load-1),.14,.48)),3,Math.floor(n*.48));
    const projection=bod=>bod.u*a+bod.v*b+D*(.24*Math.sin(bod.k*17.73)+.31*bod.wear);
    const order=nodes.slice().sort((a,b)=>projection(b)-projection(a));
    const cut=order.slice(0,count);
    // A narrow strip in silken tofu can break across as well as along
    // the contact face. Keep disconnected crumbs as separate objects.
    const pieces=components(order.slice(count));
    if(count>=8 && (p.curd.hard<.5||load>1.5)){
      cut.sort((i,j)=>(i.v-j.v)*u-(i.u-j.u)*v);
      const middle=Math.round(count*.44);
      pieces.push(...components(cut.slice(0,middle)),...components(cut.slice(middle)));
    }else pieces.push(...components(cut));
    const parts=pieces;
    parts.sort((a,b)=>b.length-a.length);
    const old={...p},C=Math.cos(p.a),S=Math.sin(p.a);
    const nx=C*u-S*v,ny=S*u+C*v;
    const speed=clamp(60+load*43,65,205),lost=1-parts[0].length/n;
    let spread=0;
    for(const [index,group] of parts.entries()){
      const piece=index?{...old,chunk:true,glue:0,curve:0,slot:-1,squash:0}:p;
      let x=0,y=0,rx=0,ry=0;
      for(const node of group){x+=node.x;y+=node.y;rx+=node.u;ry+=node.v;}
      const len=group.length;x/=len;y/=len;rx/=len;ry/=len;
      for(const node of group){
        node.x-=x;node.y-=y;node.u-=rx;node.v-=ry;node.wear*=.45;
      }
      const dx=x*C-y*S,dy=x*S+y*C;
      // Equal and opposite separation velocities weighted by mass.
      const impulse=index?1-lost:-lost;
      const tangent=index?Math.sign(ry*u-rx*v||1)*speed*(.60+.11*index):0;
      spread+=tangent*len;
      piece.x=old.x+dx+nx*impulse*3;piece.y=old.y+dy+ny*impulse*3;
      piece.vx=old.vx-old.spin*dy+nx*impulse*speed-ny*tangent;
      piece.vy=old.vy+old.spin*dx+ny*impulse*speed+nx*tangent;
      if(index)piece.spin=clamp(old.spin+shear*6+3.4,-24,24);
      install(piece,group,unit);recenter(group);
      piece.curd.lock=22;piece.curd.active=100;
      if(index)world.debris.push(piece);
    }
    p.vx+=ny*spread/parts[0].length;p.vy-=nx*spread/parts[0].length;
    if(p.glue){p.vx=0;p.vy=0;p.spin=0;p.curd.press=old.curd.press;}
    return true;
  }
  // Separate the struck edge as moving crumbs. The rest becomes a ground patch.
  function shatter(p,angle,world){
    const u=Math.cos(angle-p.a),v=Math.sin(angle-p.a);
    fracture(p,{x:0,y:0},u,v,2.4,world);
  }
  function hit(p,patch,sign,impulse,closing,world){
    const m=p.curd;
    if(!m||closing<48)return false;
    const spot=local(p,patch.x,patch.y);
    const c=Math.cos(p.a),s=Math.sin(p.a);
    const u=sign*(c*patch.nx+s*patch.ny),v=sign*(c*patch.ny-s*patch.nx);
    const energy=Math.min(2300,.34*closing+.66*impulse/p.mass);
    const squeeze=Math.min(12,energy*(1.28-m.hard)*.015);
    let stress=0,compression=0;
    for(const b of m.nodes){
      const x=spot.x-b.x,y=spot.y-b.y;
      const f=1/(1+(x*x+y*y)/720);
      const d=squeeze*f;
      b.x-=d*u;b.y-=d*v;
      b.dx-=d*u*21;b.dy-=d*v*21;b.dz+=d*1.4;
      compression=Math.max(compression,((b.u-b.x)*u+(b.v-b.y)*v)/D);
      stress=Math.max(stress,b.wear*f);
    }
    recenter(m.nodes);m.active=112;
    if(p.chunk||m.lock||energy<120)return false;
    const edge=clamp(Math.abs(spot.y*u-spot.x*v)/Math.max(p.hx,p.hy),0,1);
    const load=energy/m.strength*(.90+edge*.4+.34*clamp(compression,0,1))+.6*stress;
    for(const b of m.nodes){
      const d=(spot.x-b.x)**2+(spot.y-b.y)**2;
      b.wear=clamp(b.wear+.65*load*load/(1+d/820),0,1);
    }
    if(load>.42)m.crack={x:spot.x,y:spot.y,u,v,depth:clamp(load,.45,1)};
    if(load>=1)return !!fracture(p,spot,u,v,load,world);
    return false;
  }
  return {level,init,pullBack,local,copy,relax,squeeze,release,kick,hit,shatter,contact,percent,W,H,D,N};
})();
if(typeof module!=='undefined')module.exports=Curd;
