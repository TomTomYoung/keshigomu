// Each player is built from the solved CAD dimensions, an axial profile and modelled details.
// Local coordinates are dimensionless. The final envelope is fitted in X/Y/Z to 20 mm per game unit.
const PlayerSolids = (()=>{
 const T=THREE,pi=Math.PI,tau=pi*2,{sin,cos,sqrt,abs,pow}=Math;
 const V=(...p)=>new T.Vector3(...p),loop=(n,f)=>Array.from({length:n},(_,i)=>f(i,i*tau/n));
 function build(p,side=0,cells=[]){
  const id=p.id,[W,H,D,profile]=p.section||Sections[id],root=new T.Group();
  root.name=p.name;
  let g=root,serial=0,seed=3691*id+17;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const is=(...ids)=>ids.includes(id);
  const ivory='#fff5da',milk='#fffbea',green='#538e33',leaf='#99c840',honey='#cb6827',red='#dc3631',brown='#703319',ink='#24344b',gold='#ffbd28',pink='#ff9c9e';
  const metal=c=>({c,m:.56,r:.29}),wet=(c,a=1)=>({c,r:.19,a});
  function part(geo,col,x=0,y=0,z=0,tag=''){
    const {c=col,r=.56,m=0,a=1}=typeof col==='object'?col:{};
    const mat=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,transparent:a<1,opacity:a,depthWrite:a>=.85,side:a<1?T.DoubleSide:T.FrontSide});
    const mesh=new T.Mesh(geo,mat);
    mesh.name=tag||p.name+'-'+(++serial);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);g.add(mesh);return mesh;
  }
  function box(c,w,h,d,x=0,y=0,z=0,r=.065){
    return part(r?new T.RoundedBoxGeometry(w,h,d,1,Math.min(w/2,d/2,h/2,r)):new T.BoxGeometry(w,h,d),c,x,y,z);
  }
  function ell(c,w,h,d,x=0,y=0,z=0,n=0){
    const count=n||(Math.max(w,h,d)>.48?32:Math.max(w,h,d)>.13?16:9);
    const a=part(new T.SphereGeometry(.5,count,Math.max(6,count*.63|0)),c,x,y,z);
    a.scale.set(w,h,d);return a;
  }
  function cyl(c,r,h,x=0,y=0,z=0,top=r,n=40){
    return part(new T.CylinderGeometry(top,r,h,n),c,x,y,z);
  }
  function disc(c,r,y,h=.03,x=0,z=0,top=r,n=40){return cyl(c,r,h,x,y,z,top,n)}
  function ring(c,r,t,y=0,x=0,z=0,n=40){
    const a=part(new T.TorusGeometry(r,t,7,n),c,x,y,z);a.rotation.x=pi/2;return a;
  }
  function tube(c,r,points,closed=false,n=0){
    const curve=new T.CatmullRomCurve3(points.map(a=>V(...a)),closed);
    const count=n||Math.max(10,points.length*2),sides=r>.04?9:6;
    const geo=new T.TubeGeometry(curve,count,r,sides,closed);
    if(!closed){
      const index=Array.from(geo.index.array),end=count*(sides+1);
      for(let j=1;j<sides-1;j++)index.push(0,j+1,j,end,end+j,end+j+1);
      geo.setIndex(index);
    }
    return part(geo,c);
  }
  function post(c,r,a,b,end=r,n=16){
    const A=V(...a),B=V(...b),pt=A.clone().lerp(B,.5);
    const m=cyl(c,r,A.distanceTo(B),...pt.toArray(),end,n);
    m.quaternion.setFromUnitVectors(V(0,1,0),B.sub(A).normalize());return m;
  }
  function prism(c,points,h,y=0,b=.018,hole=0){
    const sh=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
    if(hole){const cut=new T.Path();cut.absarc(0,0,hole,0,tau,false);sh.holes.push(cut);}
    const e=new T.ExtrudeGeometry(sh,{depth:h-2*b,bevelEnabled:b>0,bevelSegments:3,bevelThickness:b,bevelSize:b,curveSegments:24});
    e.rotateX(-pi/2);return part(e,c,0,y-h/2+b,0);
  }
  function turn(c,points,n=48){
    // THREE.LatheGeometry takes (radius, height). Wind the outside from base to crown.
    return part(new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),n),c);
  }
  function revolve(c,w=1,h=1,y=0,flutes=0,amp=0,n=64){
    const seq=profile.map(([s,r])=>[r*.5,s-.5]);
    if(seq[0][0])seq.unshift([0,seq[0][1]]);if(seq.at(-1)[0])seq.push([0,seq.at(-1)[1]]);
    const m=turn(c,seq,n);m.position.y=y;m.scale.set(w,h,w);
    if(flutes)warp(m,(x,y,z)=>{const s=1+amp*cos(flutes*Math.atan2(z,x)+.35*y);return [x*s,y,z*s]});
    return m;
  }
  function warp(m,fn){
    const a=m.geometry.attributes.position;
    for(let i=0;i<a.count;i++)a.setXYZ(i,...fn(a.getX(i),a.getY(i),a.getZ(i)));
    m.geometry.computeVertexNormals();return m;
  }
  function grain(m,depth=.13,f=39){
    const a=m.geometry.attributes.position,colors=[];
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
      const v=1-depth*(.55+.21*cos(x*f+z*7)*sin(y*f+z*18)+.24*sin(71*x+58*z-15*y));
      colors.push(v,v,v);
    }
    m.material.vertexColors=true;m.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));return m;
  }
  function seeds(c,count,r=.4,y=.49,size=.04,spread=0){
    loop(count,(i,a)=>{
      const t=r*sqrt(rnd()),b=a*7.71,x=t*cos(b),z=t*sin(b);
      ell(Array.isArray(c)?c[i%c.length]:c,size*1.7,size*.61,size,x,typeof y==='function'?y(t):y+spread*rnd(),z,8).rotation.y=rnd()*pi;
    });
  }
  function leafAt(c,x,y,z,a,len=.22){
    const f=ell(c,len,.038,len*.47,x,y,z);
    f.rotation.y=-a;f.rotation.z=.22;
    post('#b5d84a',.006,[x-len*.39*cos(a),y+.009,z-len*.39*sin(a)],[x+len*.46*cos(a),y+.035,z+len*.46*sin(a)],.002);
  }
  function herb(y=.5,x=0,z=0,n=3){
    loop(n,(i,a)=>leafAt(i%2?leaf:green,x+.085*cos(a),y+.012+i*.004,z+.085*sin(a),a));
  }
  function stripes(c,n,y=.5){
    loop(n,i=>tube(c,.012,loop(12,j=>[-.414+.075*j,y+.011*sin(j*.8),-.35+.70*i/(n-1)+.025*cos(j)])));
  }
  function spiral(c,y,r,turns,t){
    tube(c,t,loop(70,i=>{const a=i/69*turns*tau,s=r*i/69;return [s*cos(a),y,s*sin(a)]}));
  }
  function arch(c,w,h,d,y,r=.07){
    return box(c,w,h,d,0,y,0,r);
  }
  function stem(y=.48,l=.25){
    tube(brown,.027,[[0,y,0],[-.016,y+l*.58,0],[.062,y+l,-.04]]);
    leafAt(green,.122,y+l*.68,-.05,-.35,.283);
  }
  function wrap(c,w,h,d){
    arch(c,w,h,d,0,.037);arch('#e8cfa2',w+.01,h+.017,.09,.01,.022);
  }
  // Narrow raised glyphs, readable even on the untextured GLB.
  const alphabet={D:'abcdef',N:'fejbc',Y:'fgbc',S:'afgcd',8:'abcdefg',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgecd',7:'abc',0:'abcdef',E:'afged',R:'abfgei',A:'abfgec',P:'abfge',O:'abcdef',U:'febcd',L:'efd',G:'afedcg',X:'jk',F:'afge',T:'al',W:'febch',I:'ald',C:'afed',B:'abcdefg'};
  function glyphs(str,c,y,span,ht,x=0,z=0){
    const pts={a:[0,0,1,0],b:[1,0,1,.5],c:[1,.5,1,1],d:[0,1,1,1],e:[0,.5,0,1],f:[0,0,0,.5],g:[0,.5,1,.5],j:[0,0,1,1],k:[1,0,0,1],l:[.5,0,.5,1],i:[.45,.5,1,1],h:[.5,.5,.5,1]};
    [...str].forEach((ch,i)=>{for(const key of (ch==='S'?'afgcd':alphabet[ch]||'')){
      const [a,b,u,v]=pts[key],f=(X,Z)=>[x+span*((i+.16+X*.68)/str.length-.5),y,z+ht*(Z-.5)];
      post(c,Math.min(ht*.064,.016),f(a,b),f(u,v),undefined,7);
    }});
  }
  function barrel(c,r=.46,h=.98,hole=.24,n=48){
    return turn(c,[[hole,-h/2],[r-.038,-h/2],[r,-h/2+.04],[r,h/2-.04],[r-.038,h/2],[hole,h/2],[hole-.012,h/2-.025],[hole-.012,-h/2+.025],[hole,-h/2]],n);
  }
  function log(c,r=.45,len=1,y=0){const m=cyl(c,r,len,0,y,0);m.rotation.z=pi/2;return m}
  function ripple(c,y,r,n,b,t=.012){
    return tube(c,t,loop(64,(_,a)=>{const q=r+b*cos(n*a);return [q*cos(a),y,q*sin(a)]}),true);
  }
  function dome(c,amount=.86,y=-.055){return grain(revolve(c,1,amount,y),.11);}
  function fluff(c){
    grain(warp(box(c,.98,.91,.98,0,0,0,.19),(x,y,z)=>[x,y+.04*cos(x*6)*cos(z*6),z]),.1);
  }
  function stagger(c,base,y=.42){
    arch(c,1,.87,1,-.065,.065);arch(base,1,.15,1,y,.053);
  }
  function sesame(c,count=26){seeds(c,count,.39,.5,.028)}
  // Breakable tofu. Every garnish belongs to a fracture cell, including the top pattern.
  if(is(8,11,12,13,14,15,16,21,22,23,24,25)){
    const c={8:'#fff3c4',11:'#fffbea',12:'#ffefcc',13:'#eab471',14:'#e6bc78',15:'#fffcee',16:'#fff4d6',21:'#b5d37c',22:'#c7b7bc',23:'#ffeb9d',24:'#dd9454',25:'#ed8b66'}[id];
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      g=new T.Group();root.add(g);g.position.set(i/3,0,j/3);
      g.name='豆腐 '+(i+2)+'-'+(j+2);
      const cell=cells[(i+1)*3+j+1];if(cell)cell.mesh=g;
      const h=is(15,16)?.85+.16*rnd():1;
      const m=box(c,.333,h,.333,0,(h-1)/2,0,is(15,16)?.039:.012);
      grain(m,id===11?.045:.19);
      if(id===13)for(const x of [-.08,.08])box('#8c421e',.039,.017,.324,x,.5,0,.007);
      if(is(12,14,22,21,24,25,23))seeds({12:'#e7cfac',14:'#bd8a53',22:'#615056',21:green,24:'#ab6337',25:'#b94426',23:'#ef9e0c'}[id],id===14?12:4,.117,h-.499,id===14?.021:.016);
      if(is(15,16))loop(id===15?8:4,(k,a)=>{
        const r=.14*rnd(),start=rnd()*.064;
        ell(k%2?ivory:c,.214,.186+start,.19,r*cos(a),h-.494,r*sin(a));
      });
      if(id===12)for(const s of [-1,1])box('#efd4a9',.012,.92,.013,.059*s,0,.166);
      if(i===0&&j===0){
        if(id===8){ring(gold,.142,.034,.518);loop(5,(_,a)=>cyl(gold,.06,.185,.124*cos(a),.599,.124*sin(a),.003));}
        else if(id===23){ell('#f69500',.18,.11,.12,0,.52,0);leafAt(green,.083,.553,.064,.53,.14);}
        else if(!is(13,14,15,16,22,24,25))herb(h-.486);
      }
    }
    g=root;
  }else if(p.sushi){
    const {base,boat,roll,name:n,family:f}=p.sushi, nori='#17332c', rice='#fff9e8', top=wet(base);
    const roe=/いくら|とびこ|つぶっこ|筋子/.test(n);
    const mound=(color,count,y,sz)=>{
      loop(count,(k,a)=>{
        const rad=sqrt((k+.4)/count),angle=a*count*.382;
        ell(wet(color),sz,sz*(roe?.94:.7),sz,.405*rad*cos(angle),y+.092*(1-rad*rad),.38*rad*sin(angle),10)
      });
    };
    let y=.39;
    if(roll||f==='hand'){
      cyl(/ロール/.test(n)?rice:nori,f==='hand'?.13:.5,.9,0,0,0,.5);
      cyl(rice,.45,.045,0,.452);
      cyl(base,.244,.056,0,.465);
      for(const s of [-1,1])box(s===1?green:gold,.127,.085,.205,s*.18,.477,.068*s,.027).rotation.y=.38;
      if(/納豆/.test(n))seeds('#9c5123',13,.16,.51,.058);
      y=.513;
    }else if(boat||f==='inari'){
      cyl(f==='inari'?'#c6731d':nori,.485,.775,0,-.05,0,.5);
      cyl(rice,.445,.102,0,.31);ell(top,.895,.195,.897,0,.366,0);
      if(roe||/コーン|納豆|うに/.test(n))mound(base,roe?36:24,.414,roe?.145:.169);
      else if(f!=='inari')mound(base,14,.39,.21);
      if(/きゅうり|いくら|うに|かにみそ/.test(n)){
        for(let k=0;k<2;k++){
          const z=.11-.21*k;
          const m=cyl('#477f2a',.182,.062,-.29+k*.045,.492,z);m.rotation.z=.93;
          cyl('#bddd73',.155,.066,m.position.x,m.position.y,z).rotation.z=.93;
        }
      }
      y=.565;
    }else{
      box(rice,.87,.57,.94,0,-.18,0,.21);
      for(const s of [-1,1])for(let k=0;k<8;k++)
        ell(k%2?milk:ivory,.084,.12,.056,(k-3.5)*.094,-.27+rnd()*.22,.449*s,8).rotation.z=1.5*rnd();
      if(f==='ebi'){
        for(let i=0;i<5;i++){
          const x=-.385+.153*i;
          ell(i%2?wet('#ffac82'):top,.32,.42-.036*i,.98-.081*i,x,.17,0);
          ell(milk,.067,.399-.036*i,.94-.081*i,x-.031,.19,0);
        }
        for(const s of [-1,1])ell('#ec522c',.28,.11,.24,.47,.24,.115*s).rotation.y=-s*.68;
      }else if(f==='egg'||f==='burger'){
        box(top,.994,.45,1,0,.24,0,.12);
        box(nori,.168,.967,1.021,0,0,0,.108);
        y=.487;
      }else{
        const cooked=/炙り|焦がし|焼き|ステーキ/.test(n);
        const skin=box(top,1,.312,1,0,.215,0,.148);
        const pos=skin.geometry.attributes.position;
        for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)-.60*pos.getX(i)**2);
        skin.geometry.computeVertexNormals();
        for(let k=-2;k<=2;k++){
          const path=[-.405,0,.405].map(z=>{const x=k*.137+z*.13-abs(z)*.075;return [x,.369-.6*x*x,z]});
          tube(cooked?'#9c481a':f==='eel'?'#ffb848':milk,f==='salmon'?.021:.011,path);
        }
        if(f==='octo')loop(5,k=>ell(ivory,.102,.082,.11,(k-2)*.132,.28,.466));
        if(f==='fried'||/天$|フライ/.test(n))seeds('#e3972a',24,.276,.376,.057);
        if(f==='blue')tube('#345c77',.056,[[-.4,.25,-.19],[0,.35,-.25],[.4,.25,-.21]]);
      }
    }
    if(/アボカド|大葉|バジル/.test(n))for(let i=-1;i<=1;i++)
      ell(i%2?green:leaf,.255,.129,.71,i*.155,y+.029,0).rotation.y=.44;
    if(/チーズ/.test(n))box('#ffc54a',.62,.077,.66,0,y+.036,0,.035).rotation.y=.27;
    if(/マヨ|ソース|たれ|醤油/.test(n))tube(/マヨ/.test(n)?ivory:brown,.027,loop(9,i=>[(i-4)*.085,y+.09,i%2?.277:-.277]));
    if(/ねぎ|たたき|オクラ|ねぎとろ|山わさび/.test(n))seeds(green,13,.216,y+.084,.047);
    if(/オニオン/.test(n))for(let k=0;k<4;k++)
      tube('#fff6ef',.022,[[-.26,y+.097,k*.09-.196],[0,y+.148,k*.095-.155],[.31,y+.07,k*.096-.126]]);
    if(/ゆず|レモン/.test(n))ell('#ffe930',.33,.14,.21,.06,y+.074,.04).rotation.z=-.35;
    if(/ごま|ガーリック|ラー油|麻辣|ペッパー/.test(n))seeds(/ごま/.test(n)?ivory:red,13,.28,y+.055,.027);
  }else switch(id){
    case 1: prism(milk,[[-.5,.46],[.08,-.48],[.5,.46]],.94,0,.065);seeds('#efdfbf',12,.16,.476,.017);break;
    case 2:case 49:case 50:case 51:{
      const c={2:'#796e6b',49:'#eee2cd',50:'#ce5532',51:'#6a8961'}[id];
      if(id===51)loop(4,i=>box(wet(c),.3,.72,.93,(i-1.5)*.215,0,0,.063).rotation.z=-.27);
      else grain(box(wet(c),1,1,1,0,0,0,.103),.24);
      if(id!==51){
        seeds(id===49?'#c6b898':ink,32,.425,.501,.014);
        loop(19,()=>ell(id===49?'#caba97':ink,.018,.025,.012,rnd()*.81-.405,rnd()*.78-.39,.498,7));
      }
      break;
    }
    case 3:
      fluff('#ffe3a1');ell(ivory,.84,.56,.79,0,.32,0);
      seeds(['#b9571d','#de923a'],18,.333,t=>.321+.278*sqrt(1-(t/.415)**2),.056);break;
    case 4:
      grain(revolve('#a45926',1,1,0),.2);
      ell('#ffefbd',.885,.49,.933,0,.34,.02);ell(wet('#f48c0b'),.536,.18,.57,0,.528,.025);break;
    case 5:
      grain(revolve('#834026',1,.64,.157,8,.012),.32);
      cyl('#ebd8ae',.113,.54,0,-.204,0,.158);
      loop(23,(_,a)=>post('#ce9d63',.015,[.119*cos(a),-.14,.119*sin(a)],[.43*cos(a),.03,.43*sin(a)],.008));
      loop(6,(_,a)=>tube(ivory,.022,loop(9,i=>{let r=i*.039;return [r*cos(a),.484-.67*r*r,r*sin(a)]})));break;
    case 6:
      grain(revolve(wet('#f7dba3')),.08);ring('#fff2be',.407,.012,.5);
      loop(18,(_,a)=>post('#ecd094',.005,[0,.501,0],[.38*cos(a),.501,.38*sin(a)]));herb();break;
    case 7:case 37:case 75:{
      const m=barrel(id===7?ivory:id===37?'#f6e7c6':'#ffdf96',.48,1,id===37?.135:.211);
      m.rotation.z=pi/2;
      const ribs=id===37?10:7;
      if(id===37)warp(m,(x,y,z)=>{const a=Math.atan2(z,x),r=Math.hypot(x,z)>.3?1+.115*cos(10*a):1;return [r*x,y,r*z]});
      else if(id===7){
        const skin=turn('#b96019',[[.468,-.32],[.501,-.31],[.511,-.15],[.51,.12],[.502,.31],[.462,.32],[.468,-.32]],70);
        warp(skin,(x,y,z)=>[x,y+.024*sin(13*Math.atan2(z,x)+5*y),z]);
        grain(skin,.32,21);skin.rotation.z=pi/2;
        loop(22,(i,a)=>ell(i%4?'#88400b':'#ffc163',.084+rnd()*.172,.021,.075,rnd()*.43-.22,.503*cos(a),.503*sin(a)).rotation.x=a);
      }
      else loop(ribs,(i,a)=>{
        const spot=ell(i%2?honey:'#b55820',.62+rnd()*.13,.065,.3,0,.458*cos(a),.458*sin(a));spot.rotation.x=a;
        if(id===75)loop(9,(_,b)=>ell('#ffe6b0',.07,.062,.083,(rnd()-.5)*.862,.466*cos(a+b*.04),.466*sin(a+b*.04),8));
      });
      break;
    }
    case 9:revolve('#fff9e8',1,1,0,19,.057,114);spiral('#ff6083',.5,.362,2.1,.032);break;
    case 10:case 69:
      post('#dca660',.039,[-.53,0,0],[.57,0,0]);
      loop(3,i=>{const x=(i-1)*.314;ell(id===10?[pink,ivory,'#8bb551'][i]:wet('#da7b23'),.347,.91,.93,x,0,0);
        if(id===69)ell(wet('#8c3a10'),.208,.121,.52,x,.39,0);
      });break;
    case 17:case 18:case 36:
      if(id===36){grain(prism('#625350',[[-.5,-.43],[.49,-.39],[.14,.48]],.94,0,.043),.25);break;}
      grain(box(id===17?'#b95c17':'#eca044',1,.93,1,0,0,0,.098),.34);
      if(id===17)box('#fff1c7',.018,.69,.73,-.498,0,0,.009);
      sesame('#934419');break;
    case 19:case 42:case 43:
      grain(revolve({19:'#bd6929',42:'#937464',43:'#fff3d1'}[id],1,1,0,9,.032),.28);
      loop(22,(_,a)=>{const [s,rad]=profile[3+Math.floor(rnd()*(profile.length-5))],t=s-.49,r=.494*rad;
        ell(id===42?'#644331':[green,'#e48426','#efdab8'][Math.floor(rnd()*3)],.073,.068,.077,r*cos(a),t-.02,r*sin(a),9);
      });break;
    case 20:case 52:case 53:{
      const rolls=id===20?6:id===52?16:12;
      loop(rolls,i=>{
        const y=(i%3-1)*.23,z=(Math.floor(i/3)-Math.floor(rolls/3)*.5)*.212;
        if(id===20)warp(box(i%2?'#ffdf85':'#fff1bc',1,.129,.926,0,(i-2.5)*.136,0,.049),(x,y,z)=>[x,y+.07*cos(x*9+z*2),z]);
        else tube(wet(id===52?'#fffff2':'#efd89a',id===52?.92:.82),.096,loop(19,j=>{
          const u=j/18;return [(u-.5)*1.05+.068*sin(i),y+.13*sin(9*u+i*.61),z+.053*sin(12*u+i*.74)];
        }));
      });break;
    }
    case 26:case 27:case 28:case 29:case 30:case 31:case 32:case 33:case 54:case 55:case 56:case 57:case 83:{
      const c={26:'#edd4a5',27:'#8d8586',28:'#b38b61',29:'#ffeec1',30:'#ffd566',31:'#fffbeb',32:'#ffde88',33:milk,54:'#bde7ec',55:'#b46423',56:'#effff9',57:'#84c66d',83:'#fffbee'}[id];
      const jelly=is(54,55,56,57);
      grain(box(wet(c,jelly?.63:.98),1,1,1,0,0,0,is(29,30,33,56)?.137:.059),.081);
      if(is(26,27,28))sesame(id===27?ink:'#b98a4d');
      if(id===28)loop(3,i=>ell('#a9743f',.126,.126,.285,(i-1)*.108,.55,0));
      if(id===29)ell('#d19b50',.21,.092,.165,0,.511,0);
      if(id===30)herb();
      if(id===31)leafAt(green,0,.52,0,.6,.3);
      if(id===32)seeds('#dc993b',9,.36,.491,.056);
      if(id===33||id===83){ell(red,.18,.115,.081,.02,.527,.038);herb(.491,-.125,-.085,2);}
      if(jelly)loop(14,(i,a)=>ell(id===55?[green,honey,'#f6ce83'][i%3]:'#ffffff',id===55?.2:.048,.062,.064,rnd()*.83-.41,rnd()*.78-.39,rnd()*.81-.405));
      if(id===57)arch('#388444',.972,.12,.997,-.414);
      break;
    }
    case 34:case 35:case 82:{
      if(id===34){loop(7,(i,a)=>ell(milk,.542,.48,.454,.233*cos(a),.095*sin(i*2),.241*sin(a)));herb(.285);break;}
      turn(id===35?'#4f7486':'#cde4ed',[[0,-.5],[.35,-.5],[.48,.386],[.49,.48],[.448,.48],[.421,.32],[0,.32]]);
      disc(id===35?'#ffe3a4':milk,.455,.412,.083);
      if(id===35){ell('#e87b4b',.36,.092,.184,-.142,.464,.131);ell(brown,.245,.102,.159,.164,.464,-.084);herb(.47,-.111,-.12);}
      else {spiral('#fffdf5',.45,.364,1.64,.043);loop(3,(i,a)=>ell('#43376e',.176,.159,.176,.107*cos(a),.535,.107*sin(a)));leafAt(green,.18,.529,-.09,-.83);}
      break;
    }
    case 38:{
      const outline=loop(25,(i)=>[.49*cos(pi*i/24),.45-.92*sin(pi*i/24)]);
      prism('#f47782',outline,.96,0,.018);
      const a=prism(milk,outline.map(([x,z])=>[x*.827,z*.85+.069]),.976,0,.017);
      for(const m of [a,root.children[0]])m.rotation.x=pi/2;
      break;
    }
    case 39:case 41:case 113:{
      grain(warp(ell(id===39?ivory:id===41?'#c67932':'#e9aa76',1,.82,1),(x,y,z)=>[x,y,z*(id===39?1-.68*abs(x):1+.095*sin(9*x))]),.16);
      loop(5,i=>{const x=(i-2)*.119;ell(id===41?'#88401b':'#b45d25',.059,.046,.473,x,.414*sqrt(1-4*x*x)-.021,0).rotation.y=.21;});break;
    }
    case 40:revolve('#b46415',1,1,0,10,.07);disc('#ffe091',.417,.491);spiral('#b14d1a',.508,.37,2.2,.022);break;
    case 44:
      box(ivory,.98,.88,.98,0,0,0,.148);
      loop(9,i=>box(i%2?'#f04d2b':'#d33418',.984,.114,.113,0,.41,(i-4)*.105,.043));
      loop(8,i=>post('#f6daba',.024,[-.49,(i-3.5)*.084,.472],[.48,(i-3.5)*.084,.472]));break;
    case 45:grain(revolve('#e3a24e',.97,.98,0,9,.088),.223);ring('#97431c',.209,.042,.214);ring('#ffdfad',.202,.025,.266);break;
    case 46:
      post('#d8a565',.028,[-.54,0,0],[.54,0,0]);
      loop(3,(i,a)=>{const x=(i-1)*.3;box(wet('#a8562d'),.31,.77,.806,x,0,0,.094).rotation.x=a;
        tube('#f3be83',.046,[[x-.113,.31,-.26],[x-.05,.41,0],[x+.085,.327,.268]]);
      });break;
    case 47:
      box('#b5c866',.97,.938,.922,0,0,0,.26);
      for(const x of [-.26,-.07,.155,.31])box('#c9dc7a',.15,.966,.943,x,0,0,.069).rotation.z=x*.34;
      box('#668833',.09,1,.963,.08,0,0,.034);
      ell(honey,.069,.55,.675,-.47,.004,0);
      ring('#98b353',.33,.039,0,-.467).rotation.y=pi/2;break;
    case 48:grain(revolve(wet('#805944')),.243);seeds('#773628',9,.31,r=>.49-r*r*1.32,.032);break;
    case 58:revolve(wet('#e82049',.77),.959,1,0,12,.071,84);ring('#ff9694',.337,.022,.48);ell('#ff9f60',.27,.21,.2,-.12,.23,.046);break;
    case 59:revolve(wet('#ff9035',.84),.96,.865,0,6,.07);loop(5,(i,a)=>ell('#ffdc62',.11,.084,.142,.24*cos(a),.431,.24*sin(a)));break;
    case 60:case 62:case 64:case 72:case 95:{
      grain(box(id===72?'#eeb9c4':id===95?'#fffcf3':ivory,1,.94,.975,0,0,0,.093),.13);
      if(id===60)for(const a of [0,pi/2])box('#cfbca3',.75,.009,.023,0,.472,0,.001).rotation.y=a;
      if(id===62){box('#253b28',.586,1,1,0,0,0,.056);loop(6,i=>box('#395339',.009,.011,.92,i*.085-.207,.5,0,.004));}
      if(id===64){seeds('#4d3635',8,.346,.451,.088);loop(4,i=>ell('#4a3936',.136,.146,.071,i*.198-.32,.24*cos(i*3),.479));}
      if(id===72)arch(milk,1,.314,.98,.351);
      if(id===95)seeds('#cebeb9',21,.368,.468,.026);
      break;
    }
    case 61:case 63:case 65:case 66:case 67:case 68:case 70:case 71:case 76:case 131:case 132:case 133:{
      const c={61:ivory,63:'#739744',65:'#c8954b',66:'#e2dad8',67:'#d5a457',68:'#fff9e6',70:'#fff4eb',71:'#fcfaf9',76:'#fff8ea',131:'#d48031',132:'#fff6e1',133:'#d79842'}[id];
      const a=dome(id===66?wet(c,.69):c,.935,0);
      if(id===63)grain(a,.25);
      if(id===65||id===67)seeds('#9c5e22',44,.352,r=>.448-1.51*r*r,.031);
      if(id===67)tube(wet('#692805'),.035,loop(21,i=>{let x=.31*sin(i*.53),z=i*.03-.3;return [x,.47-1.42*(x*x+z*z),z]}));
      if(id===66)ell('#723f39',.53,.46,.59,0,-.042,0);
      if(id===68)ell('#f2d4ab',.32,.035,.324,0,.469,0);
      if(id===70||id===71){seeds('#fffefa',27,.28,r=>.454-1.39*r*r,.02);if(id===71)ring('#f5e3e0',.436,.018,-.33);}
      if(id===131){ell('#74320d',.302,.05,.298,0,.462,0);seeds(ink,23,.14,.491,.023);}
      if(id===132)loop(12,(i,a)=>{const t=profile[2+i%5];ell('#442935',.133,.146,.123,.489*t[1]*cos(a),t[0]*.935-.467,.489*t[1]*sin(a));});
      if(id===133)loop(114,i=>{let y=i/57-1,r=.493*sqrt(1-y*y),a=i*2.4;ell(i%2?'#fff0c2':'#ffcf7d',.085,.049,.051,r*cos(a),.467*y,r*sin(a),7).rotation.y=a;});
      break;
    }
    case 73:case 74:revolve(id===73?'#ff9ca8':'#eefdbe',1,1,0,id===73?7:5,.119);if(id===74){disc(pink,.31,.496);disc('#eee9a9',.15,.523);}break;
    case 78:box(milk,1,1,1,0,0,0,.164);spiral(ivory,.501,.39,1.71,.051);herb(.542);break;
    case 77:case 79:case 80:{
      const points=id===77?loop(44,(_,a)=>[.48*cos(a),.48*sin(a)]):id===79?[[-.476,-.466],[.476,-.466],[.476,.466],[-.476,.466]]:[[-.5,.422],[.425,-.449],[.485,.448]];
      prism(id===77?'#f5d796':'#ffbc31',points,.842,0,.025);
      if(id!==79)for(const s of [-1,1])prism(id===77?milk:'#ffe7ae',points,.103,.46*s,.023);
      if(id===80)loop(17,(i,a)=>{const x=rnd()*.53-.125,z=.32-rnd()*(x+.24)*.92;
        tube(i%2?'#427671':'#5c9290',.015,[[x,.537,z],[x+.043,.537,z-.023],[x+.022,.538,z-.085]]);
        ell('#386c61',.064,.095,.016,x,rnd()*.661-.31,.474);
      });
      if(id===79)for(const s of [-.2,.25])ell('#e58518',.209,.131,.197,s,.427,s);
      break;
    }
    case 81:grain(box('#ffda60',1,.92,1,0,0,0,.079));for(let i=0;i<4;i++)box('#e8ae34',.009,.006,.87,.24+.049*i,.46,0,0);break;
    case 84:case 85:case 86:case 87:case 88:case 89:{
      const [custard,sauce]=[['#ffd669','#963909'],['#f7b849','#702706'],['#ffad1c','#ed6506'],['#fff8e8','#b72742'],['#f6a3bc','#cd3356'],['#9f6345','#502213']][id-84];
      revolve(wet(custard),1,.93,-.035,is(84,85)?0:12,.041,84);
      disc(wet(sauce),.394,.431,.09,0,0,.362);
      loop(8,(i,a)=>ell(wet(sauce),.071,.109+rnd()*.14,.063,.383*cos(a),.391,.383*sin(a)));
      if(id===85)seeds(['#d27922','#492308'],32,.326,.477,.041);
      if(id===86)loop(4,(i,a)=>box('#ffce38',.162,.112,.152,.143*cos(a),.532,.136*sin(a),.021).rotation.y=a+.2);
      if(id===87||id===88){loop(3,(i,a)=>ell(i===0?'#46314b':red,.19,.165,.19,.106*cos(a),.505,.116*sin(a)));herb(.521,-.196,.041,2);}
      if(id===89){spiral(ivory,.487,.161,1.69,.056);post(brown,.039,[.137,.48,.066],[.274,.734,.049]);}
      break;
    }
    case 90:revolve(milk);ring('#ffdadc',.456,.036,-.024);spiral('#fabfcc',.503,.311,1.18,.029);break;
    case 91:case 92:case 93:case 94:case 96:case 97:{
      const c={91:'#642133',92:'#9d4152',93:'#eabb58',94:'#873327',96:'#82e0dc',97:'#692c20'}[id];
      if(id===96){loop(4,(i,a)=>{const m=prism(wet(['#ffa7c8','#70ecda','#ffd997','#c7abf8'][i],.8),loop(6,(_,b)=>[.187*cos(b),.18*sin(b)]),.574+rnd()*.39,0,.03);m.position.x=.21*cos(a);m.position.z=.204*sin(a);m.rotation.y=i;});}
      else{grain(box(id===92?wet(c,.79):c,1,1,1,0,0,0,.042));
        if(id===94)loop(4,(i,a)=>{ell(gold,.216,.201,.109,.19*i-.282,.097*cos(a),.484);ell('#ffc959',.21,.068,.212,.21*cos(a),.489,.243*sin(a));});
        if(id===91)arch('#451724',.981,.069,.971,.501);
        if(id===97)seeds('#a76238',51,.419,.498,.031);
      }
      break;
    }
    case 98:case 99:case 100:case 101:{
      if(id===99){prism('#ffebac',[[-.46,.432],[.433,-.458],[.486,.426]],.866,-.049,.041);prism('#bd6125',[[-.46,.432],[.433,-.458],[.486,.426]],.121,.445,.038);break;}
      if(id===101){dome('#ffe4a2');tube(ivory,.036,[[-.26,.277,0],[-.08,.359,.024],[.057,.344,-.03],[.246,.269,.055]]);break;}
      stagger(id===98?'#ffc742':'#ffe080',id===98?'#854018':'#cb6b18');
      if(id===98)arch('#ae5b25',.98,.093,.985,-.48,.03);
      if(id===100)ell('#e29932',.977,.185,.943,0,.468,0);
      loop(37,()=>{const r=.011+rnd()*.034;ell('#d19536',r,r,.016,.828*rnd()-.414,.639*rnd()-.333,.498,7);});break;
    }
    case 102:grain(revolve('#ceb088',1,.976,0,7,.054),.2);loop(3,i=>ring('#ad8155',.452+.014*i,.013,-.267+.149*i));break;
    case 103:case 104:grain(log('#e1be91',.462),.27);for(const s of [-1,1])cyl(ivory,.396,.021,.497*s,0,0).rotation.z=pi/2;
      loop(28,(i,a)=>ell('#694022',.035,.049,.037,rnd()*.879-.441,.452*cos(a),.449*sin(a),7));break;
    case 105:case 106:{
      const poly=[[-.471,.43],[-.277,-.391],[.363,-.47],[.475,.453]];
      prism(id===105?'#f6a21c':wet('#dbe997',.92),poly,.836,.047,.053);
      prism(id===105?'#40561e':'#7fa442',poly,.147,-.421,.041);herb(.507);break;
    }
    case 107:grain(warp(log(wet('#45244e')),(x,y,z)=>[x*(1-.29*y),y,z*(1-.29*y)]),.3);
      loop(8,i=>tube('#885278',.013,loop(13,j=>{const a=j*.203-.97;return [(i-3.5)*.094+.089*a,.451*cos(a),.451*sin(a)]})));
      cyl(green,.312,.108,-.479,0,0,.226).rotation.z=pi/2;break;
    case 108:{
      const avocado=(c,w,y,h)=>warp(ell(c,w,h,w,0,y,0),(x,y,z)=>[x,y,z*(.86-.452*x)]);
      avocado('#344a1c',1,-.07,.76);avocado('#a9ca46',.977,.181,.332);avocado('#ebdf76',.814,.263,.203);
      ell(wet('#97451c'),.388,.429,.416,-.14,.351,0);break;
    }
    case 109:
      box('#ffce38',1,.912,.956,0,0,0,.216);
      for(const x of [-.502,.502])tube('#c67819',.02,loop(61,i=>[x,.391*i/60*sin(i*.244),.413*i/60*cos(i*.244)]));
      loop(4,i=>box('#e89729',.021,.041,.651,(i-1.5)*.203,.446,0,.014).rotation.y=.17);break;
    case 110:case 111:
      warp(revolve(wet(id===111?'#f8ebc6':milk,id===111?.53:.973),1,.411,-.19,5,.066),(x,y,z)=>[x+.09*z*z,y,z]);
      ell(wet(id===111?'#ff9911':'#efa928'),.477,.598,.481,.06,.083,.021);
      if(id===110)ell(wet(milk,.78),.53,.286,.452,.008,.031,.041);break;
    case 112:
      grain(box('#9f4543',.982,.954,.95,0,0,0,.152),.39);loop(43,(i,a)=>{
        let x=rnd()*.729-.36,z=rnd()*.704-.35;
        tube(i%2?'#cd7460':'#692922',.018,[[x-.076,.46,z],[x,.48+.05*rnd(),z-.09],[x+.09,.466,z+.064]]);
      });break;
    case 114:case 115:
      loop(5,i=>arch(i%2?ivory:id===114?wet('#8d3915'):'#f8d4b3',1-.043*cos(i),.227,1,(i-2)*.188,.069));
      if(id===114)herb(.522);break;
    case 116:
      revolve(wet('#11cfa9',.76),1,1,0,6,.017);
      loop(17,(_,a)=>{const r=.342*rnd();ell(wet('#c3fff9',.84),.055,.06,.057,r*cos(a),.305-r-.34*rnd(),r*sin(a));});
      for(const s of [-1,1]){ell(ink,.075,.102,.052,s*.148,-.018,.421);ell(milk,.022,.031,.021,s*.149-.012,-.002,.444);}
      tube(ink,.017,[[-.071,-.093,.465],[0,-.13,.474],[.071,-.093,.465]]);break;
    case 117:
      box(wet('#8feaff',.54),1,1,1,0,0,0,.139);
      loop(19,()=>{const r=.02+.08*rnd();ell(milk,r,r,r,rnd()*.62-.31,rnd()*.64-.32,rnd()*.65-.33);});
      tube('#f3feff',.009,[[-.47,.182,.41],[-.22,.02,.15],[-.14,-.207,.036],[.056,-.305,-.15]]);break;
    case 118:grain(box('#eabc7c',1,1,1,0,0,0,.041));
      loop(7,i=>tube('#b3793a',.008,loop(18,j=>[j/18-.476,.501,(i-3)*.121+.051*sin(j*.36+i)])));
      loop(4,i=>ring('#af6931',.09+i*.092,.011,0,-.503).rotation.y=pi/2);break;
    case 119:case 167:case 170:
      revolve(metal(id===170?'#dba23e':'#8795a6'));
      for(const s of [-1,1])ring(metal('#d2deea'),.391,.016,.499*s);
      if(id===170){ring('#fff1ba',.243,.021,.516);disc('#fdd673',.151,.515,.036);}else glyphs('FE',milk,.504,.476,.264);break;
    case 120:case 163:case 164:case 166:
      grain(revolve(p.color||'#e53945'),id===164?.35:.075);
      if(id===164){seeds('#b47c36',23,.383,.501,.035);loop(19,(i,a)=>ell('#ad6a2b',.053,.081,.068,.493*cos(a),.371*sin(i*5),.493*sin(a),8));}
      else if(id===166)glyphs('PTFE',ink,.504,.648,.22);
      else loop(3,i=>ring(id===120?'#7c1926':'#92afae',.496,.017,(i-1)*.22));break;
    case 121:box('#dfdcd7',1,1,1,0,0,0,.061);
      for(const x of [-.31,.03,.24])tube('#9c9ca7',.011,loop(20,i=>[x+.062*sin(i*.67)+i*.005,.502,.454-i*.048]));break;
    case 122:
      grain(revolve('#c36e23',1,.973),.22);ell(wet('#762711'),.81,.302,.769,0,.309,0);
      tube(ivory,.021,loop(90,i=>{let x=.27*sin(.363*i),z=(i-45)*.0059;return [x,.464-.55*(x*x+z*z),z]}));
      seeds(green,21,.287,r=>.48-.572*r*r,.025);break;
    case 123:case 124:case 125:case 126:case 127:case 128:case 129:case 130:{
      const colors=['#96bd48','#67af41','#ff8917','#eb3822','#ff9c99','#cf1729','#80ac34','#e7a346'];
      const plant=id===126||id===125||id===129;
      grain(revolve(wet(colors[id-123]),1,1,0,id===125?10:plant?6:3,.029),.117);
      const skin=(a,r,y)=>[r*cos(a),y,r*sin(a)];
      if(id===123||id===124)loop(id===123?14:10,(i,a)=>{
        const arc=profile.slice(0,-1).map(([s,r])=>skin(a+.073*sin(16*s+i),r*.499,s-.5));
        tube(id===124?'#155729':'#e6df94',id===124?.043:.011,arc);
      });
      if(id===123){
        for(const [y,r] of profile.slice(1,-2))ripple('#f6eba1',y-.5,r*.5,11,.008,.009);
        post(green,.037,[0,.42,0],[0,.64,0]);post(green,.027,[-.175,.637,0],[.177,.637,0]);
      }
      if(id===125||id===126){herb(.474,0,0,id===125?4:6);post(green,.041,[0,.47,0],[.025,.594,0],.019);}
      if(id===127){for(const s of [-1,1])ell('#fda39a',.67,.935,.912,.165*s,.005,0);leafAt(green,.175,.491,-.034,.24,.43);}
      if(id===128)stem(.42);
      if(id===129)loop(8,(i,a)=>{
        const b=ell(i%2?'#b3d54e':'#7bb03e',.595,.93,.325,.313*sin(a),.02,.313*cos(a));b.rotation.y=a;b.rotateX(-.13);
        tube('#e3e9a6',.021,loop(11,j=>{const y=j/10-.5,r=.48*sqrt(1-3.81*y*y);return [r*sin(a),y,r*cos(a)]}));
      });
      if(id===130){
        cyl('#d09442',.205,.225,0,.497,0,.045);
        loop(11,(i,a)=>tube('#fae0a0',.014,profile.slice(0,-1).map(([s,r])=>skin(a+.178*s,r*.498,s-.5))));
        loop(8,(i,a)=>post('#8e5729',.017,[0,-.45,0],[.123*cos(a),-.568,.123*sin(a)],.002));
      }
      break;
    }
    case 134:case 135:case 136:case 137:case 138:case 139:case 140:case 141:case 142:case 143:case 144:case 145:case 162:{
      const c={134:milk,135:'#df6716',136:'#fff9da',137:'#cce617',138:'#fffefa',139:ivory,140:'#fff3dc',141:'#19202b',142:wet('#8dd8fd',.37),143:metal('#738898'),144:'#1474bd',145:'#bcb8ad',162:'#ee3264'}[id];
      const m=revolve(c);
      const sph=(a,t,r=.503)=>[sin(a)*cos(t)*r,sin(t)*r,cos(a)*cos(t)*r];
      const seam=(col,t,r=.009)=>tube(col,r,loop(90,(_,a)=>sph(a,t(a))),true);
      if(id===134){
        // A truncated icosahedron. Each pentagon has five distinct connecting seams.
        const ico=new T.IcosahedronGeometry(.5,0).attributes.position,verts=[];
        for(let i=0;i<ico.count;i++){
          const v=V().fromBufferAttribute(ico,i);
          if(!verts.some(a=>a.distanceTo(v)<.01))verts.push(v);
        }
        for(const v of verts){
          const near=verts.filter(a=>a!==v&&a.distanceTo(v)<.58);
          const a=near[0].clone().sub(v).projectOnPlane(v.clone().normalize()).normalize(),b=v.clone().cross(a).normalize();
          near.sort((q,r)=>Math.atan2(q.dot(b),q.dot(a))-Math.atan2(r.dot(b),r.dot(a)));
          const pts=near.map(q=>v.clone().lerp(q,1/3).setLength(.507));
          const arr=[];
          for(const [i,u] of pts.entries()){
            const w=pts[(i+1)%5];
            const sample=(s,t)=>v.clone().lerp(u.clone().lerp(w,t),s).setLength(.509).toArray();
            for(let r=0;r<5;r++)for(let q=0;q<4;q++){
              const a=sample(r/5,q/4),b=sample((r+1)/5,q/4),c=sample((r+1)/5,(q+1)/4),d=sample(r/5,(q+1)/4);
              arr.push(...a,...b,...c,...a,...c,...d);
            }
            if(verts.indexOf(v)<verts.indexOf(near[i]))tube(ink,.006,[u.toArray(),u.clone().lerp(near[i],.25).setLength(.504).toArray(),near[i].clone().lerp(v,1/3).setLength(.507).toArray()]);
          }
          const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));geo.computeVertexNormals();
          const panel=part(geo,ink);panel.material.side=T.DoubleSide;
          tube(ink,.012,pts.map(v=>v.toArray()),true);
        }
      }
      if(id===135){
        grain(m,.18);seam(ink,()=>0,.012);ring(ink,.5,.012).rotation.x=0;
        for(const s of [-1,1])seam(ink,a=>s*(.59+.37*cos(a*2)),.012);
      }
      if(id===136||id===137){
        const path=a=>.81*sin(a*2);
        seam(id===136?'#ab332b':milk,path,id===136?.007:.023);
        if(id===136)loop(53,(i,a)=>post(red,.0052,sph(a-.021,path(a)-.046,.506),sph(a+.021,path(a)+.046,.506),.005,6));
      }
      if(id===138){
        loop(168,i=>{
          const v=V(...sph(2.4*i,Math.asin((i+.5)/84-1),.499));
          const dot=ell('#c0ccda',.074,.012,.074,...v.toArray(),7);
          dot.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());
        });
      }
      if(id===139||id===162){
        for(const s of [-1,0,1])seam(id===139?s===0?'#044f92':gold:s===0?milk:'#35d6e3',a=>s*.366+.165*sin(3*a),.039);
      }
      if(id===140){seam('#e6d9bd',()=>0,.004);ring('#e49421',.086,.008,.497);}
      if(id===141){
        for(const s of [-1,1]){
          const f=ell('#fffeef',.393,.393,.044,0,.09,s*.48);
          f.rotation.x=-s*.194;
          for(const y of [.052,.126])ring('#10182a',.045,.014,y,0,s*(y===.052?.507:.497)).rotation.x=0;
        }
      }
      if(id===142)for(const s of [-1,1])tube(s===1?'#0e90ec':'#ffc73a',.073,loop(35,i=>[s*.159*cos(.126*i),i*.021-.357,s*.161*sin(.126*i)]));
      if(id===143){
        // Individual reflective mirror facets in latitude bands.
        const parts=[[],[],[],[]];
        loop(13,i=>{
          const lat=pi*((i+.5)/13-.5),n=Math.max(4,Math.round(26*cos(lat)));
          loop(n,(j,a)=>{
            const q=(u,v)=>sph(a+u*tau/n,lat+v*pi/13,.516);
            const [A,B,C,D]=[q(-.46,-.46),q(.46,-.46),q(.46,.46),q(-.46,.46)];
            parts[Math.floor(rnd()*4)].push(...A,...B,...C,...C,...D,...A);
          });
        });
        parts.forEach((arr,i)=>{const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));geo.computeVertexNormals();part(geo,metal(['#60b4e8','#ff9fc1','#d9faec','#959ae6'][i]));});
      }
      if(id===144){
        // Triangulate relief patches along spherical meridians.
        for(const [i,[a,t,w,h]] of [[-.16,.184,.349,.55],[.38,.748,1.021,.346],[.788,.383,.5,.289],[-1.96,.749,.579,.46],[-1.54,-.219,.241,.584],[1.93,-.509,.33,.225],[-1.211,1.133,.234,.241]].entries()){
          const pts=[],n=42;
          const pt=(j,r)=>{let u=j*tau/n,f=r*(1+.134*cos(u*4+i)+.119*sin(u*7-i)+.07*sin(17*u));return sph(a+w*cos(u)*f,t+h*sin(u)*f,.507);};
          loop(n,j=>{for(let s=0;s<6;s++)pts.push(...pt(j,s/6),...pt(j,(s+1)/6),...pt(j+1,(s+1)/6),...pt(j,s/6),...pt(j+1,(s+1)/6),...pt(j+1,s/6))});
          const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(pts,3));e.computeVertexNormals();part(e,i===6?milk:i%2?'#8dbe43':'#6fb348').material.side=T.DoubleSide;
        }
        for(const s of [-1,1])ell(milk,.377,.113,.377,0,s*.455,0);
      }
      if(id===145){
        grain(m,.35);loop(21,i=>{
          const v=V(...sph(i*2.4,Math.asin((i-10)/11),.491));
          const r=.027+.074*rnd(),a=ring('#928e83',r,.013,v.y,v.x,v.z);
          a.quaternion.setFromUnitVectors(V(0,0,1),v.normalize());
          const pit=ell('#88877d',r*1.896,.016,r*1.896,...v.clone().multiplyScalar(.495).toArray(),14);
          pit.quaternion.setFromUnitVectors(V(0,1,0),v);
        });
      }
      break;
    }
    case 146:{
      const body=revolve('#df452c',.703,.75,.134,4,.019);
      loop(8,(i,a)=>{
        const xyz=(r,y)=>[r*cos(a),y,r*sin(a)];
        const tip=xyz(.451,-.351);
        tube('#ce3b1e',.091,[xyz(.146,-.035),xyz(.216,-.211),xyz(.292,-.376),xyz(.391,-.421),tip]);
        ell('#ffaf7d',.174,.104,.178,...tip);
      });
      for(const s of [-1,1])ell(ink,.057,.082,.054,.119*s,.139,.304);
      tube('#faad75',.015,[[-.063,.067,.34],[0,.04,.347],[.063,.067,.34]]);
      break;
    }
    case 147:
      loop(9,(i,a)=>{
        let t=i*.043;
        const m=ell(i%2?'#91c549':'#bdd961',.683,.485,.508,.154,.21*cos(a),.302*sin(a));
        m.rotation.x=a;
        post(ivory,.086,[-.453,.144*cos(a),.156*sin(a)],[.337,.357*cos(a),.471*sin(a)],.027);
      });break;
    case 0:case 148:case 149:case 150:case 151:case 157:case 158:case 159:{
      const c=id===0?side?'#e03943':'#0876df':p.color;
      const block=box(id===158?wet('#8aeeff',.58):id===157?'#d4b092':milk,1,.942,.946,0,0,0,.093);
      if(id===157)grain(block,.42);
      box(c,.634,1,1,-.042,0,0,.049);
      for(const s of [-1,1]){
        box(milk,.014,1.009,1.009,-.042+s*.274,0,0,.006);
        box('#aaddff',.386,.07,.021,-.042,.027,s*.495,.008);
      }
      glyphs(({0:'SODA',149:'BIG',159:'CORE',157:'SAND',158:'ICE'})[id]||'ERASE',milk,.507,.464,.374,-.043);
      if(id===159){disc(metal('#535c75'),.103,.479,.028,.369);ring('#d3aa4e',.084,.012,.495,.369);}
      break;
    }
    case 152:case 153:case 154:case 155:case 156:case 160:case 161:{
      if(id===152){revolve(ivory);disc(p.color,.419,.505);ring(milk,.37,.008,.524);}
      else for(const poly of p.hulls){
        const xy=poly.map(([x,z])=>[(x+p.cx)/(p.hx*2),(z+p.cy)/(p.hy*2)]);
        prism(ivory,xy,.913,0,.013);prism(p.color,xy,.753,.029,.022);prism(p.color,xy.map(([x,z])=>[x*.92,z*.92]),.044,.471,.01);
      }
      if(id===155){box(milk,.143,.023,.73,-.314,.513,0);box(milk,.767,.023,.123,0,.514,.326);}
      else glyphs('ERA',milk,.53,id===153?.34:.492,.218,0,id===153?.167:0);
      break;
    }
    case 165:box('#20304a',1,.9,1);loop(7,i=>box('#364965',.081,.096,.94,(i-3)*.134,.467,0,.024));break;
    case 168:
      prism(metal('#96a8b6'),loop(6,(_,a)=>[.479*cos(a),.547*sin(a)]),.941,0,.027,.238);
      loop(6,i=>ring(metal('#5a6978'),.237,.016,(i-2.5)*.149));break;
    case 169:case 171:case 172:
      box(metal(p.color),1,.991,1,0,0,0,.055);
      if(id===172){box(metal('#1f3240'),.33,1.022,1.021,-.289,0,0,.049);for(const z of [-.276,.276])disc(metal('#abb0b8'),.067,.52,.035,-.291,z);}
      else glyphs(id===169?'AL':'CU',milk,.502,.414,.235);break;
    case 173:case 174:case 175:{
      const c=id===175?metal('#dba328'):id===174?'#e85f35':p.color;
      const body=new T.Group();root.add(body);g=body;
      if(id===174)g.rotation.x=pi;
      turn(c,[[0,.38],[.401,.38],[.409,.319],[.419,-.47],[.457,-.5],[.465,-.471],[.465,.391],[.446,.476],[.402,.5],[0,.5]],64);
      if(id===175)warp(body.children[0],(x,y,z)=>{let f=1+(1-y)*.052*cos(21*Math.atan2(z,x));return [x*f,y,z*f]});
      else{
        loop(36,(_,a)=>box(c,.025,.751,.027,.463*sin(a),-.039,.463*cos(a),.006).rotation.y=a);
        tube(c,.021,loop(94,i=>[.411*cos(i*.162),-.424+.676*i/94,.411*sin(i*.162)]));
      }
      ring(milk,.352,.009,.501);
      if(id===175)glyphs('8',ivory,.507,.239,.356);
      else glyphs('POP',milk,.501,.518,.214);
      g=root;break;
    }
    case 176:case 177:{
      const glue=id===176;
      log(glue?'#7141a7':'#ffe2a1',.445,.769);
      if(glue){
        log(milk,.454,.441);cyl('#473086',.461,.124,.412,0,0).rotation.z=pi/2;
        cyl('#aac3e5',.327,.209,-.43,0,0).rotation.z=pi/2;
        loop(19,(_,a)=>box('#aa8cd7',.104,.03,.052,.41,.461*cos(a),.461*sin(a),.007).rotation.x=a);
        glyphs('GLUE','#513678',.453,.375,.166);
      }else{
        ring('#f7cf7c',.356,.064,0,-.373).rotation.y=pi/2;
        tube(ink,.023,[[-.366,0,0],[-.452,.029,0],[-.523,.164,.011]]);
        loop(6,(i,a)=>ell('#fff1c4',.21+.119*rnd(),.065,.131,-.259,.43*sin(a),.43*cos(a)).rotation.x=-a);
      }
      break;
    }
    case 178:
      for(const s of [-1,1]){
        box(s<0?'#1576e2':'#ec2b3b',.501,.987,.971,s*.25,0,0,.038);
        glyphs(s<0?'S':'N',milk,.501,.257,.592,.265*s);
        for(const z of [-.491,.491])box(milk,.207,.087,.02,s*.286,0,z,.004);
      }
      box(ivory,.073,1,1,0,0,0,.032);break;
    default:throw Error('Missing model '+id);
  }
  if(!root.children.length)throw Error('No geometry '+id);
  const bounds=new T.Box3().setFromObject(root,true);
  const size=bounds.getSize(V()),offset=bounds.getCenter(V());
  for(const m of root.children)m.position.sub(offset);
  root.scale.set(W/(20*size.x),H/(20*size.y),D/(20*size.z));
  root.updateMatrixWorld(true);
  return root;
 }
 function support(root){
   root.updateMatrixWorld(true);
   const directions=[V(0,-1,0),V(0,1,0)];
   for(const y of [-8,-1,-.05,0,.05,1,8])loop(16,(_,a)=>directions.push(V(cos(a),y,sin(a))));
   const values=directions.map(()=>-Infinity),points=directions.map(()=>V());
   const v=V();
   root.traverse(m=>{
     if(!m.isMesh)return;
     const attr=m.geometry.attributes.position;
     for(let i=0;i<attr.count;i++){
       v.fromBufferAttribute(attr,i).applyMatrix4(m.matrixWorld);
       for(let j=0;j<directions.length;j++){
         const t=v.dot(directions[j]);
         if(t>values[j]){values[j]=t;points[j].copy(v);}
       }
     }
   });
   return new Float32Array(points.flatMap(p=>p.toArray()));
 }
 return {build,support};
})();
