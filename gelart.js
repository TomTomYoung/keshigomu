// All outlines live in the same rotating coordinate system as the contacts.
// The vertical offset of the custard and yolk is only a depth cue.
const GelArt=(()=>{
  'use strict';
  const N=Soft.N, tau=Math.PI*2;
  function path(c,r){
    let a=r[r.length-1];
    c.beginPath();c.moveTo((a.x+r[0].x)/2,(a.y+r[0].y)/2);
    for(let j=0;j<r.length;j++){
      a=r[j];const b=r[(j+1)%r.length];
      c.quadraticCurveTo(a.x,a.y,(a.x+b.x)/2,(a.y+b.y)/2);
    }
    c.closePath();
  }
  function paint(c,color,ink,width=2){
    if(color){c.fillStyle=color;c.fill();}
    if(ink){c.strokeStyle=ink;c.lineWidth=width;c.stroke();}
  }
  function oval(c,x,y,w,h,color,angle=0,ink){
    c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);paint(c,color,ink,1.6);
  }
  function blend(g,...cols){
    cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g;
  }
  function rim(g,offset=0,count=N){
    return g.nodes.slice(offset,offset+count).map(n=>{
      const r=7.7/Math.hypot(n.u,n.v),x=n.u*r,y=n.v*r;
      return {x:n.x+x,y:n.y+y,u:n.u+x,v:n.v+y};
    });
  }
  function origin(r){
    let x=0,y=0;
    for(const n of r){x+=n.x;y+=n.y;}
    return {x:x/r.length,y:y/r.length};
  }
  function glossy(c,r){
    const m=origin(r);
    c.lineCap='round';
    for(const [i,j,w] of [[18,21,6],[22,22.6,4],[2,4,2.7]]){
      c.beginPath();
      for(let k=i;k<=j+.01;k+=.2){
        const a=r[Math.floor(k)],b=r[Math.ceil(k)],f=k%1;
        c.lineTo(m.x*.19+.81*(a.x*(1-f)+b.x*f),m.y*.19+.81*(a.y*(1-f)+b.y*f));
      }
      c.strokeStyle='#ffffffd8';c.lineWidth=w;c.stroke();
    }
  }
  function slime(c,r,g){
    const m=origin(r),x=m.x,y=m.y;
    const grad=blend(c.createRadialGradient(x-16,y-23,1,x-4,y-4,72),
      '#ebfff6','#84ffe0ed','#26e9c7e8','#00b3a5ed','#007680');
    path(c,r);paint(c,grad,'#056d70',2.6);
    c.save();c.clip();
    const t=r.map((n,i)=>({x:x*.16+n.x*.84,y:y*.16+n.y*.84+Math.sin(i*.76)*3}));
    path(c,t);paint(c,'#63ffdc30','#ddfff673',2);
    for(let j=0;j<10;j++){
      const n=r[(j*7+1)%N],s=.54+(j%4)*.108;
      const bx=x*(1-s)+n.x*s,by=y*(1-s)+n.y*s;
      oval(c,bx,by,2+j%3,2+j%3,'#cdffed66',0,'#efffff88');
      oval(c,bx-1,by-1,1,1,'white');
    }
    glossy(c,r);
    c.translate(x*.62,y*.62+3);c.scale(1+g.press*.45,1-g.press*.56);
    for(const s of [-1,1]){
      oval(c,s*21,9,6,3,'#ff878bb0');
      oval(c,s*15,0,3.4,5.5,'#12374a');
      oval(c,s*15-1,-2,1.35,1.6,'white');
      c.beginPath();c.moveTo(s*9,-7);c.lineTo(s*21,-11);paint(c,null,'#12374a',3);
    }
    c.beginPath();c.moveTo(-5,5);c.quadraticCurveTo(0,12,6,5);paint(c,null,'#12374a',2.5);
    c.restore();
  }
  function flan(c,r,g,a,id){
    const top=rim(g,N,16),lift=22*g.capZ;
    for(const n of top){n.x-=Math.sin(a)*lift;n.y-=Math.cos(a)*lift;}
    const m=origin(top);
    const [cream,edge,glaze,deep]=[
      ['#fff3a7','#ec9620','#c44409','#772205'],
      ['#ffd26c','#c16616','#9a300f','#4f1304'],
      ['#ffe466','#f38308','#ffbd19','#de5604'],
      ['#fffdfa','#edca94','#eb4445','#941630'],
      ['#fff0ed','#ef9d98','#ff8b9d','#c93160'],
      ['#f1b47f','#9d552f','#783519','#44190e']
    ][id-84];
    path(c,r);paint(c,edge,'#903c0b',2.6);
    const side=blend(c.createLinearGradient(-53,-12,57,6),edge,cream,'#fffde2',cream,edge);
    const layers=14;
    for(let j=1;j<=layers;j++){
      const f=j/layers;
      path(c,top.map((n,i)=>({x:r[2*i].x*(1-f)+n.x*f,y:r[2*i].y*(1-f)+n.y*f})));
      paint(c,side,side,3);
    }
    path(c,top);paint(c,blend(c.createLinearGradient(m.x-18,m.y-35,m.x+16,m.y+28),deep,glaze,deep),'#7a3417',2);
    c.save();c.clip();
    oval(c,m.x-12,m.y-17,17,5,'#ffebb8a3',-.26);
    oval(c,m.x+10,m.y-20,4,2.7,'#fffdefc9');
    oval(c,m.x+5,m.y+19,17,2,'#ffb85a7a',-.12);
    if(id===85)for(let i=0;i<17;i++)oval(c,m.x+Math.sin(i*67)*28,m.y+Math.cos(i*27)*22,2+i%4,1+i%2,'#56130265');
    c.restore();
    for(const i of [1,3,7,11,13]){
      const b=r[2*i],n=top[i],dx=b.x-n.x,dy=b.y-n.y;
      if(dx*Math.sin(a)+dy*Math.cos(a)<10)continue;
      c.beginPath();c.moveTo(n.x,n.y);
      c.quadraticCurveTo(n.x+dx*.12,n.y+dy*.44,n.x+dx*.5,n.y+dy*(i===3?.74:.45));
      c.lineCap='round';paint(c,null,deep,i===3?6:4);
    }
  }
  function egg(c,r,g,a,id){
    path(c,r);paint(c,id===110?'#fffdf4f5':'#fffde8a8','#fefdf7',2.2);
    glossy(c,r);
    const x=g.capX-5*Math.sin(a),y=g.capY-5*Math.cos(a);
    const grad=blend(c.createRadialGradient(x-7,y-9,1,x,y,26),'#fff684','#ffbf09','#ee6911');
    if(g.ruptured){
      path(c,r.map((n,i)=>({x:n.x*(.60+.16*Math.cos(i*1.97))+x*.48,y:n.y*(.60+.18*Math.sin(i*1.7))+y*.48})));
      paint(c,'#ffab07dc','#e58b17',1.7);
      for(let j=1;j<N;j+=4)oval(c,r[j].x*.82,r[j].y*.82,4,3,'#ffac0a');
    }else{
      oval(c,x,y,24,23*g.capZ**.55,grad,0,'#e3801f');
      oval(c,x-8,y-10,7,3,'#fffaca',-.5);
    }
  }
  function strands(c,g,id){
    c.lineJoin=c.lineCap='round';
    for(let j=0;j<8;j++){
      const row=g.nodes.slice(j*10,j*10+10);
      c.beginPath();c.moveTo(row[0].x,row[0].y);
      for(let i=1;i<9;i++){
        const n=row[i],b=row[i+1];
        c.quadraticCurveTo(n.x,n.y,(n.x+b.x)/2,(n.y+b.y)/2);
      }
      c.lineTo(row[9].x,row[9].y);
      paint(c,null,id===53?'#966c2cbd':'#967d5c',14);
      paint(c,null,id===53?'#ffe691eb':id===20?'#eebe64':'#f4f6e7',11);
      paint(c,null,'#ffffffa0',3);
    }
  }
  function konjac(c,r,id){
    const [pale,dark]=id===50?['#fa824c','#b62d15']:id===49?['#fffef4','#c2bba8']:['#dbd5c4','#625750'];
    path(c,r);paint(c,blend(c.createLinearGradient(-38,-48,13,56),pale,dark),'#55463c',2);
    const m=origin(r);
    c.save();c.clip();
    for(let j=0;j<89;j++){
      const n=r[(j*13)%N],k=Math.sqrt((j*17%89)/89);
      oval(c,m.x*(1-k)+n.x*k,m.y*(1-k)+n.y*k,1+j%3*.46,1,j%4?'#3e332abb':'#fffdeaab',j);
    }
    glossy(c,r);c.restore();
  }
  // Decompose the material texture into 32 wedges and map their vertices
  // onto the moving boundary. A narrow overlap hides antialias seams.
  function texture(c,r,g,id){
    if(!g.active&&!g.press&&!g.scar&&r.every(n=>n.x===n.u&&n.y===n.v)){
      Extras.food(c,id,0,0,2*g.rx+2,2*g.ry+2);return;
    }
    const m=origin(r);
    c.save();path(c,r);c.clip();c.translate(m.x,m.y);
    for(let j=0;j<N;j++){
      const p=r[j],q=r[(j+1)%N],d=p.u*q.v-p.v*q.u;
      const x=p.x-m.x,y=p.y-m.y,u=q.x-m.x,v=q.y-m.y;
      c.save();
      c.transform((x*q.v-u*p.v)/d,(y*q.v-v*p.v)/d,(u*p.u-x*q.u)/d,(v*p.u-y*q.u)/d,0,0);
      c.beginPath();c.moveTo(-p.u*.09,-p.v*.09);
      c.lineTo(1.85*p.u-.34*q.u,1.85*p.v-.34*q.v);c.lineTo(1.85*q.u-.34*p.u,1.85*q.v-.34*p.v);c.closePath();c.clip();
      Extras.food(c,id,0,0,2*g.rx+2,2*g.ry+2);c.restore();
    }
    c.restore();
  }
  function draw(c,p,a){
    if(p.morsel){
      const col=({pudding:'#ffdb6e',glass:'#c7f6ffbc',veg:'#ecb16a',konjac:'#827565',jelly:'#f39468ca',strand:'#ffeb9e'})[p.morsel]||'#fff3d1';
      oval(c,0,0,p.r,p.r*.8,col,0,'#86533299');oval(c,-2,-2,2,1,'#fff');return;
    }
    const g=p.gel;
    c.save();
    if(g.type==='strand'){
      c.shadowBlur=c.shadowOffsetX=c.shadowOffsetY=0;
      strands(c,g,p.id);c.restore();return;
    }
    const r=rim(g);
    path(c,r);paint(c,'#56291633');
    c.shadowBlur=c.shadowOffsetX=c.shadowOffsetY=0;c.shadowColor='transparent';
    if(g.type==='slime')slime(c,r,g);
    else if(g.type==='pudding')flan(c,r,g,a,p.id);
    else if(g.type==='egg')egg(c,r,g,a,p.id);
    else if(g.type==='konjac'&&[2,49,50].includes(p.id))konjac(c,r,p.id);
    else texture(c,r,g,p.id);
    if(g.scar){
      const i=(N+Math.round(N*Math.atan2(g.scar.y,g.scar.x)/tau))%N;
      const n=r[i],b=r[(i+1)%N];
      c.beginPath();c.moveTo(n.x*.9,n.y*.9);c.lineTo(b.x*.62,b.y*.62);c.lineTo(n.x*.55,n.y*.55);
      paint(c,null,'#74411e8a',3);
    }
    c.restore();
  }
  return {draw};
})();
