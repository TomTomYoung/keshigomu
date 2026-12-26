// Original canvas artwork for stationery and terrain. The same local
// outlines are used by the player picker, shot selector and desk.
const Supplies=(()=>{
  const tau=Math.PI*2,ink='#24364a',cream='#fff9df';
  function fill(c,f,b,w=2){
    if(f){c.fillStyle=f;c.fill();}
    if(b){c.lineWidth=w;c.strokeStyle=b;c.stroke();}
  }
  function box(c,x,y,w,h,r,f,b,t){
    c.beginPath();c.roundRect(x,y,w,h,r);fill(c,f,b,t);
  }
  function dot(c,x,y,r,f,b,t){
    c.beginPath();c.arc(x,y,r,0,tau);fill(c,f,b,t);
  }
  function line(c,x,y,u,v,col,w=2){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);fill(c,null,col,w);
  }
  function grad(c,x,y,a,b,...palette){
    const g=c.createLinearGradient(x,y,a,b);
    palette.forEach((v,i)=>g.addColorStop(i/(palette.length-1),v));return g;
  }
  function title(c,s,x,y,size,col,max=150){
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;
    c.font='900 '+size+'px "Arial","Noto Sans CJK JP",sans-serif';c.fillText(s,x,y,max);
  }
  function bolt(c,x,y,r){
    dot(c,x,y,r,'#c6d0d9','#405464',1.6);line(c,x-r*.65,y+r*.3,x+r*.65,y-r*.3,'#394354',1.9);
  }
  function path(c,p){
    c.beginPath();
    if(p.gel){
      const n=p.gel.nodes;
      for(let i=0;i<32;i++){
        const a=n[i],b=n[(i+1)%32],k=p.gel.rx/(p.gel.rx-7.7);
        if(!i)c.moveTo((n[31].x+a.x)*k/2,(n[31].y+a.y)*k/2);
        c.quadraticCurveTo(a.x*k,a.y*k,(a.x+b.x)*k/2,(a.y+b.y)*k/2);
      }
    }else if(p.r)c.arc(0,0,p.r,0,tau);
    else if(p.hulls){
      const v=p.shape==='L'?[...p.hulls[0].slice(0,2),...p.hulls[1].slice(0,3),p.hulls[0][3]]:p.hulls[0];
      v.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    }else c.roundRect(-p.hx,-p.hy,2*p.hx,2*p.hy,6);
    c.closePath();
  }
  function draw(c,p){
    c.save();c.lineJoin=c.lineCap='round';
    const x=p.hx,y=p.hy,col=p.color,metal=p.model==='metal',rubber=p.model==='rubber';
    const tint=grad(c,-x,-y,x,y,col,'#f1f9ff',col,'#e3ebec',col);
    c.translate(0,5);path(c,p);fill(c,'#705334',ink,2);
    c.translate(0,-5);c.shadowColor='transparent';
    path(c,p);
    const base=metal?tint:rubber?grad(c,-x,-y,x,y,'#ffffee',col,col,'#293752'):
      p.model==='cap'||p.model==='pad'?col:p.clear?'#abfdf2bf':grad(c,0,-y,0,y,'white',cream,'#e2dfc7');
    fill(c,base,ink,2.75);c.clip();
    c.translate(-p.cx,-p.cy);
    if(p.model==='eraser'){
      const big=['box','cut','wedge'].includes(p.shape),sand=p.id===157;
      c.fillStyle=sand?'#bf7054':col;
      if(big){
        c.fillRect(-x*.65,-y,x*1.27,y*2);
        c.fillStyle='#0c25405c';c.fillRect(-x*.65,-y*.12,x*1.27,y*1.12);
        c.fillStyle='#fffff1';c.fillRect(-x*.65,y*.21,x*1.27,y*.49);
        for(let i=0;i<5;i++)line(c,-x*.56+i*5,y*.59,-x*.56+i*5+4,y*.32,col,2);
        title(c,p.clear?'CLEAR':sand?'SAND':p.id===148?'SLIM':p.id===149?'BIG':p.id===159?'CORE':'ERASE',-3,-y*.36,Math.min(22,y*.76),'white',x*.91);
        title(c,'E'+(p.id-147),x*.33,y*.47,y*.37,ink,x*.35);
        if(sand)for(let i=0;i<48;i++)dot(c,Math.sin(i*36)*x*.92,Math.cos(i*5)*y,1.1,'#81371880');
      }else{
        c.rotate(-.33);c.fillRect(-x*2,-y*.43,x*4,y*.86);
        c.fillStyle='#ffffff9e';c.fillRect(-x*2,y*.2,x*4,3);
        title(c,p.shape==='L'?'L':'ERASE',p.shape==='L'?-36:0,-3,17,'#ffffff',x*.9);
      }
    }else if(metal){
      if(p.r||p.shape==='hex'){
        dot(c,0,0,y*.76,'#39526347','#fefbea',2);
        dot(c,0,0,y*.65,tint,'#4b4b4f');
        if(p.shape==='hex'){
          dot(c,0,0,y*.41,'#293741','#ecf7fa',3);
          for(let i=-2;i<3;i++)line(c,-12,i*5,12,i*5-3,'#8197a3',1.8);
        }else title(c,p.magnet?'Fe':'CuZn',0,2,25,'#26354b',x);
      }else{
        box(c,-x+5,-y+5,2*x-10,2*y-10,4,'#05153021','#ffffffb0');
        for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2)bolt(c,i*(x-13),j*(y-13),4);
        title(c,p.magnet?'Fe':p.id===169?'Al':'Cu',0,1,25,ink);
      }
    }else if(p.model==='cap'){
      for(let i=0;i<36;i++){
        c.rotate(tau/36);line(c,x-8,0,x+1,0,'#253f5977',3);
      }
      dot(c,0,0,x-7,p.open?'#9a372b':col,cream,2);
      if(p.open){
        dot(c,0,0,x-13,'#fb8671','#b34635',4);
        dot(c,0,0,x-19,'#ef6654','#fff3d8b0',2);
      }else{
        c.rotate(-.4);title(c,p.magnet?'★':'SODA',0,0,p.magnet?36:19,p.magnet?ink:'white',65);
        for(const s of [-1,1])line(c,-18,s*16,18,s*16,cream,2.4);
      }
    }else if(rubber){
      c.beginPath();c.ellipse(-12,-y*.54,14,6,-.56,0,tau);fill(c,'#ffffffbd');
      if(p.id===162){
        for(let j=0;j<3;j++){
          c.beginPath();c.arc(18,-32,21+j*10,.23,2.58);fill(c,null,['#ffd750','#eefff3','#82e3df'][j],6);
        }
      }else for(let i=0;i<26;i++)dot(c,Math.cos(i*4)*x*.72,Math.sin(i*1.3)*y*.78,2+i%3,'#151c3335');
    }else if(p.model==='pad'){
      for(let j=-8;j<=8;j++)line(c,-x,j*11-x*.4,x,j*11+x*.4,'#14253935',3);
      title(c,p.r?'PTFE':'GRIP',0,0,21,p.r?ink:cream);
    }else{
      box(c,-x+10,-y+1,x*1.56,2*y-2,3,col);
      if(p.model==='glue'){
        box(c,-x,-y,18,2*y,2,'#443374');
        for(let j=-1;j<=1;j++)line(c,-x+8+j*4,-y+2,-x+8+j*4,y-2,'#9d91c2',1.6);
        box(c,x-31,-y,22,2*y,2,'#ffdb56');
      }
      title(c,p.model==='glue'?'GLUE':'WAX',-6,1,22,'white');
    }
    if(p.magnet&&p.cx){
      const side=Math.sign(p.cx);
      box(c,side*x*.72-12,-y+3,24,y*2-6,4,'#374e67',ink);
      for(const z of [-1,1])bolt(c,side*x*.72,z*y*.55,5.5);
    }
    line(c,-x,-y+4,x,-y+4,'#ffffff9c',4);
    c.restore();
  }
  function fixture(c,b){
    const x=b.hx,y=b.hy;
    c.save();c.lineJoin=c.lineCap='round';
    box(c,-x+5,-y+9,x*2,y*2,13,'#562a1b59');
    if(b.kind==='case'){
      box(c,-x,-y+6,x*2,y*2,16,'#193449',ink,3);
      box(c,-x,-y,x*2,y*2,16,grad(c,0,-y,0,y,'#3783ab','#215685','#1a3c61'),ink,3);
      c.setLineDash([4,5]);box(c,-x+7,-y+7,x*2-14,y*2-14,11,null,'#aad9e6',1.5);c.setLineDash([]);
      line(c,-x+4,-14,x-4,-14,'#142c43',10);
      for(let i=-x+8;i<x;i+=5)line(c,i,-16,i,-12,'#aec2c9',2);
      box(c,57,-20,41,12,5,'#ffd84b',ink);
      box(c,-104,0,104,27,5,'#f8f1d6');
      title(c,'PENCILS',-52,14,16,ink);
      for(let i=0;i<3;i++)title(c,'★',29+i*25,15,18,'#ffdb5a');
    }else if(b.kind==='sharpener'){
      box(c,-x,-y+5,x*2,y*2,8,'#ac391a',ink,3);
      box(c,-x,-y,x*2,y*2,8,'#ff8038',ink,3);
      box(c,-42,-31,84,43,3,'#802816');
      box(c,-36,-27,72,33,3,grad(c,0,-27,0,6,'#ffffed','#899bb5','#edf2ff'),ink);
      bolt(c,0,-11,9);
      for(let i=-4;i<=4;i++)line(c,9*i,20,9*i,33,'#c9421f',3);
    }else if(b.kind==='clip'){
      box(c,-x,-y,2*x,2*y,8,'#24334b',ink,3);
      box(c,-x+1,-y+1,2*x-2,12,5,'#52657b');
      box(c,-21,-y+6,42,53,17,null,'#dfe9f0',5);
    }else{
      dot(c,0,0,x,'#e2af5e',ink,2.5);
      dot(c,0,0,x-6,'#ffe594','#c38c3d');
      dot(c,0,0,x-16,'#ae7947','#fffce7',5);
      for(let i=0;i<12;i++){line(c,x-15,0,x-3,0,'#fff6d3',3);c.rotate(tau/12);}
    }
    c.restore();
  }
  const hue={water:'#1bade1',fire:'#f74c17',glue:'#9256ce',sand:'#bf8235',magnet:'#a03bb5',slime:'#00cabb',sticky:'#208970',wax:'#fff6cc'};
  function terrain(c,z,mini){
    const t=z.type,col=hue[t];
    c.save();c.translate(z.x,z.y);c.scale(z.rx/100,z.ry/100);c.lineCap=c.lineJoin='round';
    if(t==='magnet'){
      for(const k of [100,72,46]){
        c.setLineDash([4,5]);dot(c,0,0,k,col+'13',col+'92',1);c.setLineDash([]);
      }
      c.scale(.65,.65);c.rotate(-.5);
      c.beginPath();c.moveTo(-21,-24);c.lineTo(-21,5);c.arc(0,5,21,Math.PI,0,true);c.lineTo(21,-24);
      fill(c,null,ink,23);fill(c,null,'#ed3a35',17);
      for(const i of [-1,1])box(c,i*21-9,-32,18,17,1,'#dceaf6',ink,2);
    }else{
      c.beginPath();
      for(let i=0;i<80;i++){
        const a=i*tau/80,u=100+3*Math.cos(a*4)+2*Math.sin(7*a);
        c.lineTo(u*Math.cos(a),u*Math.sin(a));
      }
      c.closePath();fill(c,grad(c,-40,-80,30,90,col+'75',col+'cf'),col,3.7);
      c.clip();
      if(t==='sand'){
        for(let i=0;i<(mini?40:180);i++)dot(c,Math.sin(91*i)*97,Math.cos(33*i)*99,1+i%3,i%2?'#fff1b7':'#794012a1');
        for(let i=-1;i<=1;i++){
          c.beginPath();c.moveTo(-52,i*33);c.quadraticCurveTo(0,i*33-29,52,i*33+1);fill(c,null,'#fbe2a3',4);
        }
      }else if(t==='fire'){
        for(const x of [-51,45,0]){
          c.save();c.translate(x,24);c.scale(x?.65:1,x?.65:1);
          c.fillStyle='#ffcb31';c.fill(new Path2D('M0 36 C-55 34 -44 -24 -24 -38 Q-28 -6 -14 -9 Q9 -26 -4 -88 C62 -29 53 31 0 36 Z'));
          c.fillStyle='#fffbd4';c.fill(new Path2D('M0 29 Q-30 27 5 -26 Q32 27 0 29Z'));c.restore();
        }
      }else if(t==='water'){
        for(let j=-1;j<=1;j++){
          c.beginPath();c.moveTo(-63,j*31);
          for(let i=0;i<3;i++)c.bezierCurveTo(-44+i*41,j*31-25,-44+i*41,j*31+25,-22+i*41,j*31);
          fill(c,null,'#d6fbff',5);
        }
        for(let i=0;i<5;i++)dot(c,Math.sin(2*i)*67,Math.cos(3.9*i)*68,4+i,'#dcfbff90','white');
      }else{
        for(let j=-1;j<=1;j++)line(c,j*37+10,-41,j*37-10,41,'#fffcdb',9);
        title(c,'のり',0,1,34,ink);
      }
    }
    c.restore();
  }
  function marks(c,m,point){
    c.save();
    for(const t of m.marks){
      const type=t.type==='slime'&&m.ply-t.born>=2?'sticky':t.type;
      const v=point(t.x,t.y),col=hue[type];
      dot(c,v.x,v.y,t.r,col+'61');
      if(type==='sticky'||type==='glue'){
        line(c,v.x-6,v.y-8,v.x+5,v.y+6,'#fff8dcaf',4);
        line(c,v.x+7,v.y-7,v.x-5,v.y+7,'#fff8dcaf',4);
      }else dot(c,v.x-6,v.y-4,4,'#ffffffbc');
    }
    c.restore();
  }
  return {draw,fixture,terrain,marks};
})();
