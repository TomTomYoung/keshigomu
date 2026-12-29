// World distances are independent of display scale and orientation.
const Physics = (() => {
  'use strict';
  const segment=typeof module==='undefined'?Segment:require('./segment');
  const damage=typeof module==='undefined'?Damage:require('./damage');
  const magnet=typeof module==='undefined'?Magnet:require('./magnet');
  const tofu=typeof module==='undefined'?Curd:require('./curd');
  const soft=typeof module==='undefined'?Soft:require('./soft');
  const geom=typeof module==='undefined'?Shape:require('./geometry');
  const surface=typeof module==='undefined'?Surface:require('./surface');
  const catalog=typeof module==='undefined'?Roster:require('./roster');
  const {Arenas:stages,Skills:skills,Board:board}=typeof module==='undefined'?{Arenas,Skills,Board}:require('./arenas');
  const W=1000,H=620,A=81,B=36,CORNER=34,DT=1/180,SPEED=1660,DRAG=970;
  const cross=(x,y,u,v)=>x*v-y*u;
  const clamp=(n,l,h)=>Math.max(l,Math.min(n,h));
  const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
  const layouts=[
    [285,423,-.23,715,197,.19],[344,474,.12,660,154,-.32],
    [251,225,.38,741,380,-.18],[408,467,-.30,597,140,.34],[269,364,.06,770,270,-.47]
  ];
  function defaults(){
    return {pin:false,arena:0,span:1,size:1,goal:3,win:'all',sides:[[0,11,116,84],[0,2,111,53]],allowed:Object.keys(skills)};
  }
  function body(x,y,a,side,slot,id){
    const props=catalog.list[id];

    const inertia=geom.inertia(props);
    return soft.init(tofu.init({...props,inertia,x,y,a,side,slot,cracks:0,vx:0,vy:0,spin:0,out:false,jump:0,curve:0,glue:0,squash:0}));
  }
  function setup(round=0,config=defaults(),stage=board.make(config.arena,config.span)){
    const {size,arena,sides}=config, {w,h}=stage;
    const coords=layouts[round%layouts.length];
    const pieces=[];
    for(let side=0;side<2;side++)for(let i=0;i<size;i++){
      let x,y,a;
      if((stage.factor||arena>=9) && size===1){
        const u=(arena>=9&&!stage.factor) ? .18 : .22+.023*(round%3),v=[.60,.43,.52,.34,.56][round%5];
        x=w*(side?1-u:u);y=h*(side?1-v:v);a=coords[side*3+2];
      }else if(size===1 && ![3,5,6,8].includes(arena)){
        const index=side*3;
        x=coords[index]*w/W; y=coords[index+1]*h/H; a=coords[index+2];
      } else {
        // Stagger the two flanks so allies have room to rotate and launch.
        const j=([[],[0],[0,1],[1,0,2],[1,3,0,2]][size][i]+round)%size;
        const inset=(j%2?.155:.24)*w;
        const edge=stage.factor?h*.15:90;
        const row=size===1?h*.62:edge+j*(h-2*edge)/(size-1);
        x=side?w-inset:inset;y=side?h-row:row;
        a=side?.1:-.1;
      }
      const disk=body(x,y,a,side,i,sides[side][i]);
      disk.index=pieces.length;pieces.push(disk);
    }
    return pieces;
  }
  function create(config=defaults(),round=0){
    const layout=board.make(config.arena,config.span);
    const stage={...layout,holes:layout.holes.slice()};
    const pools=stage.zones.filter(z=>z.type==='oil').map(z=>({...z,fuel:1,lit:false}));
    return {stage,config,pieces:setup(round,config,stage),turn:round%2,ply:0,hands:damage.hands(),curds:[],retirements:[],used:[[],[]],
      blocks:stage.blocks.map((b,i)=>prop(b,config.pin,-1-i)),traps:[],bolt:null,debris:[],marks:[],scars:[],pools,effect:null};
  }
  // Mass relative to one eraser, sliding resistance, restitution, magnetic response.
  const articles={
    ruler:['定規',.68,.68,.59,0],case:['筆箱',3.6,1.15,.29,0],
    pencil:['鉛筆',.43,.52,.46,0],sharpener:['鉛筆削り',1.32,.89,.42,.34],
    clip:['クリップ',.49,.78,.54,1.35],roll:['テープの巻き',.86,.56,.61,0],
    cap:['キャップ',.31,.56,.72,0],bumper:['バンパー',1,1,1.25,0],tape:['両面テープ',1,1,0,0]
  };
  function prop(b,pin,index){
    const [name,mass,drag,bounce,magnet]=articles[b.kind];
    const fixed=!!(pin||b.fixed||b.kind==='bumper'||b.kind==='tape');
    const p={...b,name,index,prop:true,fixed,vx:0,vy:0,spin:0,jump:0,glue:0,curve:0,
      soft:0,squash:0,out:false,drag,bounce,magnet,mass:fixed?Infinity:mass};
    p.inertia=fixed?Infinity:geom.inertia(p);
    return p;
  }
  function shoot(p, angle, power){
    const speed=SPEED*clamp(power,0,1)/Math.pow(p.mass,.21);
    p.vx=speed*Math.cos(angle);p.vy=speed*Math.sin(angle);
  }
  function outside(x,y,stage=stages[0],air=false){
    const dx=Math.max(0,CORNER-x,x-stage.w+CORNER);
    const dy=Math.max(0,CORNER-y,y-stage.h+CORNER);
    return dx*dx+dy*dy>CORNER*CORNER || (!air && stage.holes.some(h=>(h.x-x)**2+(h.y-y)**2<h.r*h.r));
  }
  function slope(stage,x){
    if(stage.id===2 || stage.id===8)return [0,370];
    if(stage.id===7)return [x<stage.w/2?-370:370,0];
    return [0,0];
  }
  function move(p,stage,world){
    if(p.curd)tofu.relax(p);
    if(p.gel)soft.relax(p);
    p.squash*=.94;
    const airborne=p.jump>0;
    p.jump=Math.max(0,p.jump-DT);
    let grip=1;
    if(world&&!airborne&&(p.vx||p.vy||p.spin||p.burn||p.oily||p.damp||p.hot||p.steam||world.flames))grip=surface.sample(world,p,DT);
    if(world&&p.damage&&retire(world,p))return;
    if(p.out)return;
    if(p.vx || p.vy){
      if(world&&!airborne){
        surface.lay(world,p);
      }
      if(!airborne) {
        const [gx,gy]=slope(stage,p.x);
        p.vx+=gx*DT;p.vy+=gy*DT;
      }
      if(p.curve){
        const theta=p.curve*p.spin*DT;
        const c=Math.cos(theta),s=Math.sin(theta);
        [p.vx,p.vy]=[p.vx*c-p.vy*s,p.vx*s+p.vy*c];
      }
      const speed=Math.hypot(p.vx,p.vy);
      const drag=airborne?80:DRAG*p.drag*stage.friction*grip;
      const f=speed?Math.max(0,1-drag*DT/speed):0;
      p.x+=p.vx*DT*(1+f)/2;p.y+=p.vy*DT*(1+f)/2;
      p.vx*=f;p.vy*=f;
    }
    const spin=Math.sign(p.spin)*Math.max(0,Math.abs(p.spin)-DT*(p.chunk?32:p.curve?14:8)*Math.max(.82,p.drag)*(airborne?1:p.groundSpin||1));
    p.a+=(spin+p.spin)*DT/2;
    p.spin=spin;
  }
  function disks(p,q){
    const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy),depth=p.r+q.r-d;
    if(depth<=0)return null;
    const nx=d?dx/d:1,ny=d?dy/d:0;
    return {nx,ny,depth,x:p.x+nx*(p.r-depth*.5),y:p.y+ny*(p.r-depth*.5)};
  }
  function boxDisk(p,q){
    const c=Math.cos(p.a),s=Math.sin(p.a),dx=q.x-p.x,dy=q.y-p.y;
    const x=c*dx+s*dy,y=c*dy-s*dx;
    let u=clamp(x,-p.hx,p.hx),v=clamp(y,-p.hy,p.hy);
    const len=Math.hypot(x-u,y-v);
    let depth=q.r-len,fx,fy;
    if(depth<=0)return null;
    if(len>0){fx=(x-u)/len;fy=(y-v)/len;}
    else if(p.hx-Math.abs(x)<p.hy-Math.abs(y)){
      fx=x<0?-1:1;fy=0;u=fx*p.hx;depth+=p.hx-Math.abs(x);
    }else{
      fx=0;fy=y<0?-1:1;v=fy*p.hy;depth+=p.hy-Math.abs(y);
    }
    return {nx:c*fx-s*fy,ny:s*fx+c*fy,depth,x:p.x+c*u-s*v,y:p.y+s*u+c*v};
  }
  function contact(p,q) {
    if(p.hulls||q.hulls)return geom.contact(p,q);
    if(p.curd||q.curd||p.gel||q.gel)return tofu.contact(p,q);
    const dx=q.x-p.x,dy=q.y-p.y;
    const reach=p.hx+p.hy+q.hx+q.hy;
    if(Math.abs(dx)>reach || Math.abs(dy)>reach)return null;
    if(p.r && q.r)return disks(p,q);
    if(q.r)return boxDisk(p,q);
    if(p.r){
      const hit=boxDisk(q,p);
      if(hit){hit.nx*=-1;hit.ny*=-1;}
      return hit;
    }
    // Four separating axes, followed by clipping the incident edge.
    const c=Math.cos(p.a),s=Math.sin(p.a),d=Math.cos(q.a),t=Math.sin(q.a);
    const axes=[[c,s,p.hx],[-s,c,p.hy],[d,t,q.hx],[-t,d,q.hy]];
    const cos=Math.abs(c*d+s*t),sin=Math.abs(c*t-s*d);
    const span=[p.hx+q.hx*cos+q.hy*sin,p.hy+q.hy*cos+q.hx*sin,
                q.hx+p.hx*cos+p.hy*sin,q.hy+p.hy*cos+p.hx*sin];
    let depth=Infinity,id=0,nx,ny;
    for(let k=0;k<4;k++){
      const [x,y]=axes[k],dist=dx*x+dy*y;
      const overlap=span[k]-Math.abs(dist);
      if(overlap<=0)return null;
      if(overlap<depth){
        depth=overlap;id=k;
        nx=dist<0?-x:x;ny=dist<0?-y:y;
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

  function resolve(p,q,hit,world){
    const {x,y,nx,ny,depth}=hit;
    const ax=x-p.x,ay=y-p.y,bx=x-q.x,by=y-q.y;
    const rel=(u,v)=>(q.vx-p.vx-q.spin*by+p.spin*ay)*u+(q.vy-p.vy+q.spin*bx-p.spin*ax)*v;
    const approach=-rel(nx,ny);
    // The compressed side sticks until the impulse exceeds the available grip.
    if(p.glue && approach*q.mass>p.glue){p.glue=0;soft.release(p);}
    if(q.glue && approach*p.mass>q.glue){q.glue=0;soft.release(q);}
    const m1=p.glue?0:1/p.mass,m2=q.glue?0:1/q.mass;
    const i1=p.glue?0:1/p.inertia,i2=q.glue?0:1/q.inertia;
    if(!m1&&!m2)return 0;
    const shift=(depth+.0002)/(m1+m2);
    p.x-=nx*shift*m1;p.y-=ny*shift*m1;
    q.x+=nx*shift*m2;q.y+=ny*shift*m2;
    const mass=(u,v)=>m1+m2+cross(ax,ay,u,v)**2*i1+cross(bx,by,u,v)**2*i2;
    function impulse(u,v,f){
      p.vx-=u*f*m1;p.vy-=v*f*m1;q.vx+=u*f*m2;q.vy+=v*f*m2;
      p.spin-=cross(ax,ay,u,v)*f*i1;q.spin+=cross(bx,by,u,v)*f*i2;
    }
    if(world)surface.exchange(world,p,q);
    if(approach<=0)return 0;
    const wet=p.gel?.type==='slime'||q.gel?.type==='slime';
    const bounce=approach>95?(wet?.055:q.fixed?q.bounce:(p.bounce+q.bounce)/2):0;
    const force=approach*(1+bounce)/mass(nx,ny);
    impulse(nx,ny,force);
    impulse(-ny,nx,clamp(-rel(-ny,nx)/mass(-ny,nx),-.24*force,.24*force));
    for(const k of [p,q])if(!k.fixed){
      if(!k.curd&&!k.gel)k.squash=Math.min(.30,k.soft*approach/4600);
      k.spin=clamp(k.spin,-28,28);
      k.curve=0;
    }
    if(p.curd||q.curd||p.gel||q.gel){
      hit.food=true;
      const a=(p.gel?soft:tofu).hit(p,hit,1,force,approach,world);
      const b=(q.gel?soft:tofu).hit(q,hit,-1,force,approach,world);
      hit.broken=a||b;
      if(hit.broken){
        hit.brokeP=a;hit.brokeQ=b;
        if(world){retire(world,p);retire(world,q);}
      }
    }
    if(world&&(p.chunk||q.chunk)){
      surface.cushion(world,p,q,approach);surface.cushion(world,q,p,approach);
    }
    return approach;
  }
  function step(pieces,onHit,onFall,world){
    const stage=world?.stage||stages[0];
    const live=world?.debris.length?[...pieces,...world.debris]:world?.bolt?pieces.slice():pieces;
    if(world?.bolt)live.push(world.bolt);
    const initialChunks=world?.debris.length;
    const blocks=world?.blocks||[];
    const mobile=p=>!p.out&&!p.fixed&&(p.vx||p.vy||p.spin);
    for(const b of blocks)if(!b.out&&!b.fixed&&(mobile(b)||b.burn||b.oily||b.damp||b.hot||b.steam||world.flames))move(b,stage,world);

    for(const p of live)if(!p.out)move(p,stage,world);
    function collide(p,q){
      if(q.prop && !p.hulls && (Math.abs(p.x-q.x)>p.hx+p.hy+q.hx+q.hy+30||
        Math.abs(p.y-q.y)>p.hx+p.hy+q.hx+q.hy+30))return;
      if(p.curd||q.curd||p.gel||q.gel){
        if(!(p.vx||q.vx||p.vy||q.vy||p.spin||q.spin||p.curd?.active||q.curd?.active||p.gel?.active||q.gel?.active))return;
      }
      const hit=contact(p,q);
      if(!hit)return;
      // Orient the artwork by the incoming velocity, before the impulse reverses it.
      if(onHit)hit.reverse=(p.vx+q.vx)*hit.nx+(p.vy+q.vy)*hit.ny<0;
      const speed=resolve(p,q,hit,world);
      if(onHit&&(speed>80||hit.broken))onHit(hit,speed,p,q);
      if(p.projectile)p.out=true;
      if(q.projectile)q.out=true;
    }
    for(let i=0;i<live.length;i++){
      const p=live[i];
      if(p.out||p.jump>0)continue;
      for(let j=i+1;j<live.length;j++){
        const q=live[j];
        if(p.out)break;
        if(!q.out && !q.jump && !(q.projectile&&q.owner===i))collide(p,q);
      }
      if(world){
        for(const b of blocks)if(!b.out&&!p.out)collide(p,b);
        for(const b of world.traps)if(!p.out && !p.projectile && !p.chunk && b.side!==p.side && !b.spent && (p.gel?contact(p,b):distance(p,b)<b.r+Math.min(p.hx,p.hy))){
          b.spent=true;p.vx=p.vy=p.spin=0;p.glue=Infinity;
        }
      }
    }
    // Process only awake props against the other desk objects. This keeps a
    // 12x board with hundreds of resting items out of a quadratic pair loop.
    const visited=new Set();
    for(const b of blocks)if(mobile(b)){
      visited.add(b);
      for(const q of blocks)if(!q.out&&!visited.has(q))collide(b,q);
    }
    for(const trap of world?.traps||[])if(!trap.spent&&trap.side!==world.turn){
      for(const b of blocks)if(mobile(b)&&contact(b,trap)){
        trap.spent=true;b.glue=Infinity;b.vx=b.vy=b.spin=0;break;
      }
    }
    // Sub-step impulses can keep a crumb vibrating between two soft bodies
    // on a slope. Once the whole group is below the resting speed, settle it.
    if(world?.ticks>180 && world.debris.length && !blocks.some(mobile) &&
       live.every(p=>p.out||(!p.jump&&!p.curd?.active&&!p.gel?.active&&Math.hypot(p.vx,p.vy,p.spin*60)<1.5))){
      for(const p of live)if(!p.out)p.vx=p.vy=p.spin=0;
    }
    // Resolve resting contacts as a group. A later neighbour may have
    // pushed a stationary piece back into one visited earlier in this step.
    if(world && !blocks.some(mobile) && live.some(p=>p.curd||p.gel) && !live.some(p=>!p.out&&(p.vx||p.vy||p.spin||p.jump||p.curd?.active||p.gel?.active))){
      const all=live.concat(world.blocks);
      for(let pass=0;pass<48;pass++){
        let depth=0;
        for(let i=0;i<live.length;i++){
          const p=live[i];if(p.out)continue;
          for(let j=i+1;j<all.length;j++){
            const q=all[j];if(q.out)continue;
            const h=contact(p,q);
            if(!h||h.depth<.003)continue;
            // A crumb wedged between a glued piece and another surface
            // can cycle between two normals. Find its closest free position
            // without applying another impulse or moving a pinned body.
            const crumb=p.chunk?p:q.chunk?q:null;
            if(pass===32&&crumb&&!crumb.glue&&h.depth>.15){
              const x=crumb.x,y=crumb.y;
              let free=false;
              for(let r=1;r<=48&&!free;r+=1.5)for(let k=0;k<24;k++){
                const t=k*Math.PI/12;
                crumb.x=x+r*Math.cos(t);crumb.y=y+r*Math.sin(t);
                if(all.every(o=>o===crumb||o.out||!contact(crumb,o))){
                  free=true;break;
                }
              }
              if(free)continue;
              crumb.x=x;crumb.y=y;
            }
            depth=Math.max(depth,h.depth);
            if(pass<4)resolve(p,q,h,world);
            else{
              // Tiny crumbs wedged between large pieces need a balanced
              // final position solve. Never change velocity here.
              const a=p.glue?0:1,b=q.glue||q.fixed?0:1;
              if(!a&&!b)continue;
              const d=(h.depth+.015)/(a+b);
              p.x-=a*h.nx*d;p.y-=a*h.ny*d;q.x+=b*h.nx*d;q.y+=b*h.ny*d;
            }
          }
        }
        if(depth<.003)break;
      }
    }
    let moving=world?.debris.length!==initialChunks;
    function check(p){
      if(p.out||p.fixed)return;
      if(outside(p.x,p.y,stage,p.jump>0)){
        p.out=true;
        if(!p.projectile && !p.chunk && onFall)onFall(p);
      }else if(p.vx||p.vy||p.spin||p.jump||p.curd?.active||p.gel?.active)moving=true;
    }
    for(const p of live)check(p);
    for(const b of blocks)check(b);
    return moving;
  }
  function survivors(pieces,side){
    return pieces.filter(p=>p.side===side&&!p.out);
  }
  function outcome(pieces,win='all'){
    const lost=[0,1].map(side=>{
      const army=pieces.filter(p=>p.side===side);
      if(win==='captain')return army[0].out;
      return win==='first'?army.some(p=>p.out):army.every(p=>p.out);
    });
    return lost[0]&&lost[1]?'draw':lost[0]?1:lost[1]?0:null;
  }
  function available(m,key){
    if(!damage.allowed(m.hands[m.turn],key))return false;
    return ['normal','spin','spot','rest'].includes(key)||(m.config.allowed.includes(key)&&!m.used[m.turn].includes(key)&&Object.hasOwn(skills,key));
  }
  function marker(m,key,x,y,a=0,extent=0){
    if(key==='oil'||key==='carve'){
      const r=key==='oil'?48:42+Math.min(39,extent*.22);
      return {kind:key,x,y,a,hx:r,hy:r,r,extent:Math.min(510,extent),side:m.turn};
    }
    const r=key==='tape'?56:0;
    return prop({kind:key,x,y,a,hx:r||126,hy:r||20,r,side:m.turn},m.config.pin,-1000-m.ply);
  }
  function canPlace(m,b){
    const {x,y}=b,c=Math.abs(Math.cos(b.a)),s=Math.abs(Math.sin(b.a));
    const mx=b.r||b.hx*c+b.hy*s,my=b.r||b.hy*c+b.hx*s;
    if(x<mx+8||y<my+8||x>m.stage.w-mx-8||y>m.stage.h-my-8)return false;
    if(b.kind==='oil')return !outside(x,y,m.stage);
    const pad={...b,hx:b.hx+9,hy:b.hy+9,r:b.r?b.r+9:0};
    return ![...m.pieces,...m.debris,...m.blocks,...m.traps,...m.stage.holes.map(h=>({...h,hx:h.r,hy:h.r,a:0}))].some(p=>!p.out && contact(p,pad));
  }
  const remaining=p=>p.mass/catalog.list[p.id].mass;
  const broken=p=>p.retiredDamage??damage.damage(remaining(p),p.cracks);
  const boost=(key,clicks)=>key==='dash'?1.32:key==='pen'?1+.16*clamp(clicks||1,1,3):1;
  function forecast(m,{i,key='normal',power=1,clicks}){
    const p=m.pieces[i];
    return damage.predict(m.hands[m.turn],catalog.list[p.id],key,power,power*boost(key,clicks),remaining(p),p.cracks);
  }
  function retire(m,p,angle){
    if(p.out||p.chunk||p.prop||p.projectile||!damage.retired(broken(p)))return false;
    p.retiredDamage=broken(p);
    const loss=damage.percent(p.retiredDamage);
    m.retirements.push({name:p.name,side:p.side,loss,tofu:!!p.curd});
    if(p.curd&&!outside(p.x,p.y,m.stage)){
      m.curds.push({x:p.x,y:p.y,r:48+48*Math.sqrt(remaining(p))});
      if(angle!==undefined)tofu.shatter(p,angle,m);
    }
    if(p.burn){
      p.ash=true;m.scars.push({x:p.x,y:p.y,r:35});
    }
    p.out=p.retired=true;
    p.vx=p.vy=p.spin=p.jump=p.burn=0;
    return true;
  }
  // A single validated move is shared by the AI, pointer and keyboard.
  function launch(m,action){
    // Resolve the finite stroke again on the live board. A preview is not
    // authority to launch a different piece or hit through a blocker.
    if(action.stroke){
      const {a,b,power}=action.stroke;
      if(!a||!b||!(power>=.06&&power<=1)||!damage.hitsBody(action.key)||action.key==='spin')return false;
      const result=segment.sweep(m,a,b,power);
      if(!result||result.blocked||result.i!==action.i)return false;
      action={...action,...result};
    }
    const {i,key='normal',angle=0,power=1}=action,p=m.pieces[i];
    if(!p||p.out||p.side!==m.turn||!available(m,key)||m.moving)return false;
    if(!Number.isFinite(angle)||!Number.isFinite(power)||power<0||power>1)return false;
    if(key==='spot'&&!action.stroke){
      const at=action.spot;
      if(!at||!Number.isFinite(at.x)||!Number.isFinite(at.y))return false;
      const hit=geom.spot(p,at.x,at.y);
      if(!hit||distance(at,hit)>.1)return false;
    }
    if(key==='spin'&&(![-1,1].includes(action.release)||
      ![action.left,action.right].every(t=>Number.isFinite(t)&&t>=.18&&t<=1)))return false;
    if(key==='pen'&&action.clicks!=null&&(!Number.isInteger(action.clicks)||action.clicks<1||action.clicks>3))return false;
    const next=forecast(m,action);
    if(['ruler','tape','oil','carve'].includes(key)){
      if(action.extent!=null&&(!Number.isFinite(action.extent)||action.extent<0))return false;
      const b=marker(m,key,action.x,action.y,angle,action.extent);
      if(!Number.isFinite(b.x+b.y+angle)||!canPlace(m,b))return false;
      if(key==='carve')m.stage.holes.push({x:b.x,y:b.y,r:b.r,carved:true,placed:true});
      else if(key==='oil')surface.pour(m,b);
      else (key==='ruler'?m.blocks:m.traps).push(b);
    }else if(key==='stick'){
      p.glue=650+1600*clamp(power,0,1);
      if(p.gel)soft.excite(p,angle,power,action.spot,true);
      else if(p.curd)tofu.squeeze(p,power,action.spot);
      else p.squash=.2;
    }else if(key==='bolt'){
      const dart=body(p.x,p.y,angle,p.side,-1,0);
      Object.assign(dart,{owner:i,projectile:true,hx:29,hy:9,mass:.69,inertia:225,drag:.64,bounce:.82});
      shoot(dart,angle,power);dart.vx*=1.22;dart.vy*=1.22;
      m.bolt=dart;
    }else if(key!=='rest'&&!damage.retired(next.damage)){
      shoot(p,angle,power);
      // Offset impulses split the same energy budget between translation
      // and rotation. The signed lever is zero on a line through the mass centre.
      if(action.stroke||key==='spot'||(key==='normal'&&(p.cx||p.cy))){
        const at=action.stroke||key==='spot'?action.spot:{x:-p.cx,y:-p.cy};
        const r=geom.lever(p,at,angle),k=1/Math.sqrt(1+r*r*p.mass/p.inertia);
        p.vx*=k;p.vy*=k;
        p.spin=clamp(Math.hypot(p.vx,p.vy)*r*p.mass/p.inertia,-30,30);
        p.curve=action.stroke?0:.018+.012*p.soft;
      }
      const factor=boost(key,action.clicks);
      if(key==='jump')p.jump=.18+.12*power;
      if(key==='spin'){
        // Both ends load the pivot. Releasing the opposite end reverses torque.
        const force=(action.left+action.right)*.5;
        const arm=p.hx*(1-.12*p.soft);
        const torque=arm*force*820*(Number.isFinite(action.leverage)?clamp(action.leverage,.25,1):1);
        p.spin=action.release*clamp(torque/p.inertia,3,22)*(action.braced?1.25:1);
        p.curve=.019+.015*p.soft;
      }
      p.vx*=factor;p.vy*=factor;
      if(action.stroke)p.spin*=factor;
      if(p.gel)soft.excite(p,angle,power*factor,action.spot);
      else tofu.kick(p,angle,power*factor);
    }
    m.retirements=[];
    m.hands[m.turn]=next.hand;
    p.cracks=next.cracks;
    retire(m,p,angle);
    if(Object.hasOwn(skills,key))m.used[m.turn].push(key);
    m.effect=null;
    m.moving=true;m.ticks=0;
    return true;
  }
  function tick(m,onHit,onFall){
    surface.advance(m,DT);magnet.step(m,DT);
    let moving=step(m.pieces,onHit,onFall,m);
    // A last moving object can leave the desk in this tick. Exclude it
    // before the final resting-contact pass.
    if(!moving && m.debris.length)moving=step(m.pieces,onHit,onFall,m);
    if(m.bolt?.out)m.bolt=null;
    if(m.blocks.some(b=>b.out))m.blocks=m.blocks.filter(b=>!b.out);
    if(m.pools.some(z=>z.lit)||m.pieces.some(p=>p.burn&&!p.out)||m.blocks.some(b=>b.burn))moving=true;
    if(m.debris.length)m.debris=m.debris.filter(p=>!p.out);
    // Failsafe for a pinball trapped between bumper faces.
    if(++m.ticks>1800){
      for(const p of [...m.pieces,...m.debris,...m.blocks])p.vx=p.vy=p.spin=p.jump=p.burn=0;
      m.bolt=null;return false;
    }
    return moving;
  }
  function finish(m){
    const winner=outcome(m.pieces,m.config.win);
    m.turn=1-m.turn;m.ply++;surface.next(m);m.bolt=null;m.moving=false;
    m.blocks=m.blocks.filter(b=>b.side!==m.turn);
    m.traps=m.traps.filter(b=>b.side!==m.turn);
    for(const p of m.pieces){
      if(p.side===m.turn||p.glue===Infinity){p.glue=0;soft.release(p);}
      p.squash=p.curve=0;
    }
    return winner;
  }
  function simulate(pieces,who,angle,power){
    const copy=pieces.map(soft.copy);
    shoot(copy[who],angle,power);
    for(let i=0;i<1800&&step(copy);i++){}
    return copy;
  }
  function cloneWorld(m){
    return {...m,hands:m.hands.map(h=>({...h})),curds:m.curds.slice(),retirements:[],scars:m.scars.slice(),stage:{...m.stage,holes:m.stage.holes.slice()},pools:m.pools.map(z=>({...z})),marks:m.marks.map(t=>({...t})),pieces:m.pieces.map(soft.copy),debris:m.debris.map(soft.copy),blocks:m.blocks.map(b=>({...b})),traps:m.traps.map(b=>({...b})),used:m.used.map(a=>a.slice())};
  }
  // Only the free-flight portion is visible. The player still has to
  // predict the impulse, ricochets and possible friendly collisions.
  function trace(m,action){
    const sim=cloneWorld(m),path=[];
    if(!launch(sim,action))return path;
    const p=sim.bolt||sim.pieces[action.i];
    if(p.out)return path;
    const magnetic=sim.pieces.some(x=>x.model==='magnet'&&!x.out);
    const others=sim.pieces.filter((q,i)=>!q.out && i!==action.i).concat(sim.blocks,sim.debris);
    for(let t=0;t<540;t++){
      if(magnetic){
        let touched=false;
        const moving=tick(sim,(h,s,a,b)=>{if(a===p||b===p)touched=true;});
        if(touched||!moving||p.out)break;
        if(t%3===0)path.push({x:p.x,y:p.y,ground:p.surfaceType});
        continue;
      }
      surface.advance(sim,DT);move(p,sim.stage,sim);
      if(p.out)break;
      if(outside(p.x,p.y,sim.stage,p.jump>0))break;
      if(!p.jump && others.some(q=>contact(p,q)))break;
      if(!p.jump && !p.projectile && sim.traps.some(b=>b.side!==p.side&&(p.gel?contact(p,b):distance(p,b)<b.r+Math.min(p.hx,p.hy))))break;
      if(t%3===0)path.push({x:p.x,y:p.y,ground:p.surfaceType});
      if(!p.vx&&!p.vy)break;
    }
    return path;
  }
  function preview(m,action){
    const sim=cloneWorld(m);
    if(!launch(sim,action))return null;
    while(tick(sim)){}
    return sim.pieces;
  }
  function choose(m,level,random=Math.random){
    const side=m.turn,own=survivors(m.pieces,side),enemies=survivors(m.pieces,1-side);
    const {w,h}=m.stage;
    const long=!!m.stage.factor;
    const nearest=p=>enemies.reduce((a,b)=>distance(p,a)<distance(p,b)?a:b);
    const attacks=['normal','jump','bolt','spin','dash','pen','spot'].filter(k=>available(m,k));
    if(!attacks.length){
      const key=available(m,'stick')?'stick':'rest';
      return {i:m.pieces.indexOf(own[0]),key,angle:0,power:1};
    }
    let best=-Infinity,choice;
    const tries=[5,15,32][level];
    for(let n=0;n<tries;n++){
      const p=own[n%own.length];
      const q=long&&n<own.length?nearest(p):enemies[Math.floor(n/own.length)%enemies.length];
      const dist=distance(p,q),cone=Math.min(.78,160/dist);
      const angle=Math.atan2(q.y-p.y,q.x-p.x)+(n<own.length?0:cone*(random()*2-1));
      const key=n<own.length?attacks[0]:attacks[Math.floor(random()*attacks.length)];
      const power=long&&n<own.length&&dist>1550?1:clamp((.66+.39*random())*(key==='pen'?.77:key==='dash'?.86:1),.25,1);
      const action={i:m.pieces.indexOf(p),key,angle,power,release:random()<.5?1:-1,left:.8,right:.9,clicks:3};
      if(key==='spot')action.spot=geom.spot(p,p.hx*.85,p.hy*.87*action.release);
      if(damage.hitsBody(key))action.power=damage.safePower(p,remaining(p),p.cracks,boost(key,3),power);
      const result=preview(m,action);
      if(!result)continue;
      const next=forecast(m,action);
      let score=(key==='normal'?25:0)-damage.turns(next.hand)*95-next.damage*.9;
      result.forEach((r,i)=>{
        if(m.pieces[i].out)return;
        const safe=Math.min(long?450:Infinity,r.x,w-r.x,r.y,h-r.y);
        score+=(r.side===side?1:-1)*(r.out?-900:safe+300*(r.mass-m.pieces[i].mass));
      });
      if(long){
        // Reward closing a long gap and pushing enemies towards an edge.
        const end=result[action.i];
        if(!end.out){
          const gain=distance(p,nearest(p))-distance(end,nearest(p));
          score+=clamp(gain,-1400,1400)*.47;
          const target=result[m.pieces.indexOf(q)];
          if(!target.out)score+=Math.min(distance(target,q),1000)*.45;
        }
      }
      const winner=outcome(result,m.config.win);
      if(winner!==null)score+=winner==='draw'?-200:winner===side?2500:-2500;
      if(score>best){choice=action;best=score;}
    }
    if(best<0 && level>0 && (!long||best< -580)){
      // If the line of attack is blocked, consider defending for a turn.
      const i=choice.i,p=m.pieces[i],q=enemies[0];
      const a=Math.atan2(q.y-p.y,q.x-p.x);
      for(const key of ['ruler','tape','stick']){
        if(!available(m,key))continue;
        const x=p.x+Math.cos(a)*170,y=p.y+Math.sin(a)*170,angle=a+Math.PI/2;
        if(key==='stick'||canPlace(m,marker(m,key,x,y,angle)))return {i,key,x,y,angle,power:.92};
      }
    }
    const error=[.34,.14,.034][level];
    choice.angle+=error*(random()*2-1);
    choice.power=clamp(choice.power-(random()-.15)*error,.38,1);
    const p=m.pieces[choice.i];
    if(damage.hitsBody(choice.key))choice.power=damage.safePower(p,remaining(p),p.cracks,boost(choice.key,choice.clicks),choice.power);
    return choice;
  }
  function plan(pair,level,random){
    return choose({...create(),turn:1,pieces:pair},level,random);
  }
  return {W,H,A,B,CORNER,DT,SPEED,DRAG,clamp,defaults,setup,create,shoot,step,contact,outside,slope,
    outcome,survivors,simulate,plan,broken,forecast,available,marker,canPlace,launch,tick,finish,choose,preview,trace,distance};
})();
if(typeof module!=='undefined')module.exports=Physics;
