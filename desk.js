// Live ink, splinters and state overlays in the same desk coordinates as collisions.
const Desk=(()=>{
  const tau=Math.PI*2,{sin,cos}=Math;
  function ring(c,x,y,r,f,b,w=2){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=f;c.fill();
    if(b){c.strokeStyle=b;c.lineWidth=w;c.stroke();}
  }
  function hole(c,h){
    const r=h.r;c.save();c.translate(h.x,h.y);
    for(let j=0;j<3;j++){
      c.beginPath();
      for(let i=0;i<67;i++){
        const a=i*tau/67,k=r+(2-j)*10+(5-j)*sin(i*6.87)*cos(i*13.11);
        c.lineTo(cos(a)*k,sin(a)*k);
      }
      c.closePath();c.fillStyle=['#ffe4a3','#b16931','#60381d'][j];c.fill();
      c.strokeStyle=['#ba7838','#87471c','#421f11'][j];c.lineWidth=2;c.stroke();
    }
    for(let i=0;i<30;i++){
      c.rotate(tau/30);const d=8+sin(i*61)*7;
      c.fillStyle=i%3===1?'#964729':'#fff3ba';c.fillRect(r+7,-2,d,2.7);
      if(i%3===0){c.fillStyle='#bd7838';c.fillRect(r+17+d,3,9,4);c.fillStyle='#fff1b6';c.fillRect(r+17+d,1,10,3);}
    }
    const g=c.createLinearGradient(0,-r,0,r);
    g.addColorStop(0,'#341f21');g.addColorStop(.4,'#130e1b');g.addColorStop(1,'#2d2635');
    ring(c,0,3,r-6,g,'#391e12',3);c.restore();
  }
  function oil(c,z,t){
    c.save();c.translate(z.x,z.y);c.scale(z.rx/100,z.ry/100);
    if(z.fuel===0){
      ring(c,0,0,97,'#47221659');
      for(let i=0;i<14;i++)ring(c,sin(i*9)*70,cos(i*14)*58,3+i%10,'#291f2079');
    }else{
      const grad=c.createLinearGradient(-70,-80,70,90);
      ['#262440','#423b6a','#376677','#333e56','#532a68','#493948'].forEach((k,i)=>grad.addColorStop(i/5,k));
      ring(c,0,0,96,grad,'#372534',4);
      for(let i=0;i<4;i++){
        c.beginPath();c.ellipse(0,0,86-i*12,83-i*12,-.4,.5+i*1.45,1.9+i*1.45);
        c.strokeStyle=['#57f7da','#ffa5d7','#9ea0ff','#f9ce49'][i];c.lineWidth=4;c.stroke();
      }
      c.scale(.96,.96);
      c.fillStyle='#ffde76';c.fill(new Path2D('M0 -43 Q-27 -6 -27 10 A27 27 0 0 0 27 10 Q27 -6 0 -43'));
      ring(c,-10,10,7,'#fff');
      if(z.lit)Terrain.blaze(c,t);
    }
    c.restore();
  }
  function stroke(c,points,r,t){
    if(!points.length)return;
    if(points.length===1){oil(c,{...points[0],rx:r,ry:r},t);return;}
    const first=points[0],last=points.at(-1);
    c.save();c.translate(first.x,first.y);
    c.rotate(Math.atan2(last.y-first.y,last.x-first.x));
    const l=Math.hypot(last.x-first.x,last.y-first.y);
    c.lineCap='round';c.lineJoin='round';
    const tone=c.createLinearGradient(0,-r,0,r);
    ['#2a2949','#655696','#38708a','#342544','#693b75','#22213f'].forEach((s,i)=>tone.addColorStop(i/5,s));
    for(const [k,col] of [[1,'#39283d'],[.94,tone]]){
      c.beginPath();c.moveTo(0,0);c.lineTo(l,0);c.lineWidth=2*r*k;c.strokeStyle=col;c.stroke();
    }
    for(let i=0;i<6;i++){
      const x=l*(i%3)*.33,w=l*.28,y=(i<3?-1:1)*r*(.52+.13*sin(i));
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+w*.55,y+r*.24,x+w,y-r*.07);
      c.strokeStyle=['#a3fff8','#deb5ff','#ffcc8d'][i%3];c.lineWidth=3;c.stroke();
    }
    c.fillStyle='#ffdf72';c.fill(new Path2D('M0 -23 Q-15 -6 -15 6 A15 15 0 0 0 15 6 Q15 -6 0 -23'));
    c.restore();
    for(const p of points)if(p.lit){
      c.save();c.translate(p.x,p.y);c.scale(r/86,r/64);Terrain.blaze(c,t+p.x);c.restore();
    }
  }
  function ground(c,m,v,point,t){
    const lines=new Map();
    for(const z of m.pools){
      const q=point(z.x,z.y);
      if(z.placed&&z.fuel){
        if(!lines.has(z.line))lines.set(z.line,[]);
        lines.get(z.line).push({...q,lit:z.lit});
      }else oil(c,{...z,...q,rx:v.tall?z.ry:z.rx,ry:v.tall?z.rx:z.ry},t+z.x);
    }
    for(const line of lines.values())stroke(c,line,48,t);
    for(const z of m.curds){
      const q=point(z.x,z.y);
      c.save();c.translate(q.x,q.y);c.scale(z.r/96,z.r/96);
      c.beginPath();
      for(let i=0;i<80;i++){
        const a=i*tau/80,r=91+5*sin(7*a)+4*cos(13*a);
        c.lineTo(cos(a)*r,sin(a)*r);
      }
      c.closePath();c.fillStyle='#fff6dca8';c.fill();
      c.strokeStyle='#fff9ea';c.lineWidth=3;c.stroke();
      for(let i=0;i<31;i++){
        c.save();c.rotate(i*2.4);c.translate(Math.sqrt(i)*14,0);c.rotate(i*5.4);
        c.fillStyle='#a3754294';c.fillRect(-8,-5,16,15);
        c.fillStyle=i%3?'#fffef0':'#f6e5bd';c.fillRect(-8,-8,16,15);c.restore();
      }
      c.restore();
    }
    for(const h of m.stage.holes)if(h.placed)hole(c,{...h,...point(h.x,h.y)});
    for(const a of m.scars){
      const q=point(a.x,a.y);
      for(let i=0;i<18;i++)ring(c,q.x+sin(i*31)*a.r,q.y+cos(i*67)*a.r,3+i%10,'#382c2ab3');
    }
  }
  function overlay(c,p,pos,a,t,v){
    if(p.out)return;
    const {x,y}=pos,r=Math.min(p.hx,p.hy),w=p.hx,h=p.hy;
    c.save();c.translate(x,y);
    if(p.fieldLink){
      const b=p.fieldLink,dx=b.x-p.x,dy=b.y-p.y;
      c.save();if(v.tall)c.rotate(-Math.PI/2);
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(dx*.5-dy*.18,dy*.5+dx*.18,dx,dy);
      c.strokeStyle=b.repel?'#ff413f':'#2f7bfe';c.lineWidth=4;
      c.setLineDash([13,9]);c.lineDashOffset=(b.repel?-1:1)*t*95;c.stroke();c.restore();
    }
    c.save();c.rotate(a);
    if(p.model==='magnet'){
      for(const i of [-1,1]){
        const angle=i>0?0:Math.PI;
        for(let j=0;j<2;j++){
          c.beginPath();c.arc(i*w*.78,0,32+j*15+5*sin(3*t),angle-.82,angle+.82);
          c.strokeStyle=i<0?'#cf2a36c9':'#1453cfc9';c.lineWidth=3;c.stroke();
        }
      }
    }
    if(p.damage||p.toast){
      const d=p.damage||p.toast;
      for(let i=0;i<Math.ceil(d*23);i++){
        const xx=w*cos(i*24)*.67,yy=h*sin(i*19)*.55;
        ring(c,xx,yy,r*(.23+Math.abs(sin(i))*.25),'#401909a6','#c45a17a3',2);
        ring(c,xx+r*.1,yy,r*.21,'#241b17b0');
      }
    }
    if(p.damp||p.oily){
      const oil=p.oily>0,edge=oil?'#45336e':'#0685c6';
      for(let j=0;j<7;j++){
        const dx=sin(j*23+3)*w*.65,dy=cos(j*11-5)*h*.65,u=(.1+.07*(j%3))*r;
        ring(c,dx,dy,u,oil?'#614779e0':'#58ddffdb',edge,1.5);
        ring(c,dx-u*.32,dy-u*.31,u*.41,'#fcffff');
      }
      c.beginPath();c.arc(0,0,Math.hypot(w,h)+4,.26,2.78);
      c.strokeStyle=oil?'#554174c7':'#3cc7f7d1';c.lineWidth=5;c.stroke();
    }
    c.restore();
    if(p.burn){
      const sz=Math.max(36/v.s,Math.min(130,w*1.85));
      c.save();c.translate(0,-r*.49);c.scale(sz/106,sz/91);Terrain.blaze(c,t+x*.001);c.restore();
    }else if(p.hot||p.steam){
      if(p.hot)ring(c,0,0,r*.97,'#e7651444','#ff6512',3.6);
      for(let i=0;i<6;i++){
        const f=(t*1.4+i*.36)%1;c.globalAlpha=.7*(1-f);
        ring(c,cos(i*6.92+f)*w*.6,-h*.41-81*f,6+f*15,'#fcffff');
      }
    }
    c.restore();
  }
  return {hole,oil,stroke,ground,overlay};
})();
