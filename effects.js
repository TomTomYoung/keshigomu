// All visual state lives outside the solver, CPU clones and aim previews.
const BattleFX=(()=>{
  'use strict';
  const rows=['jab','hook','heavy','press','orbit','azure','quick','jet','corona','geyser','loop','nova','burst','stomp','flash','repel','drive','split','pulse','block'];
  const {PI,sin,cos,hypot,min,max,abs}=Math, tau=2*PI;
  const sat=x=>min(1,max(0,x)),ease=x=>1-(1-sat(x))**3;
  const hash=x=>{const v=sin(x*143.674+1)*47294.38;return v-Math.floor(v);};
  // edge, body, highlight
  const paint={
    blue:['#1553d5','#43d9ff','#eaffff'],red:['#c52647','#ff8355','#fff6b6'],
    gold:['#e06408','#ffcb13','#fffde7'],metal:['#c65c08','#ffda49','#fffef5'],
    hot:['#bf1c27','#ff790f','#ffef71'],magnet:['#5639d5','#49caff','#fdffff'],
    sand:['#985020','#eda244','#fff0b5'],water:['#087abb','#36dfff','#eeffff'],
    glue:['#702792','#d090ff','#fff9ff'],slime:['#007478','#2bf5c0','#e9fffa'],
    sticky:['#0c625b','#82df65','#f0ffd8'],wax:['#c69546','#ffdc88','#ffffe5'],
    tofu:['#a77a44','#f6eac9','#fffef5'],egg:['#cc610f','#ffaa00','#ffffce'],
    pudding:['#994320','#fcb02b','#fff1a1'],jelly:['#c12560','#ff6395','#ffedef'],
    veg:['#448342','#b0da4f','#fffebd'],cream:['#bf805c','#ffdcbd','#fffaf1'],
    glass:['#1376cd','#71eaff','#ffffff']
  };
  const liquid=new Set(['egg','pudding','slime','water','glue','sticky','jelly','cream','wax']);
  function material(p){
    if(p.curd)return 'tofu';
    const kind=p.gel?.type;
    if(kind==='ball')return '';
    if(['paste','mochi','foam','strand'].includes(kind))return 'cream';
    if(kind==='konjac')return 'jelly';
    if(paint[kind])return kind;
    if(p.model==='metal'||p.kind==='clip'||p.kind==='sharpener')return 'metal';
    return '';
  }
  function reaction(h,s,p,q){
    const a=material(p),b=material(q),pair=[p,q];
    const soft=[a,b].find(k=>k&&k!=='metal');
    if(h.broken||soft){
      const k=(h.brokeP?a:h.brokeQ?b:soft)||'tofu';
      return [k==='glass'&&h.broken?'burst':h.broken?'split':'pulse',k];
    }
    if(p.glue||q.glue||pair.some(u=>u.model==='pad'&&u.drag>1))return ['block','blue'];
    if(p.projectile||q.projectile)return ['corona','hot'];
    if(a==='metal'||b==='metal')return ['nova','metal'];
    if(pair.some(u=>u.model==='rubber'||u.kind==='bumper'||u.gel?.type==='ball'))return ['repel','blue'];
    if(s>930)return ['heavy','red'];
    if(s>530)return ['hook','gold'];
    return ['jab','gold'];
  }
  function create(reduce){
    const events=[],tracks=new Map(),recent=new WeakMap();
    let clock=0,seq=0,won=-10,side=0;
    const live=()=>!reduce.matches;
    function reset(){
      events.length=0;tracks.clear();clock=seq=0;won=-10;
    }
    function emit(id,p,size,life,angle,tint,count=0,attach=null,flip=1){
      if(!live())return;
      if(events.length>=60)events.shift();
      events.push({id,x:p.x,y:p.y,angle,tint,count,size,life,attach,flip,seed:++seq*71,start:clock});
    }
    function fire(m,a){
      if(!live())return;
      tracks.clear();
      const p=m.pieces[a.i],dir=a.angle||0,size=.68+a.power*.42,side=p.side?'red':'blue';
      if(a.key==='rest')return;
      if(p.retired){emit('split',p,260,.49,dir,material(p)||'tofu',30);return;}
      switch(a.key){
        case 'carve':emit('stomp',a,280,.48,null,'sand',18);break;
        case 'oil':emit('splash',a,175,.36,dir,'glue',8);break;
        case 'ruler': case 'tape':
          emit('pulse',a,265,.38,dir,a.key==='ruler'?'gold':'glue',9);break;
        case 'stick':emit('press',p,256,.41,p.a,'sticky',13);break;
        case 'spot':{
          const {x,y}=a.spot,co=cos(p.a),si=sin(p.a);
          const at={x:p.x+x*co-y*si,y:p.y+x*si+y*co};
          emit('drive',at,178*size,.26,dir,'gold',11);
          emit('quick',at,230*size,.29,dir,'gold');break;
        }
        case 'spin':emit('orbit',p,265*size,.48,dir,'slime',0,p,a.release);break;
        case 'jump':emit('stomp',p,258,.43,null,'sand',9);break;
        case 'dash':case 'bolt':emit('jet',p,305*size,.37,dir,'hot',18);break;
        case 'pen':emit('azure',p,241*size,.33,dir-.73,'blue',14);break;
        default:emit('flash',a.hit||p,227*size,.25,dir,side,8);
      }
      const target=m.bolt||p;
      if(target.vx||target.vy)tracks.set(target,track(target,a.key));
    }
    function track(p,key=''){
      return {p,key,pts:[],last:-1,kind:'',jump:p.jump,next:0};
    }
    function hit(h,s,p,q){
      if(!live())return false;
      const chunk=p.chunk||q.chunk;
      if(chunk&&!h.broken&&s<184)return false;
      if(!h.broken&&[p,q].some(u=>!u.fixed&&clock-(recent.get(u)??-1)<(chunk?.105:.056)))return false;
      if(chunk&&!h.broken){
        const crumb=p.chunk?p:q;
        emit('',h,85,.26,null,material(crumb)||'tofu',6);
        recent.set(crumb,clock);return false;
      }
      recent.set(p,clock);recent.set(q,clock);
      const k=sat(s/1230),a=Math.atan2(h.ny,h.nx)+(h.reverse?PI:0);
      const [id,col]=reaction(h,s,p,q),sz=(116+156*k)*(h.broken?1.08:1);
      emit(id,h,sz,.23+.16*k,a,col,Math.round(6+k*14));
      if(h.broken){
        emit('',h,sz*1.18,.58,a,col,22);
        const other=material(h.brokeP?q:p);
        if(other&&other!==col&&other!=='metal')emit('',h,sz*.85,.39,a+PI,other,12);
      }
      else if(col==='metal')emit('quick',h,sz*1.35,.27,a+.26,'gold');
      else if((p.hot||q.hot)&&s>480)emit('corona',h,sz*1.05,.42,null,'hot',8);
      return true;
    }
    function fall(p,m){
      const hole=m.stage.holes.some(h=>hypot(p.x-h.x,p.y-h.y)<h.r);
      if(hole)emit('orbit',p,208,.44,0,'magnet',9);
      else{
        emit('corona',p,248,.44,null,'hot',16);
        emit('geyser',p,200,.46,null,'gold',7);
      }
    }
    function ground(p,k){
      const dir=Math.atan2(p.vy,p.vx);
      switch(k){
        case 'fire':emit('corona',p,182,.34,null,'hot',13);break;
        case 'oil':emit('splash',p,150,.34,dir,'glue',8);break;
        case 'rim':emit('',p,147,.29,null,'sand',9);break;
        case 'steam':case 'heat':emit('',p,138,.31,null,'cream',6);break;
        case 'water':emit('splash',p,246,.48,dir,k,24);break;
        case 'magnet':emit('loop',p,222,.42,null,k,8,p);break;
        case 'mash':emit('',p,145,.29,null,'tofu',12);break;
        case 'sand':emit('stomp',p,212,.44,null,k,15);break;
        case 'glue':case 'sticky':emit('press',p,182,.34,dir,k,14);break;
        case 'slime':case 'wax':emit('splash',p,182,.34,dir,k,14);break;
      }
    }
    // Run at fixed simulation boundaries so thin zones and landings aren't missed.
    function step(m){
      if(!live())return;
      for(const p of m.pieces)sample(p,m.ticks);
      for(const p of m.blocks)if(!p.fixed&&(p.vx||p.vy||p.burn||tracks.has(p)))sample(p,m.ticks);
      if(m.bolt)sample(m.bolt,m.ticks);
    }
    function sample(p,tick){
      if(p.out)return;
      let t=tracks.get(p);
      const speed=hypot(p.vx,p.vy);
      if(!t&&speed<1&&p.glue!==Infinity)return;
      if(!t)tracks.set(p,t=track(p));
      if(t.jump&&!p.jump)emit('stomp',p,216,.32,null,'sand',10);
      t.jump=p.jump;
      const k=p.glue===Infinity?'glue':p.jump?'':p.surfaceType||'';
      if(k!==t.kind){
        t.kind=k;
        if(k)ground(p,k);
      }
      if(speed<90)return;
      const tint=p.burn||p.hot||p.projectile||t.key==='dash'?'hot':p.wet?'water':k==='magnet'?'magnet':p.trail|| (p.side?'red':'blue');
      if((p.wet||p.hot||p.trail||k==='sand')&&clock>=t.next){
        t.next=clock+.048;
        emit('',p,100,.26,null,k==='sand'?k:tint,4);
      }
      if(tick%2&&t.pts.length)return;
      const prev=t.pts[t.pts.length-1];
      if(prev&&hypot(prev.x-p.x,prev.y-p.y)<3)return;
      t.pts.push({x:p.x,y:p.y,up:p.jump?sin(PI*p.jump/.31)*65:0,start:clock,speed,tint});
      if(t.pts.length>22)t.pts.shift();
    }
    function advance(dt){
      if(!live()){events.length=0;tracks.clear();won=-10;return;}
      clock+=dt;
      for(let i=events.length-1;i>=0;i--)if(clock-events[i].start>=events[i].life)events.splice(i,1);
      for(const [p,t] of tracks){
        while(t.pts.length&&clock-t.pts[0].start>.21)t.pts.shift();
        if(!t.pts.length&&p.out)tracks.delete(p);
      }
    }
    function pointWon(winner){
      if(!live()||winner==='draw')return;
      won=clock;side=winner;
    }
    function back(c,v,m,point){
      Terrain.ambient(c,m,v,point,clock,!live());
      if(!live())return;
      c.save();c.lineCap='round';c.lineJoin='round';
      for(const t of tracks.values()){
        if(!m.moving||t.p.out||(!t.p.vx&&!t.p.vy&&!t.p.spin))continue;
        if(t.kind==='magnet')arc(c,v,point,t.p,m,clock);
        if(abs(t.p.spin)>3.5)spin(c,v,point,t.p,clock,t.key==='spin');
      }
      for(const t of tracks.values())if(t.pts.length>1)ribbon(c,v,point,t,clock);
      c.restore();
    }
    function front(c,v,point,sheet){
      if(!live())return;
      if(clock-won<1.28)confetti(c,v,(clock-won)/1.28,side);
      for(const e of events){
        if(e.attach&&!e.attach.out){e.x=e.attach.x;e.y=e.attach.y;}
        const pos=point(e.x,e.y),u=(clock-e.start)/e.life;
        // Readable in overview, bounded when zoomed in.
        const d=e.size*max(.31,min(1.22,Math.sqrt(v.s)*.97))/v.s;
        const angle=e.angle==null?0:e.angle-(v.tall?PI/2:0);
        c.save();c.translate(pos.x,pos.y);c.scale(d/128,d/128);
        if(e.count)scatter(c,e,u,angle);
        if(e.id==='splash')splash(c,u,e.tint,angle);
        else if(e.id&&sheet.complete&&sheet.naturalWidth){
          c.rotate(angle);c.scale(1,e.flip);
          const row=rows.indexOf(e.id),i=min(15,Math.floor(16*u));
          const offset=e.id==='hook'?-31:e.id==='drive'?-18:0;
          c.globalAlpha=sat((1-u)*5);
          c.drawImage(sheet,i*128,row*128,128,128,offset-64,-64,128,128);
        }
        c.restore();
      }
    }
    return {reset,fire,hit,fall,step,advance,back,front,pointWon};
  }
  function confetti(c,v,t,side){
    const {box,s}=v,w=box.w/s,h=box.h/s;
    const palette=[side?'#fa3749':'#1382ff',side?'#ff9370':'#4ce4ff','#fff','#ffce15'];
    c.save();c.translate((box.x-v.x)/s,(box.y-v.y)/s);c.globalAlpha=sat(5*(1-t));
    for(let i=0;i<80;i++){
      const f=t-hash(43+i)*.13;
      if(f<=0)continue;
      const r=(i%2?1:-1),x=w*(.5+r*(.22+hash(i+7)*.1+f*(hash(i+101)-.5)*.46));
      const y=h*(.51-(.9+hash(i+37)*1.5)*f+3.1*f*f);
      const d=(3+4*hash(i+3))/s;
      if(y>h||y<0)continue;
      c.save();c.translate(x,y);c.rotate(i+f*11);c.scale(1,cos(f*18+i));
      c.fillStyle=palette[i%4];c.fillRect(-d,-d*.53,2*d,d);c.restore();
    }
    c.restore();
  }
  function stroke(c,col,w){
    c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  function oval(c,x,y,w,h,col,outline){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=col;c.fill();
    if(outline)stroke(c,outline,1.1);
  }
  function poly(c,pts,col,outline){
    c.beginPath();
    for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.closePath();c.fillStyle=col;c.fill();
    if(outline)stroke(c,outline,.84);
  }
  function arc(c,v,point,p,m,time){
    const z=m.stage.zones.find(z=>z.type==='magnet'&&hypot(z.x-p.x,z.y-p.y)<z.rx+25);
    if(!z||!p.magnet)return;
    const a=point(z.x,z.y),b=point(p.x,p.y),d=hypot(a.x-b.x,a.y-b.y);
    c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
    for(let j=0;j<2;j++){
      c.beginPath();c.moveTo(0,0);
      for(let i=1;i<=11;i++){
        const t=i/11,shake=hash(i*236+Math.floor(time*18)+j*15)-.5;
        c.lineTo(t*d,(shake*.26+(j?-.085:.085))*min(250,d)*sin(PI*t));
      }
      stroke(c,'#5535f686',max(7,5/v.s));stroke(c,'#43dbff',max(4,2.2/v.s));stroke(c,'white',max(2,1/v.s));
    }
    c.restore();
  }
  function spin(c,v,point,p,time,strong){
    const pos=point(p.x,p.y),r=max(p.hx,p.hy)+12;
    c.save();c.translate(pos.x,pos.y);c.scale(1,Math.sign(p.spin));
    c.rotate(Math.sign(p.spin)*(p.a-(v.tall?PI/2:0)));
    const k=max(.55,min(1.1,abs(p.spin)/10)),col=strong?'#08b5a8':p.side?'#ef3324':'#1b80e4';
    c.globalAlpha=k;
    for(let j=0;j<2;j++){
      c.rotate(PI);c.beginPath();c.arc(0,0,r,-2.45,0);c.arc(0,0,r*.82,0,-1.98,true);
      c.closePath();c.fillStyle=col;c.fill();stroke(c,'#fcffef',max(2,1/v.s));
      c.beginPath();c.arc(0,0,r*1.13,-1.14+sin(time*9)*.16,-.07);stroke(c,'#fff',max(3,1.5/v.s));
    }
    c.restore();
  }
  function ribbon(c,v,point,t,clock){
    const pts=t.pts,last=pts[pts.length-1],k=sat((last.speed-120)/1040);
    if(!k)return;
    const path=pts.map((p,i)=>{
      const pt=point(p.x,p.y);pt.y-=p.up;
      const other=pts[i?i-1:1],q=point(other.x,other.y);
      const dx=pt.x-q.x,dy=pt.y-q.y+other.up,len=(hypot(dx,dy)||1)*(i?1:-1);
      const r=max(7/v.s,min(t.p.hy,49))*(.6+.4*k);
      return {...pt,nx:dy*r/len,ny:-dx*r/len,w:(i+1)/pts.length};
    });
    const [edge,col,light]=paint[last.tint];
    c.save();
    const alpha=k*sat(1-(clock-last.start)*5);
    function strip(w,off,from,color,opacity){
      c.beginPath();
      for(const side of [-1,1])for(let j=from;j<path.length;j++){
        const pt=path[side===1?path.length-1+from-j:j];
        const r=off+side*pt.w*w;
        c.lineTo(pt.x+pt.nx*r,pt.y+pt.ny*r);
      }
      c.closePath();c.fillStyle=color;c.globalAlpha=alpha*opacity;c.fill();
    }
    const n=pts.length;
    strip(.96,0,0,edge,.43);strip(.69,0,0,col,.87);strip(.31,0,Math.floor(n*.12),light,.94);
    strip(.079,-1.12,Math.floor(n*.27),light,.94);strip(.085,1.03,Math.floor(n*.43),light,.97);
    c.restore();
  }
  function splash(c,u,tint,angle){
    const [edge,col,light]=paint[tint],r=ease(u)*59;
    c.save();c.rotate(angle);c.globalAlpha=sat((1-u)*2);
    c.beginPath();c.ellipse(0,0,r*.74,r,0,0,tau);stroke(c,edge,3.7);stroke(c,light,2.6);
    for(const d of [-1,1]){
      c.save();c.scale(1,d);c.scale(1,1-u*.34);
      const x=ease(u*1.5)*57;
      c.beginPath();c.moveTo(-12,0);
      c.quadraticCurveTo(3,x*.53,-x,x*.89);
      c.quadraticCurveTo(-x*.55,x*.95,-x*.39,x*.76);
      c.lineTo(-x*.57,x*1.1);
      c.quadraticCurveTo(x*.29,x*.82,12,0);
      c.fillStyle=col;c.fill();stroke(c,edge,1.75);
      c.beginPath();c.moveTo(-x*.41,x*.92);c.quadraticCurveTo(1,x*.6,6,4);stroke(c,light,4);
      c.restore();
    }
    c.restore();
  }
  function scatter(c,e,u,angle){
    const [edge,col,light]=paint[e.tint],k=ease(u*.97),chips=['glass','tofu','sand','veg'].includes(e.tint);
    const wet=liquid.has(e.tint);
    c.save();c.lineJoin='round';
    for(let i=0;i<e.count;i++){
      const n=e.seed+i*7,f=hash(n),a=angle+tau*(i+hash(n+1))/e.count;
      const t=u*(1+hash(n+2)*.47);
      if(t>=1)continue;
      const r=(12+67*f)*k,fall=chips||wet?42*t*(t-.54):e.tint==='hot'?-23*t:14*t*t;
      c.save();c.translate(cos(a)*r,sin(a)*r+fall);
      c.rotate(a+(chips?t*(f-.5)*14:0));
      c.globalAlpha=sat((1-t)*3);
      const b=(.45+hash(n+4)*.7)*(1-.45*t);
      c.scale(b,b);
      if(chips){
        poly(c,[-4,-2,2,-5,6,-2,4,4,-1,5,-5,3],col,edge);
        poly(c,[-4,-2,2,-5,6,-2,1,1,-4,1],light);
        poly(c,[1,1,6,-2,4,4,-1,5],edge+'9a');
      }else if(wet){
        oval(c,0,0,6.5-3*t,3.4,i%4===0?light:col,edge);oval(c,1,-1.1,2,1,'#fff');
      }else{
        const len=(6+hash(n+3)*18)*(1-t);
        poly(c,[-len,0,3,-2,8,0,3,2],col,edge);
        poly(c,[-len*.67,0,3,-1,7,0,3,1],light);
        if(i%4===1)poly(c,[3,-6,4,0,3,6,2,0],light);
      }
      c.restore();
    }
    c.restore();
  }
  return {rows,create,reaction};
})();
if(typeof module!=='undefined')module.exports=BattleFX;
