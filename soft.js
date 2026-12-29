// Local-frame deformable surfaces. Positions here are also the samples used
// by the contact solver. The moving frame carries linear and angular momentum.
const Soft=(()=>{
  'use strict';
  const tofu=typeof module==='undefined'?Curd:require('./curd');
  const N=32,R=7.7,T=2*Math.PI,dt=1/180;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const map=new Map();
  // Every roster ID belongs to an explicit family, including hard objects.
  function family(kind,ids){for(const i of ids){
    if(map.has(i)||tofu.level(i))throw Error('duplicate material '+i);
    map.set(i,kind);
  }}
  family('rigid',[0,118,119,121,138,141,143,144,145]);
  family('glass',[96,117,142]);
  family('slime',[116]);
  family('pudding',[84,85,86,87,88,89]);
  family('egg',[110,111]);
  family('strand',[20,52,53]);
  family('konjac',[2,48,49,50,51,59]);
  family('jelly',[35,54,55,56,57,58,83,91,92,93,94,95]);
  family('mochi',[3,10,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,132,133]);
  family('foam',[1,17,18,19,36,45,90,98,99,100,101,131]);
  family('paste',[7,9,37,38,39,40,41,42,43,44,46,47,112,114,115,122,146]);
  family('cream',[77,78,79,80,81,82,97,113]);
  family('veg',[4,5,6,102,103,104,105,106,107,108,109,123,124,125,126,127,128,129,130,147]);
  family('ball',[120,134,135,136,137,139,140]);
  // Restoring frequency, internal damping, compliance, failure impulse.
  const config={
    slime:[6.8,10.8,1.05,Infinity],pudding:[11.4,5,.80,1020],
    egg:[7.4,9,.94,630],strand:[8.4,6,.88,875],konjac:[18,5,.58,1760],
    jelly:[14,6,.68,990],mochi:[9,10,.84,1660],foam:[14,10,.64,1130],
    paste:[17,9,.50,1580],cream:[9,12,.76,850],veg:[23,12,.32,1250],
    ball:[29,9,.43,Infinity],glass:[36,18,.05,1910]
  };
  family('ball',[162,163,164]);
  family('rigid',[148,149,150,151,152,153,154,155,156,157,158,159,160,161,165,166,167,168,169,170,171,172,173,174,175,176,177,178]);
  const roster=typeof module==='undefined'?Roster:require('./roster');
  family('paste',roster.list.filter(p=>p.sushi).map(p=>p.id));
  function kind(id){return tofu.level(id)?'tofu':map.get(id);}
  function node(x,y){return {x,y,u:x,v:y,vx:0,vy:0,remaining:1};}
  function init(p){
    const type=kind(p.id);
    if(type==='rigid'||type==='tofu')return p;
    if(!config[type])throw Error('unmapped material '+p.id);
    let [rate,damping,soft,limit]=config[type];
    if(p.id===85){rate=14;limit=1320;soft=.65;}
    if(p.id===86){rate=10.5;limit=955;soft=.86;}
    if(p.id===110)limit=930;
    if(p.id===142)limit=2390;
    const special=['egg','strand','konjac','slime','pudding'].includes(type);
    if(!special){soft*=clamp(.63+.5*p.soft,.6,1.28);limit*=clamp(.78+.22*p.mass,.78,1.25);}
    const string=type==='strand',cap=type==='pudding';
    const round=!!p.r||['slime','egg','ball','pudding'].includes(type);
    let x=p.hx,y=p.hy;
    if(type==='slime'){x=61;y=52;}
    if(type==='egg'){x=61;y=48;}
    if(cap){x=56;y=53;}
    if(string){x=59;y=48;}
    if(p.id===2){x=62;y=42;}
    const nodes=[],rim=[],links=[];
    const link=(i,j)=>{
      const a=nodes[i],b=nodes[j];
      links.push(i,j,Math.hypot(a.u-b.u,a.v-b.v));
    };
    if(string){
      // Eight independent strands; only neighbours on one strand share a bond.
      for(let j=0;j<8;j++)for(let i=0;i<10;i++){
        const k=nodes.length;
        nodes.push(node((i-4.5)*11.3+(j%3-1)*3,(j-3.5)*10+Math.sin(i*.96+j*.7)*4));
        rim.push(k);if(i)link(k,k-1);
      }
    }else{
      for(let i=0;i<N;i++){
        const a=T*i/N,c=Math.cos(a),s=Math.sin(a);
        const shape=round?1:1/Math.pow(c**8+s**8,.125);
        const wav=type==='slime'?1+.052*Math.cos(3*a+.65)+.029*Math.sin(5*a):
          type==='egg'?1+.09*Math.sin(3*a)+.05*Math.cos(5*a):1;
        nodes.push(node(c*(x-R)*shape*wav,s*(y-R)*shape*wav));rim.push(i);
      }
      for(let i=0;i<N;i++)link(i,(i+1)%N);
      // Surface at the top of a flan can touch a neighbour after overshoot.
      if(cap)for(let i=0;i<16;i++){
        const a=T*i/16;
        nodes.push(node(31*Math.cos(a),28*Math.sin(a)));rim.push(N+i);
      }
      // Picking, small projectiles and tip contacts need interior samples.
      nodes.push(node(0,0));
      for(let i=0;i<10;i++)nodes.push(node((x-R)*.47*Math.cos(T*i/10),(y-R)*.47*Math.sin(T*i/10)));
    }
    const g={type,rate,damping,soft,limit,nodes,rim,links,round,rx:x,ry:y,baseMass:p.mass,
      active:0,press:0,lock:0,damage:0,spread:1,ruptured:false,capX:0,capY:0,capVX:0,capVY:0,
      capZ:1,capVZ:0,baseInertia:p.inertia};
    p.gel=g;p.r=0;
    bounds(p);
    return p;
  }
  function bounds(p){
    const g=p.gel;
    let x=0,y=0,sum=0,rest=0;
    for(const i of g.rim){
      const n=g.nodes[i];
      x=Math.max(x,Math.abs(n.x));y=Math.max(y,Math.abs(n.y));
      sum+=n.x*n.x+n.y*n.y;rest+=n.u*n.u+n.v*n.v;
    }
    p.hx=x+R;p.hy=y+R;
    p.inertia=g.baseInertia*(p.mass/g.baseMass)*clamp(sum/rest,.25,3);
  }
  function copy(p){
    return p.gel?{...p,gel:{...p.gel,nodes:p.gel.nodes.map(b=>({...b}))}}:tofu.copy(p);
  }
  function setCap(g){
    if(g.type!=='pudding')return;
    const f=(1+g.press)*g.spread*clamp(1.14-.14*g.capZ,.8,1.3);
    for(let i=N;i<N+16;i++){
      const b=g.nodes[i],base=g.nodes[(i-N)*2];
      b.x=g.capX+b.u*f*b.remaining+(base.x-base.u*f*base.remaining)*.21;
      b.y=g.capY+b.v*f*b.remaining+(base.y-base.v*f*base.remaining)*.21;
    }
  }
  function load(p,angle,strength,spot,hold=false){
    const g=p.gel,c=Math.cos(angle-p.a),s=Math.sin(angle-p.a);
    const amount=clamp(strength,0,1);
    const k=amount*g.soft;
    const sticky=['slime','mochi','cream','egg'].includes(g.type);
    if(hold)g.press=k*(g.type==='slime'?.58:.4);
    const offset=spot?clamp((-spot.x*s+spot.y*c)/g.ry,-1,1):0;
    for(const n of g.nodes){
      const x=n.u*g.spread*n.remaining,y=n.v*g.spread*n.remaining;
      const u=(x*c+y*s)/g.rx,v=(-x*s+y*c)/g.ry;
      if(hold){
        const dx=x-(spot?.x||0),dy=y-(spot?.y||0);
        const local=g.press*.58/(1+(dx*dx+dy*dy)/1100);
        n.x=x*(1+g.press)+dx*local;n.y=y*(1+g.press)+dy*local;
      }else{
        const rear=clamp(.44-u*.64,0,1.2);
        const shift=sticky?-k*(g.type==='slime'?103:72)*rear**2/(1+1.35*(v-offset)**2):
          k*(g.type==='strand'?Math.sin(n.v*.12)*26:22)*rear;
        const across=v*k*(sticky?-13:8)*rear;
        n.x=x+c*shift-s*across;n.y=y+s*shift+c*across;
      }
    }
    g.capX=hold?0:-c*k*37;g.capY=hold?0:-s*k*37;
    g.capZ=1-k*(hold?.68:.25);
    setCap(g);bounds(p);
  }
  function excite(p,angle,power,spot,hold=false){
    if(!p.gel)return;
    load(p,angle,power,spot,hold);
    const g=p.gel,x=Math.cos(angle-p.a),y=Math.sin(angle-p.a);
    g.active=hold?65:210;
    if(hold)return;
    for(const n of g.nodes){
      const rel=(n.x*x+n.y*y)/g.rx;
      const speed=power*g.soft*(g.type==='slime'?125:104);
      n.vx-=x*rel*speed;n.vy-=y*rel*speed;
    }
    g.capVX=-x*power*144;g.capVY=-y*power*144;g.capVZ=power*5;
  }
  function release(p){
    if(p.gel?.press){p.gel.press=0;p.gel.active=175;}
    tofu.release(p);
  }
  function relax(p){
    const g=p.gel;
    if(!g||!g.active)return;
    if(g.lock)g.lock--;
    const {nodes,links,rate,damping,press,type}=g;
    const scale=(1+press)*g.spread;
    const cap=type==='pudding',strand=type==='strand';
    const ceiling=cap?N:nodes.length;
    const spring=rate*rate*dt,loss=Math.exp(-damping*dt);
    let motion=0;
    for(let i=0;i<ceiling;i++){
      const n=nodes[i],x=n.u*scale*n.remaining-n.x,y=n.v*scale*n.remaining-n.y;
      n.vx=(n.vx+x*spring)*loss;n.vy=(n.vy+y*spring)*loss;
      n.x+=n.vx*dt;n.y+=n.vy*dt;
      motion=Math.max(motion,Math.abs(x)+Math.abs(y)+.05*(Math.abs(n.vx)+Math.abs(n.vy)));
    }
    // Stretch constraints allow a long tail and independent sideways shear.
    for(let j=0;j<links.length;j+=3){
      const a=nodes[links[j]],b=nodes[links[j+1]],x=b.x-a.x,y=b.y-a.y;
      const d=Math.sqrt(x*x+y*y)+1e-7,rest=links[j+2]*scale;
      const correction=(1-rest/d)*(strand?.22:d>2.3*rest?.16:.018+.04*(1-g.soft));
      const dx=x*correction,dy=y*correction;
      a.x+=dx;a.y+=dy;b.x-=dx;b.y-=dy;
      a.vx+=dx*16;a.vy+=dy*16;b.vx-=dx*16;b.vy-=dy*16;
    }
    const frequency=cap?14:type==='egg'?10:rate;
    const drag=cap?4.7:type==='egg'?7:damping;
    const decay=Math.exp(-drag*dt),k=frequency**2*dt;
    const prev=g.capX;
    g.capVX=(g.capVX-g.capX*k)*decay;g.capVY=(g.capVY-g.capY*k)*decay;
    g.capX+=g.capVX*dt;g.capY+=g.capVY*dt;
    const length=Math.hypot(g.capX,g.capY),max=cap?39:24;
    if(length>max){g.capX*=max/length;g.capY*=max/length;}
    g.capVZ=(g.capVZ+(1/(1+press)**1.55-g.capZ)*k*1.4)*decay;
    g.capZ=clamp(g.capZ+g.capVZ*dt,.38,1.48);
    motion=Math.max(motion,Math.abs(prev)+Math.abs(g.capY)+Math.abs(g.capVX)*.05+Math.abs(g.capVY)*.05);
    if(!--g.active||motion<.16){
      for(const n of nodes){n.x=n.u*scale*n.remaining;n.y=n.v*scale*n.remaining;n.vx=n.vy=0;}
      g.capX=g.capY=g.capVX=g.capVY=g.capVZ=0;g.capZ=1/(1+press)**1.55;g.active=0;
    }
    setCap(g);bounds(p);
  }
  function shed(p,world,u,v,amount){
    const g=p.gel,C=Math.cos(p.a),S=Math.sin(p.a),nx=u*C-v*S,ny=u*S+v*C;
    const original=p.mass,loss=original*amount;
    const count=g.type==='strand'?3:2;
    const r=Math.sqrt(amount/count)*37;
    const pos=Math.hypot(u*g.rx,v*g.ry)*g.spread;
    for(let i=0;i<count;i++){
      const z=i-(count-1)/2,side=z*2.45*r;
      const mass=loss/count;
      world.debris.push({id:p.id,side:p.side,slot:-1,chunk:true,morsel:g.type,
        x:p.x+nx*pos-ny*side,y:p.y+ny*pos+nx*side,a:p.a+z,
        vx:p.vx+nx*126-ny*z*154,vy:p.vy+ny*126+nx*z*154,
        spin:z*9,curve:0,jump:0,mass,inertia:.5*mass*r*r,r,hx:r,hy:r,
        bounce:.12,drag:1.25,soft:p.soft,squash:0,out:false,glue:0});
    }
    p.mass-=loss;
    if(!p.glue){p.vx-=nx*126*loss/p.mass;p.vy-=ny*126*loss/p.mass;}
    // Material that tore away leaves a permanent dent at the contact.
    // Keep reference texture coordinates intact and shorten the nearby bonds.
    if(g.type!=='strand'){
      for(const n of g.nodes){
        const d=Math.hypot(n.u,n.v);
        if(d<1)continue;
        const facing=(n.u*u+n.v*v)/d;
        const bite=clamp((facing-.79)/.21,0,1);
        n.remaining=Math.max(.36,n.remaining*(1-bite*bite*amount*1.85));
      }
      g.links=g.links.slice();
      for(let j=0;j<g.links.length;j+=3){
        const a=g.nodes[g.links[j]],b=g.nodes[g.links[j+1]];
        g.links[j+2]=Math.hypot(a.u*a.remaining-b.u*b.remaining,a.v*a.remaining-b.v*b.remaining);
      }
    }
    g.spread*=Math.sqrt(1-amount*(g.type==='strand'?1:.66));g.lock=42;
    g.scar={x:u,y:v};
  }
  function hit(p,patch,sign,force,closing,world){
    if(!p.gel||closing<36)return false;
    const g=p.gel,C=Math.cos(p.a),S=Math.sin(p.a);
    const u=sign*(C*patch.nx+S*patch.ny),v=sign*(C*patch.ny-S*patch.nx);
    const spot=tofu.local(p,patch.x,patch.y);
    const speed=Math.min(2350,.42*closing+.58*force/p.mass);
    const k=clamp(speed/1030,.035,1.25)*g.soft;
    const string=g.type==='strand',viscous=g.type==='slime'||g.type==='egg';
    for(const [i,n] of g.nodes.entries()){
      const x=n.x-spot.x,y=n.y-spot.y;
      const w=1/(1+(x*x+y*y)/(viscous?1900:1150));
      const flat=Math.min(1.2,w*k);
      const compression=(viscous?42:29)*flat;
      const across=(-v*n.x+u*n.y)*k*(viscous?.74:.46)*(.6+w);
      const slip=string?Math.sin((i/10|0)*4.1)*k*31:0;
      const dx=-u*compression-v*across+slip,dy=-v*compression+u*across+(string?(i/10-4)*k*4:0);
      n.x+=dx;n.y+=dy;n.vx=clamp(n.vx+dx*4,-410,410);n.vy=clamp(n.vy+dy*4,-410,410);
      // A series of simultaneous contacts must not multiply the same
      // displacement indefinitely. Limit travel relative to the local rest point.
      const scale=g.spread*(1+g.press)*n.remaining,rx=n.x-n.u*scale,ry=n.y-n.v*scale;
      const travel=Math.hypot(rx,ry),max=viscous?130:string?84:60;
      if(travel>max){
        n.x=n.u*scale+rx*max/travel;n.y=n.v*scale+ry*max/travel;
        n.vx*=.3;n.vy*=.3;
      }
      if(string&&speed>350){
        n.u=clamp(n.u+slip*.06,-68,68);n.v=clamp(n.v+Math.sign(n.v)*k*.45,-55,55);
      }
    }
    g.capVX+=u*k*470;g.capVY+=v*k*470;g.capVZ=-k*8;
    g.capX+=u*k*12;g.capY+=v*k*12;g.capZ=clamp(g.capZ-k*.35,.45,1.35);
    g.active=222;
    let broken=false;
    if(world&&!g.lock&&Number.isFinite(g.limit)){
      const severity=speed/g.limit;
      g.damage+=severity**2*.45;
      if(g.type==='egg'&&!g.ruptured&&severity+g.damage*.22>1){
        g.ruptured=true;g.spread=1.19;p.drag*=.66;p.bounce=.03;broken=true;
      }else if(g.type!=='egg'&&severity+g.damage*.21>1&&p.mass>.48*g.baseMass){
        shed(p,world,u,v,clamp(.08+severity*.095,.13,.35));
        g.damage*=.18;broken=true;
      }
    }
    setCap(g);bounds(p);return broken;
  }
  return {init,kind,copy,load,excite,release,relax,hit,N};
})();
if(typeof module!=='undefined')module.exports=Soft;
