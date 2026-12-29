const Extras=(()=>{
  const ink='#17314b',tau=Math.PI*2;
  function rect(c,x,y,w,h,r,col,stroke,line=2){
    c.beginPath();c.roundRect(x,y,w,h,r);
    if(col){c.fillStyle=col;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}
  }
  function disk(c,x,y,r,col,stroke,line=2){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}
  }
  function shape(c,d,col,border,w=2){
    const p=new Path2D(d);c.fillStyle=col;c.fill(p);
    if(border){c.strokeStyle=border;c.lineWidth=w;c.stroke(p);}
  }
  function fixture(c,b){
    c.save();c.translate(b.x,b.y);c.rotate(b.a);
    if(b.scale)c.scale(b.scale,b.scale);
    if(b.kind==='carve'){
      Desk.hole(c,{x:0,y:0,r:b.r});
    }else if(b.kind==='oil'){
      Desk.stroke(c,b.extent>3?[{x:0,y:0},{x:b.extent,y:0}]:[{x:0,y:0}],b.r,0);
    }else if(['case','clip','roll','sharpener'].includes(b.kind)){
      Supplies.fixture(c,b.scale?{...b,hx:b.hx/b.scale,hy:b.hy/b.scale}:b);
    }else if(b.kind==='pencil'){
      rect(c,-127,-12,248,34,7,'#6f351761');
      rect(c,-127,-16,222,32,5,'#ffad12','#854617',2);
      rect(c,-90,-14,183,6,1,'#ffe68f');
      rect(c,-90,7,183,7,1,'#df6616');
      rect(c,-127,-16,28,32,5,'#ff7e65','#803621');
      rect(c,-108,-17,22,34,2,'#bfd0ce','#6a6661');
      for(let x=-105;x<-86;x+=5)rect(c,x,-15,2,30,0,'#797969');
      shape(c,'M93 -16 128 0 93 16Z','#ffe4ae','#a45b20');
      shape(c,'M116 -6 128 0 116 6Z',ink);
    }else if(b.kind==='ruler'){
      rect(c,-126,-20,252,40,5,'#b8f5f5dd','#1d587b',3);
      for(let i=0;i<=30;i++)rect(c,-120+8*i,-19,2,i%5===0?20:10,0,'#235678');
      rect(c,-120,10,240,4,1,'#fff');
    }else if(b.kind==='tape'){
      rect(c,-50,-40,100,80,5,'#ffec85cc','#884920',3);
      for(let y=-32;y<38;y+=13)rect(c,-47,y,94,7,0,'#fff6bd');
      c.fillStyle='#9b4a20';c.font='900 22px Arial';c.textAlign='center';c.fillText('STOP',0,7);
    }else{
      const r=b.r,bumper=b.kind==='bumper';
      disk(c,3,8,r,'#72412688');disk(c,0,3,r,bumper?'#b83a3c':'#185b88',ink,3);
      disk(c,0,-2,r-1,bumper?'#ff594d':'#2eafcf',ink);
      disk(c,0,-2,r-8,bumper?'#f9bc3e':'#3185ae','#fff8ce',4);
      if(bumper)shape(c,'M0 -23 6 -10 22 -9 11 2 14 17 0 10 -14 17 -11 2 -22 -9 -6 -10 Z','#fff9d3','#cd622e');
      else disk(c,0,-2,r*.55,'#144967','#227699',3);
    }
    if(b.fixed&&b.kind!=='tape'&&b.kind!=='bumper'){
      c.rotate(.35);rect(c,-10,-b.hy-8,20,2*b.hy+16,1,'#fff2abaa','#b58747',1);
    }
    c.restore();
  }
  function stage(c,s,mini=false){
    const {w,h,id}=s;
    if(mini)rect(c,3,3,w-6,h-6,42*(s.factor||1),'#ffd290','#a86831',14*(s.factor||1));
    if(id===4){
      const ice=c.createLinearGradient(0,0,w,h);ice.addColorStop(0,'#ddfbfff2');ice.addColorStop(1,'#7ed0efe0');
      rect(c,5,5,w-10,h-10,32,ice,'#f6fff7',4);
      c.save();c.clip();
      for(let x=-400;x<w;x+=310)shape(c,'M'+x+' 0h92l440 '+h+'h-92z','#ffffff3b');
      c.restore();
    }
    if(s.factor&&!mini){
      c.save();c.strokeStyle=id===4?'#206c8930':'#7d461631';c.lineWidth=2.6;
      c.setLineDash([16,11]);c.beginPath();
      for(let i=1;i<s.factor;i++){
        const xx=i*w/s.factor,yy=i*h/s.factor;
        c.moveTo(xx,0);c.lineTo(xx,h);c.moveTo(0,yy);c.lineTo(w,yy);
      }
      c.stroke();c.restore();
    }
    if([2,7,8].includes(id)){
      const ridge=id===7;
      const tone=c.createLinearGradient(0,0,ridge?w:0,ridge?0:h);
      tone.addColorStop(0,ridge?'#9c441e54':'#ffffde66');tone.addColorStop(.5,'#fff7b233');tone.addColorStop(1,'#9c441e54');
      rect(c,7,7,w-14,h-14,30,tone);
      const reps=s.factor||1;
      const grid=reps>1?Array.from({length:2*reps},(_,i)=>(i+.5)/(2*reps)):[.24,.5,.76];
      for(const u of grid)for(const v of grid){
        if(ridge&&u===.5)continue;
        c.save();c.translate(w*u,h*v);
        if(ridge)c.rotate(u<.5?Math.PI/2:-Math.PI/2);
        if(mini)c.scale(1.7,1.7);
        for(let i=0;i<2;i++){shape(c,'M-28 -14 0 1 28 -14 28 0 0 15 -28 0 Z','#ad612f59','#fffcc17d');c.translate(0,24);}
        c.restore();
      }
    }
    for(const z of s.zones)Supplies.terrain(c,z,mini);
    for(const hole of s.holes){
      if(hole.placed)continue;
      if(hole.carved){Desk.hole(c,hole);continue;}
      const {x,y,r}=hole;
      disk(c,x,y,r+3,'#66331d','#fff5be',4);
      disk(c,x,y+2,r-4,'#292838','#a05e34',6);
      disk(c,x,y+5,r-10,'#192130');
    }
    if(id===1){
      c.save();c.setLineDash([18,14]);rect(c,w/2-1,8,2,h-16,0,null,'#9b50254a',2);c.restore();
      for(const dir of [-1,1]){
        c.save();c.translate(w*.5,h*.5);c.scale(dir,1);
        shape(c,'M35 -9 H175 V-35 L222 0 175 35V9H35Z','#a1542438');c.restore();
      }
    }
    if(mini)for(const b of s.blocks)fixture(c,b);
    if(mini){
      for(let i=0;i<2;i++)disk(c,w*(i?.81:.19),h*(i?.34:.66),57*(s.factor||1),i?'#e54337':'#127bea','#fffdf0',10*(s.factor||1));
    }
  }
  function terrain(el,view,s){
    const c=el.getContext('2d');c.save();
    c.translate(view.x,view.y);c.scale(view.s,view.s);
    if(view.tall){c.translate(0,s.w);c.rotate(-Math.PI/2);}
    stage(c,s);c.restore();
  }
  function preview(canvas,id,span=1){
    canvas.dataset.span=span;
    const s=Board.make(id,span),c=canvas.getContext('2d');
    canvas.width=360;canvas.height=220;
    const k=Math.min(360/s.w,220/s.h)*(id===1||id===8?.99:.84);
    c.translate((360-k*s.w)*.5,(220-k*s.h)*.5);
    c.scale(k,k);stage(c,s,true);
  }
  function food(c,id,x,y,w,h){
    const r=Roster.list[id]?.sushi;
    if(r){
      const k=r.roll?1.21:1.08,l=r.boat||r.roll?1.25:1.33;
      c.drawImage(Sushi.icon(r.i),x-k*w/2,y-l*h/2,k*w,l*h);return;
    }
    const atlas=document.getElementById('atlas');
    if(!atlas.naturalWidth)return;
    const cell=atlas.naturalWidth/14;
    c.drawImage(atlas,((id-1)%14)*cell,Math.floor((id-1)/14)*cell,cell,cell,x-w/2,y-h/2,w,h);
  }
  function pen(c,clicks){
    rect(c,-316,-7,28+clicks*5,14,4,'#ffe374',ink);
    rect(c,-302,-13,178,26,6,'#fffbef',ink,3);
    rect(c,-302,-12,40,24,2,'#176191');
    rect(c,-293,-16,75,5,2,'#435674');
    rect(c,-166,-13,49,26,4,'#174779',ink,2);
    for(let x=-160;x<-120;x+=5)rect(c,x,-10,2,20,0,'#a3cce0');
    shape(c,'M-117 -11 -88 0 -117 11Z','#c7d6d9',ink,2);
    for(let i=0;i<clicks;i++)disk(c,-238+i*23,0,7,'#fd9130','#bd641c');
  }
  return {food,terrain,fixture,preview,pen,disk,rect};
})();
