// A static painted base is cached with the desk. Only the glints, eddies,
// fire, sand and magnetic field lines move. Unit radius = 100.
const Terrain=(()=>{
  'use strict';
  const {cos,sin,PI}=Math, tau=2*PI,fract=x=>x-Math.floor(x);
  function fill(c,f,s,w){
    if(f){c.fillStyle=f;c.fill();}
    if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke();}
  }
  function bead(c,x,y,r,f,s,w=1.5){
    c.beginPath();c.arc(x,y,r,0,tau);fill(c,f,s,w);
  }
  function line(c,x,y,a,b,u,v,s,w){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v);fill(c,null,s,w);
  }
  function shape(c,d,f,s,w=2){
    const p=new Path2D(d);
    if(f){c.fillStyle=f;c.fill(p);}
    if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke(p);}
  }
  function shine(c,x,y,h){
    c.save();c.translate(x,y);c.scale(h*.1,h*.1);
    shape(c,'M0 -11 Q1 -1 9 0 Q1 1 0 11 Q-1 1 -9 0 Q-1 -1 0 -11','#fffffe');c.restore();
  }
  const colors={
    water:['#126fa9','#169bd5','#47ebf7','#47b4fb'],
    sand:['#ac6021','#e79839','#ffe097','#df8531'],
    fire:['#992322','#ca2b27','#ff9625','#f34816'],
    glue:['#6d398f','#995acb','#f2dbff','#b47aed']
  };
  function base(c,z,mini=false){
    if(z.type==='oil'){if(mini)Desk.oil(c,z,0);return;}
    c.save();c.translate(z.x,z.y);c.scale(z.rx/100,z.ry/100);c.lineCap=c.lineJoin='round';
    const type=z.type;
    if(type==='magnet'){
      const g=c.createRadialGradient(0,0,5,0,0,100);
      g.addColorStop(0,'#5047ddd4');g.addColorStop(.52,'#7959f58c');g.addColorStop(1,'#a44cc11c');
      c.setLineDash([3,4]);bead(c,0,0,99,g,'#702baab5',1.5);c.setLineDash([]);
      for(const d of [-1,1])for(const k of [36,61,85]){
        c.save();c.scale(d,1);
        c.beginPath();c.moveTo(0,-18);c.bezierCurveTo(k,-k*1.38,k*1.28,k*1.28,0,26);
        fill(c,null,'#fff5ff8c',1.1);c.restore();
      }
      c.save();c.rotate(-.48);c.scale(.83,.83);
      shape(c,'M-24 -29 V8 A24 24 0 0 0 24 8 V-29 H7 V8 A7 7 0 0 1 -7 8 V-29Z','#f13240','#26194a',3);
      shape(c,'M0 32 A24 24 0 0 0 24 8 V-29 H7 V8 A7 7 0 0 1 0 15Z','#247fff','#26194a',2);
      for(const x of [-24,7]){
        c.fillStyle='#ecfaff';c.fillRect(x,-29,17,10);c.strokeStyle='#26194a';c.strokeRect(x,-29,17,10);
        line(c,x+4,-16,x+4,0,x+4,10,'#ffffffab',2.5);
      }
      c.restore();
    }else{
      const [edge,top,middle,low]=colors[type],g=c.createLinearGradient(0,-97,0,99);
      g.addColorStop(0,top);g.addColorStop(.62,middle);g.addColorStop(1,low);
      c.beginPath();
      for(let i=0;i<112;i++){
        const a=i*tau/112,r=98+3.4*cos(a*4)+2.8*sin(7*a)+1.5*cos(11*a);
        c.lineTo(r*cos(a),r*sin(a));
      }
      c.closePath();fill(c,g,edge,3.2);c.clip();fill(c,null,'#fffad098',8);
      if(type==='water'){
        shape(c,'M-100 1 Q-78 -7 -64 7 T-25 4 T14 -3 T51 -10 T97 -21 L100 -100 H-100Z','#1475d154');
        for(let j=-1;j<=1;j++){
          c.beginPath();c.moveTo(-78,j*45+3);
          for(let i=0;i<4;i++)c.bezierCurveTo(-64+i*40,j*45-23,-59+i*40,j*45+23,-38+i*40,j*45+3);
          fill(c,null,'#e7ffffcf',3);
        }
        for(let i=0;i<17;i++){
          const x=cos(i*23)*80,y=sin(i*9)*79,r=2+i%6;
          bead(c,x,y,r,'#058bcf82','#e2ffffcb',1.8);bead(c,x-r*.21,y-r*.41,r*.33,'#fff');
        }
        line(c,-83,-31,-67,-72,-26,-83,'#efffff',5);
        line(c,45,75,72,64,81,37,'#adffff',3);
      }else if(type==='fire'){
        for(let j=0;j<21;j++){
          const r=71+(j%5)*6,x=cos(j*2.39)*r,y=sin(j*2.39)*r;
          bead(c,x,y,3+j%5,'#9a172987','#ffad2c');
        }
        shape(c,'M-94 18 Q-13 97 91 6 Q34 103 -94 18','#ffb118');
        line(c,-53,57,9,83,59,49,'#ffec66',4);
      }else if(type==='sand'){
        shape(c,'M-110 -21 Q-55 -57 -16 -38 T112 -48 V102 H-110Z','#eba443');
        shape(c,'M-110 -13 Q-44 14 12 -20 T108 -4 V102 H-110Z','#ffda83');
        shape(c,'M-110 51 Q-43 5 8 30 T110 22 V110 H-110Z','#e79940');
        shape(c,'M-110 77 Q-38 37 10 63 T110 53 V110 H-110Z','#ffce72');
        for(const [x,y] of [[-28,-38],[29,-26],[-22,24],[35,67]]){
          line(c,x-33,y,x,y-16,x+27,y-3,'#ffefab',4);
          line(c,x-18,y+10,x,y+1,x+14,y+5,'#b9712e',2);
        }
        for(let i=0;i<(mini?70:220);i++){
          const x=fract(sin(i*223)*23784)*196-98,y=fract(sin(i*611)*8101)*196-98;
          const r=i%16===0?5:1+i%2;
          bead(c,x,y,r,i%2?'#a35019af':'#fffaaf');
          if(r===5){
            bead(c,x,y,4.8,'#92522b');
            bead(c,x-.5,y-2,4,'#d18d4a');bead(c,x-1,y-4,1.8,'#ffe6af');
          }
        }
      }else{
        for(let j=0;j<10;j++){
          const x=cos(j*2.4)*73,y=sin(j*2.4)*73;
          bead(c,x,y,4+j%5,'#9642bd70','#fff4ff');bead(c,x-1,y-2,1.75,'white');
        }
        line(c,-79,-34,-58,-79,-17,-81,'white',6);
        c.rotate(.42);c.scale(1,1.4);
        shape(c,'M-20 -14 H20 L28 31 Q28 38 22 38 H-22 Q-28 38 -28 31Z','#fff9dd','#522b80',4);
        shape(c,'M-20 -15 L-16 -31 H-6 L-4 -44 H4 L6 -31 H16 L20 -15Z','#ff8c29','#522b80',3);
        shape(c,'M-19 0 H19 L22 24 H-22Z','#8144ca');
        line(c,-11,12,0,2,10,13,'white',4);
      }
    }
    c.restore();
    if(mini&&type==='fire'){c.save();c.translate(z.x,z.y);c.scale(z.rx/100,z.ry/100);blaze(c,1);c.restore();}
  }
  // Each tongue is drawn from its root to a curling tip. The three layers
  // shear together, so the white core stays inside the orange silhouette.
  function blaze(c,t){
    const g=c.createRadialGradient(0,2,4,0,-6,109);
    g.addColorStop(0,'#fffc7fd4');g.addColorStop(1,'#ff4d0b00');c.fillStyle=g;c.fillRect(-112,-117,224,222);
    for(const [x,y,k] of [[-46,32,.63],[46,26,.70],[0,44,1]]){
      const a=t*7+x*7,wind=14*sin(a),high=125+13*cos(a*1.53);
      c.save();c.translate(x,y);c.scale(k,k);
      for(const [q,col] of [[1,'#ea2911'],[.84,'#ff9a0e'],[.63,'#ffe136'],[.41,'#ffffce']]){
        c.save();c.scale(q,q**1.24);c.beginPath();c.moveTo(0,6);
        c.bezierCurveTo(-49,8,-55,-36,-28+wind*.5,-72);
        c.quadraticCurveTo(-33,-40,-15,-44);
        c.bezierCurveTo(-5,-52,18+wind,-77,wind-9,-high);
        c.bezierCurveTo(27+wind,-100,36,-71,26,-46);
        c.quadraticCurveTo(44,-51,42+wind*.4,-63);
        c.bezierCurveTo(57,-30,44,4,0,6);
        fill(c,col,q===1?'#b72b18':'',2.4);c.restore();
      }
      c.restore();
    }
    for(let i=0;i<14;i++){
      const f=fract(t*(.82+i%4*.15)+i*.42);
      const x=74*sin(i*3.84)+12*sin(t*5+i*3)*f,y=17-134*f;
      const h=sin(f*PI)*(4+i%4);c.beginPath();c.ellipse(x,y,h*.58,h,.42,0,tau);fill(c,'#fff8a5','#ff7117',1.8);
    }
  }
  function ambient(c,m,v,point,t,still){
    const box=v.box,dense=m.stage.zones.length>48;
    for(const z of m.stage.zones){
      if(z.type==='oil')continue;
      const {x,y}=point(z.x,z.y),r=z.rx*v.s,px=x*v.s+v.x,py=y*v.s+v.y;
      if(px+r*1.32<box.x||py+r*1.32<box.y||px-r*1.32>box.x+box.w||py-r*1.32>box.y+box.h)continue;
      const a=t+fract(z.x*.047+z.y*.07)*6,small=dense&&r<21;
      if((still||small)&&z.type!=='fire')continue;
      c.save();c.translate(x,y);c.scale((v.tall?z.ry:z.rx)/100,(v.tall?z.rx:z.ry)/100);
      c.lineCap='round';
      if(z.type==='fire'){
        if(small)shape(c,'M0 46 Q-76 43 -40 -48 Q-27 -6 -15 -8 Q10 -38 -5 -88 Q94 24 0 46','#fff36e');
        else blaze(c,a);
      }else if(z.type==='magnet'){
        if(v.tall)c.rotate(-PI/2);
        for(let j=0;j<3;j++){
          const f=fract(a*.6+j/3),rad=97-65*f;c.globalAlpha=.9*sin(PI*f);
          for(let i=0;i<2;i++){
            const dir=a*1.1+i*PI+j,tip=dir+1;
            c.beginPath();c.arc(0,0,rad,dir,tip);fill(c,null,i?'#93eeff':'#fff5e9',2);
            shine(c,rad*cos(tip),rad*sin(tip),5);
          }
        }
      }else if(z.type==='sand'){
        for(let i=0;i<11;i++){
          const f=fract(a*.57+i*.39),x=f*136-68,y=sin(i*6.65)*49+6*sin(7*f);
          c.globalAlpha=sin(f*PI);bead(c,x,y,1+i%3,'#fff6bc');
          if(i%4===0)line(c,x-34,y+8,x-25,y-2,x,y,'#fff2ba',2.4);
        }
      }else{
        const water=z.type==='water';
        for(let i=0;i<6;i++){
          const f=fract(a*(.52+i*.04)+i*.68),x=cos(i*14)*54,y=sin(i*11)*53;
          c.globalAlpha=sin(PI*f);
          if(water&&i%2){
            c.beginPath();c.ellipse(x,y,6+f*32,3+15*f,0,.45,5.6);fill(c,null,'#defdff',2.6);
          }else if(i%2){
            bead(c,x,y-24*f,8* Math.sqrt(f),'#eaafffce','#fff',2);bead(c,x-2,y-24*f-2,2,'white');
          }else shine(c,x,y,14*sin(PI*f));
        }
      }
      c.restore();
    }
  }
  return {base,ambient,blaze};
})();
