/* Hand-drawn stationery and the separately cached layers of the playfield. */
const Art=(()=>{
  'use strict';
  const {W,H,A,B}=Physics;
  const ink='#182e48', tau=2*Math.PI;
  let c;
  const randGen=initial=>{
    let n=initial;
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  };
  function canvas(w,h) {
    const el=document.createElement('canvas');
    el.width=w; el.height=h;
    return el;
  }
  function gradient(x,y,u,v,...colors) {
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));
    return g;
  }
  function stroke(color,width=1){
    c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.strokeStyle=color;c.stroke();
  }
  function box(x,y,w,h,r,color,edge,line=1) {
    c.beginPath();c.roundRect(x,y,w,h,r);
    if(color){c.fillStyle=color;c.fill();}
    if(edge)stroke(edge,line);
  }
  function circle(x,y,r,fill,edge,line=1){
    c.beginPath();c.arc(x,y,r,0,tau);
    if(fill){c.fillStyle=fill;c.fill();}
    if(edge)stroke(edge,line);
  }
  function path(d,color,edge,line=1){
    const shape=new Path2D(d);
    if(color){c.fillStyle=color;c.fill(shape);}
    if(edge){c.lineWidth=line;c.lineJoin='round';c.lineCap='round';c.strokeStyle=edge;c.stroke(shape);}
  }
  function place(x,y,a,scale,draw){
    c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale);draw();c.restore();
  }
  function shadow(blur=10,x=4,y=8,color='#07192670'){
    const k=Math.hypot(c.getTransform().a,c.getTransform().b);
    c.shadowColor=color;c.shadowBlur=k*blur;c.shadowOffsetX=k*x;c.shadowOffsetY=k*y;
  }
  function sparkle(x,y,size,fill,edge,width){
    place(x,y,0,size/10,()=>path('M0 -13 Q1 -2 10 0 Q1.5 2 0 13 Q-1.5 2 -10 0 Q-1 -2 0 -13Z',fill,edge,width));
  }
  function logo(el){
    c=el.getContext('2d');
    c.save();c.scale(2,2);
    const chars=Array.from('消しゴム落とし');
    const x=[50,105,158,208,262,315,362];
    const sizes=[61,49,57,56,67,51,56];
    const tilts=[-.09,.05,.04,.02,-.06,.09,.1];
    c.textAlign='center';c.textBaseline='middle';
    function letters(offset,edge,width,fill) {
      chars.forEach((ch,i)=>{
        place(x[i],63+offset+[0,3,1,1,0,4,4][i],tilts[i],1,()=>{
          c.transform(1,0,-.16,1,0,0);
          c.font='900 '+sizes[i]+'px "Yu Gothic","Noto Sans CJK JP",sans-serif';
          c.lineJoin='round';c.strokeStyle=edge;c.lineWidth=width;
          c.strokeText(ch,0,0);
          if(fill) {
            c.fillStyle=i<4?'#fffef6':gradient(0,-23,0,25,'#ffef67','#ffb421');
            c.fillText(ch,0,0);
          }
        });
      });
    }
    shadow(4,1,5,'#07232d88');letters(5,'#fffdf1',20);
    shadow(0,0,0,'transparent');
    letters(0,'#fffdf1',19);letters(5,ink,15);letters(0,ink,14);
    letters(3,'#1b99ef',3);letters(0,'#fffbee',1.8,true);
    sparkle(395,39,13,'#ffcc2b',ink,3);
    sparkle(18,24,9,'#ffdb35',ink,3);
    path('M344 24l9-16m7 23 21-13M12 66 3 63',null,'#ffdc52',5);
    c.restore();
  }

  // Fine speckles are tiled. Broad chalk smudges and wood fibres are drawn
  // only on layout changes, never in the animation loop.
  function texture(seed,amount) {
    const t=canvas(256,256), ctx=t.getContext('2d');
    const random=randGen(seed);
    const pix=ctx.createImageData(256,256);
    for(let i=0;i<pix.data.length;i+=4){
      const value=random()>.5?255:0;
      pix.data[i]=pix.data[i+1]=pix.data[i+2]=value;
      pix.data[i+3]=random()**2*amount;
    }
    ctx.putImageData(pix,0,0);
    return c.createPattern(t,'repeat');
  }
  function clipWire(x,y,angle,color) {
    place(x,y,angle,1,()=>{
      const wire='M10 23V-12 A10 10 0 0 0 -10 -12V18 A7 7 0 0 0 4 18V-10 A4 4 0 0 0 -4 -10V13';
      shadow(3,2,3);path(wire,null,'#203644',4.3);shadow(0,0,0,'transparent');
      path(wire,null,color,3.4);c.translate(-.7,-.6);path(wire,null,'#ffffff99',1.3);
    });
  }
  function pencil(x,y,r,body,light,dark) {
    place(x,y,r,1,()=>{
      shadow(9,5,9);
      path('M-13 -119H13V119L0 166 -13 119Z','#cc8f52','#442e27',1.8);
      box(-13,-150,26,39,6,'#d96863');
      shadow(0,0,0,'transparent');
      box(-12.8,-150,25.6,38,6,gradient(-13,0,13,0,'#dc6862','#ffaea1','#f28781','#b74a44'),'#7b4943',1.2);
      path('M-13 115V119L0 166 13 119V115Z',gradient(-13,0,13,0,'#dca363','#ffe5ab','#dfa568'));
      path('M-13 -104H13V120Q7 114 6 121Q1 114 -6 122Q-10 114 -13 120Z',body);
      path('M-13 -104H-6V122Q-10 114 -13 120Z',light);
      path('M6 -104H13V120Q7 114 6 121Z',dark);
      path('M-6 -107V117M6 -102V116',null,'#ffffff66',1);
      path('M-4 151L0 166 4 151Z','#273341');
      box(-14,-130,28,27,2,gradient(-14,0,14,0,'#9f9b8a','#fffff1','#b3b9ac','#edf0d7','#89877c'),'#625540',1);
      for(let j=0;j<5;j++) box(-14,-126+j*4,28,1,0,'#3d494d66');
      c.rotate(-Math.PI/2);c.fillStyle=dark;c.font='bold 10px Arial';c.textAlign='left';
      c.fillText('HB    ✦    0  2',15,3);
    });
  }
  function notebook(){
    shadow(14,7,11);box(-113,-158,235,321,9,'#508fea',ink,2.5);
    box(-113,-158,230,313,6,'#cccab6','#726750',1.3);
    shadow(0,0,0,'transparent');
    for(let i=5;i>=0;i--)box(-112,-158+i,228,303,5,'#fffcec','#b9baaf',1);
    for(let i=0;i<14;i++)box(-111,-121+i*19,226,1,0,'#91bddcaa');
    box(-70,-158,1,302,0,'#ec7769bb');
    for(let i=0;i<15;i++){
      const y=-139+i*19;
      circle(-98,y,4.7,'#2a485b');
      box(-126,y-3,30,6,3,gradient(0,y-3,0,y+3,'#324951','#f4f4e8','#5b7477'),ink,1.2);
    }
    place(-36,-81,.12,1,()=>{
      path('M-19 3Q1 18 22 -2L25 14 Q3 30 -19 20Z','#f9bb47','#437aa5',1.5);
      path('M-15 -17l13 -9 10 8 12 -10 9 16 -3 17 Q0 20 -15 7Z',null,'#437aa5',2.4);
      circle(-3,-6,2,'#437aa5');circle(14,-7,2,'#437aa5');
      path('M2 0q4 5 7-1M-12 0l-13-4m14 9-13 3 M21 -1l15 -4m-15 9 13 1',null,'#437aa5',1.8);
    });
    clipWire(65,-141,.16,'#e8564a');
  }
  function ruler(){
    shadow(8,4,9);
    box(-32,-205,64,410,5,'#9adadace','#234952',2);
    shadow(0,0,0,'transparent');
    box(-29,-202,58,404,4,gradient(-32,0,32,0,'#d3fff979','#43a8c68a','#e2faff6f'),'#ebfff4bf',2);
    box(-3,-202,15,404,2,'#efffff33','#164c582b');
    for(let i=0;i<=80;i++){
      const y=-190+i*4.75;
      box(-29,y,i%10===0?19:i%5===0?13:8,1.2,0,'#1d4854');
      if(i%10===0){
        c.fillStyle='#174354';c.font='bold 10px Arial';c.fillText(i/10,-8,y+3);
      }
    }
    circle(19,-189,6,'#244e50','#dcfdf6',1);
    path('M-30 70 30 18V-11L-30 43Z','#ffffff36');
  }
  function chalk(x,y,r,color){
    place(x,y,r,1,()=>{
      shadow(5,3,6);
      box(-10,-44,20,88,4,gradient(-10,0,10,0,color,'#ffffff',color,'#879296'));
      shadow(0,0,0,'transparent');
      box(-10,37,20,8,4,color,'#667778',1);
      box(-10,-44,20,8,4,color,'#ffffff77',1);
    });
  }

  function room(width,height,left,top,bw,bh) {
    const random=randGen(55);
    c.fillStyle=gradient(0,0,width,height,'#1b514e','#286964','#0e4447');
    c.fillRect(0,0,width,height);
    for(let i=0;i<36;i++){
      const x=random()*width,y=random()*height,r=(.06+random()*.28)*width;
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,i%2?'#fffedd0c':'#001c2a11');g.addColorStop(1,'transparent');
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
    for(let i=0;i<800;i++){
      const x=random()*width,y=random()*height;
      c.fillStyle='#e3f8e90b';c.fillRect(x,y,random()*160,random()*1.8);
    }
    c.fillStyle=texture(100,19);c.fillRect(0,0,width,height);
    const s=Math.min(width/1350,height/850);
    const side=left/s;
    if(left<26 || side<86) {
      if(top>width*.205 && bw>bh) {
        const z=Math.min(s,(top-width*.09)/225);
        place(width*.24,top-28*z,-.17,z,notebook);
        place(width*.68,top-66*z,1.45,z,()=>pencil(0,0,0,'#ffb82a','#ffe072','#de7919'));
        place(width*.3,top+bh+48*z,1.5,z,ruler);
        place(width*.79,top+bh+69*z,0,z,()=>{
          clipWire(-20,-4,.68,'#fb676b');clipWire(19,8,1.24,'#ffdc44');
        });
      }
      return;
    }
    const right=left+bw;
    // Objects continue under the desktop, leaving the play surface clear.
    const k=Math.min(1.12,side/207)*s;
    const white='#d2f1d797';
    place(left*.38,top+bh*.11,-.24,k,()=>{
      path('M-36 18 -24 -17 -9 14 15 -27 20 16 42 -9 M-33 26 Q-3 22 33 27',null,white,3);
      sparkle(49,-26,6,null,white,2);
    });
    place(left*.42,top+bh*.49,-.24,k,notebook);
    place(left*.59,top+bh*.70,.45,Math.min(k,bh/620),()=>pencil(0,0,.04,'#ffb82a','#ffe072','#de7919'));
    place(right+left*.58,top+bh*.36,.31,Math.min(bh/648,k),ruler);
    place(right+left*.62,top+bh*.71,-.16,k,()=>{
      path('M-55 -10q3-14 14-8t-13 26h20M-23 -8h16m-8-7V0M4 -10q3-14 14-8T5 8h20M33 -9h14m-14 9h14M-56 19 Q-7 14 43 18',null,white,2.6);
      sparkle(-24,-51,9,null,white,2);
      sparkle(-4,-41,5,null,white,2);
    });
    place(right+left*.59,top+bh*.92,.18,k,()=>{
      chalk(-17,-13,1.09,'#fffcdc');chalk(23,3,1.08,'#ff8395');
      for(let i=0;i<80;i++)circle(random()*122-59,random()*54-20,random()*1.9,'#fff8dc69');
    });
    place(left*.37,top+bh*.965,0,k,()=>{
      clipWire(12,0,1.14,'#ffc247');clipWire(-24,-9,.54,'#4dbbff');
    });
    place(right+left*.26,top+bh*.075,0,k,()=>{
      clipWire(0,0,.7,'#fb676b');clipWire(18,25,1.08,'#ffdc44');
    });
  }
  function grain(w,h){
    const random=randGen(587);
    // Beech veneer. Adjacent fibres follow the same slow curves.
    for(let i=-22;i<h+25;i+=.58){
      const z=random();
      const start=random()*w-w*.68;
      const len=w*(.15+random()*1.1);
      const thick=.5+random()**5*3;
      c.beginPath();
      for(let x=start;x<start+len;x+=11){
        const y=i+Math.sin(x*.005+i*.016)*3.1+Math.sin(x*.011-i*.024)*1.7+
          Math.cos(x*.009+i*.09)*1.2+.38*random();
        c.lineTo(x,y);
      }
      c.globalAlpha=.016+z**4*.088;
      stroke(random()>.53?'#fff3af':'#a15219',thick);
    }
    c.globalAlpha=1;
    for(let i=0;i<2200;i++){
      const x=random()*w,y=random()*h;
      const len=2+random()**4*55;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+len,y+Math.sin(x*.008)*.02*len);
      stroke(random()>.51?'#a44d101b':'#fffada40',.3+random()*.9);
    }
    for(let i=0;i<90;i++){
      const x=random()*w,y=random()*h;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+random()*38,y+random()*26-13);
      stroke(i%2?'#73401c23':'#fff9de8c',.5+random()*.6);
    }
    c.fillStyle=texture(201,15);c.fillRect(0,0,w,h);
  }
  function screw(x,y,r){
    place(x,y,r,1,()=>{
      circle(0,1,9,'#ffefad');
      circle(0,0,8.6,'#894920');
      circle(0,0,7.3,gradient(-4,-7,6,6,'#fffcde','#ddd5ad','#988372'));
      path('M0 -4V4M-4 0H4',null,'#725b4b',2.7);
    });
  }
  function doodles(w,h) {
    const pen='#7c512575';
    place(102,97,-.2,1,()=>{
      path('M-38 -9Q-47 5 -36 21 Q-14 37 20 27 Q45 20 35 -9L29 -36 10 -18Q0 -21 -12 -18L-33 -34Z',null,pen,2.5);
      circle(-18,1,2.9,pen);circle(15,1,2.9,pen);
      path('M-8 9q3 8 7 1 q6 5 8-1M-30 6l-19-5m18 12-18 2M29 5l16-6m-16 13 16 1M48-23l9-12m-3 20 12-4',null,pen,2);
      path('M-22 8l-3 6m9-6-3 6m36-6-3 6m9-6-3 6',null,pen,1.2);
    });
    place(w-120,h-98,.12,1,()=>{
      path('M-42 -3 47 -44 22 13 0 3 -13 19 -14 0Z M-14 0 47 -44 0 3M-13 19 -5 0',null,pen,2.2);
      c.setLineDash([6,6]);path('M-24 13 Q-80 58 -93 27Q-99 9 -76 14 Q-58 20 -87 42 Q-114 66 -153 40',null,pen,2);
    });
    place(w-86,106,.08,1,()=>{
      sparkle(-7,1,14,null,pen,1.7);
      sparkle(-35,24,7,null,pen,2.3);
      sparkle(-34,-24,4,pen);
    });
    place(107,h-82,-.09,1,()=>{
      path('M-18 -40L-12 34M10 -39L16 37M-44 -15L42 -13M-43 9L43 11M-8 -31L4 -20M-8 -20L3 -31M18 -7L32 5M32 -7L20 6M-34 18L-22 28M-22 17L-34 30',null,pen,2.1);
      circle(-30,-29,7,null,pen,2);circle(-2,-3,7,null,pen,2);circle(29,24,7,null,pen,2);
    });
    const random=randGen(90210);
    for(let i=0;i<75;i++){
      const x=random()*w,y=random()*h;
      if(Math.abs(x-w/2)<w*.34 && Math.abs(y-h/2)<h*.34)continue;
      place(x,y,random()*6,.33+random()*.69,()=>{
        path('M0 1q2 3 6 2',null,'#8e57399c',3);
        path('M0 0q2 3 6 2',null,'#fff5d9e0',2.3);
      });
    }
  }
  function desk(w,h) {
    const r=Physics.CORNER;
    shadow(35,4,23,'#001b27a6');
    box(-3,11,w+6,h+10,r+3,'#693720','#462918',4);
    shadow(0,0,0,'transparent');
    box(-3,8,w+6,h+9,r+3,gradient(0,0,w,0,'#ac612f','#e09352','#a15d2c','#814420'),'#59301f',2.7);
    box(-3,5,w+6,h+6,r+3,'#9b5129','#8b4926',2);
    box(-2,-2,w+4,h+6,r+2,gradient(0,0,0,h,'#ffe7a6','#f5bd6a','#e09b57'),'#693b23',3.2);
    box(1,0,w-2,h,r,gradient(0,0,w*.42,h,'#fbe0a5','#f6ce90','#f8cf92','#eeb975'));
    c.save();c.beginPath();c.roundRect(0,0,w,h,r);c.clip();
    grain(w,h);
    // Diffuse window light across the varnish.
    const sun=c.createLinearGradient(0,0,w,h*.72);
    [[0,.04],[.11,.08],[.115,.23],[.25,.23],[.256,.04],[.295,.04],[.30,.18],[.49,.09],[.52,0],[1,0]].forEach(([p,a])=>sun.addColorStop(p,'rgba(255,248,196,'+a+')'));
    c.fillStyle=sun;c.fillRect(0,0,w,h);
    doodles(w,h);
    c.restore();
    box(2,1,w-4,h-4,r-1,null,'#fff3c7ad',4);
    box(6,6,w-12,h-12,r-5,null,'#b163234a',1.6);
    screw(30,29,.36);screw(w-30,29,-.16);screw(30,h-30,-.4);screw(w-30,h-30,.6);
  }
  let timber;
  function background(el,view){
    const {width,height,box,dpr}=view;
    c=el.getContext('2d',{alpha:false});
    c.setTransform(dpr,0,0,dpr,0,0);
    room(width,height,box.x,box.y,box.w,box.h);
    // Bounded texture independent of the number of desks in a giant arena.
    const w=view.tall?620:1000,h=view.tall?1000:620;
    timber=canvas((w+16)*2,(h+34)*2);
    c=timber.getContext('2d');c.setTransform(2,0,0,2,16,10);
    desk(w,h);
  }
  function frame(el,view,stage){
    const {dpr,x,y,w,h,s,zoom,box}=view;
    const g=el.getContext('2d',{alpha:false});
    g.setTransform(dpr,0,0,dpr,0,0);g.save();
    g.beginPath();g.roundRect(box.x,box.y,box.w,box.h,Math.min(26,34*view.fit));g.clip();
    g.fillStyle='#edc48f';g.fillRect(box.x,box.y,box.w,box.h);
    const tw=(timber.width-32),th=timber.height-68;
    g.drawImage(timber,16,10,tw,th,x,y,w*s,h*s);
    Extras.terrain(el,view,stage);
    g.restore();
    if(zoom===1){
      const extra=box.h/th*48;
      g.drawImage(timber,16,10+th,tw,48,box.x,box.y+box.h,box.w,extra);
    }
    g.beginPath();g.roundRect(box.x,box.y,box.w,box.h,Math.min(26,34*view.fit));
    g.lineWidth=2;g.strokeStyle=zoom===1?'#723b1d':'#f7f4d8';g.stroke();
  }
  function eraser(player){
    const el=canvas(570,324);
    c=el.getContext('2d');c.scale(3,3);c.translate(95,54);
    const [deep,main,light,hot]=player?['#8f1731','#e82f30','#ff604b','#ffcc54']:['#102f95','#1064da','#2eaafa','#8ceafe'];
    // Rounded rubber block and the folded sleeve, viewed from slightly above.
    box(-A,-B+3,2*A,2*B+6,9,gradient(0,-24,0,46,'#bfb9af','#ded3bd','#ac9986'),'#432f30',2.1);
    box(-A,-B,2*A,2*B,9,gradient(-36,-35,-25,36,'#fffff7','#fffdf1','#f3eadc'),'#65554a',1.3);
    box(-A+2,-B+2,2*A-4,2*B-5,8,null,'#ffffffe8',2);
    const random=randGen(101);
    for(let i=0;i<460;i++)circle(random()*151-76,random()*58-29,random()*.68,'#765a4638');
    box(-57,-36,114,82,3,gradient(0,27,0,49,main,deep,deep),ink,1.9);
    box(-57,-37,114,73,3,gradient(0,-37,14,37,light,main,main,deep),ink,1.8);
    c.save(); c.beginPath();c.roundRect(-56,-36,112,71,2.5);c.clip();
    path('M-58 -34L58 -44V-30L-58 -10Z','#ffffff1a');
    if(player){
      path('M-72 29Q-27 -9 13 6T70 -29L63 -12Q28 35 -7 20T-72 36Z','#ff905d');
      path('M-64 34Q-29 2 3 19T66 -9Q38 43 1 24T-64 39Z','#ffd25f');
      sparkle(31,-23,7,'#fef365');sparkle(44,-14,4,'white');sparkle(-38,15,4,'#fff6af');
    } else {
      path('M-63 17Q-38 7 3 13T59 2 V29L-61 48Z','#32aeed');
      path('M-62 32Q-15 11 15 15T65 3L64 25L-63 47Z','#1b85e9');
      for(const [x,y,r] of [[-42,-17,5],[39,15,4],[-31,-23,2],[27,-20,6],[40,-25,2],[49,-17,3],[-46,19,2],[-33,18,5]]) {
        circle(x,y,r,'#87eaff66',hot,.85);circle(x-1.3,y-r*.4,r*.27,'#ffffffcb');
      }
    }
    for(const y of [-33,31]){
      box(-57,y,114,1.1,0,'#ffffffce');
    }
    box(-56,-36,112,71,2,texture(99,14));
    c.textAlign='center';c.fillStyle='#fff';c.font='bold 6px Arial';
    c.fillText('P L A S T I C   E R A S E R',0,27);
    place(-1,-2,-.085,1,()=>{
      c.font='italic 1000 33px Arial,sans-serif';c.textBaseline='middle';c.lineJoin='round';
      const title=player?'COLA':'SODA';
      c.strokeStyle=deep;c.lineWidth=5;c.strokeText(title,0,3,95);
      c.strokeStyle='#fffef6';c.lineWidth=1.1;c.strokeText(title,0,0,95);
      c.fillText(title,0,0,95);
    });
    c.restore();
    path('M-55 35H55',null,'#ffffff80',1.4);
    path('M-54 -33V31M54 -33V31',null,'#ffffff2e',1.2);
    return el;
  }
  return {logo,background,frame,eraser};
})();
