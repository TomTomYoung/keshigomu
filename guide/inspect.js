// Additional view for the standalone roster and the 3D game.
const InspectPlayer=(()=>{
  const T=THREE;
  const number=p=>'K'+String(p.id+1).padStart(3,'0');
  const at=(tag,attrs={},label='')=>{
    const a=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))a.setAttribute(k,v);
    if(label)a.textContent=label;
    return a;
  };
  async function drawing(p){
    const compressed=Uint8Array.from(atob(PlayerSheets[p.id]),c=>c.charCodeAt(0));
    const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
    const [d,annotations]=await new Response(stream).json();
    const svg=at('svg',{viewBox:'0 0 210 148.5',role:'img','aria-label':p.name+'の三面図と断面図','stroke-linejoin':'round','stroke-linecap':'round'});
    svg.append(at('rect',{width:210,height:148.5,fill:'white'}));
    for(const item of [...d.items,...annotations]){
      const layer=d.layers[item.layer];if(!layer.visible||item.k==='dim')continue;
      const pts=item.p, [x,y]=pts[0],color=item.color||layer.color;
      if(item.k==='text'){
        svg.append(at('text',{x,y,fill:color,'font-weight':item.weight||500,'font-size':item.size||2,
          'transform':'rotate('+(item.rotation||0)+' '+x+' '+y+')','text-anchor':item.anchor||'start',
          'paint-order':'stroke fill',stroke:item.halo?'#fff':'none','stroke-width':item.halo||0},item.text));continue;
      }
      const a={fill:item.fill||'none',stroke:color,'stroke-width':(item.width??.38)*d.scale};
      if(layer.dash==='center')a['stroke-dasharray']='2.5 .75 .35 .75';
      if(item.k==='box')svg.append(at('rect',{...a,x,y,width:pts[1][0]-x,height:pts[1][1]-y}));
      else svg.append(at(item.closed?'polygon':'polyline',{...a,points:pts.map(v=>v.join(',')).join(' ')}));
    }
    return {svg,d};
  }
  function save(name,bytes,type){
    const a=document.createElement('a');
    const url=URL.createObjectURL(new Blob([bytes],{type}));a.href=url;a.download=name;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  // Orthographic software path for computers without hardware WebGL.
  function renderCPU(ctx,parts,rot,zoom,radius){
    const n=ctx.canvas.width,m=ctx.canvas.height;
    const k=Math.min(n,m)*zoom/(radius*2.15*20);
    const image=ctx.createImageData(n,m),buf=new Float32Array(n*m).fill(-Infinity);
    const r=new T.Matrix4().makeRotationFromEuler(rot).elements;
    for(const {positions:p,ix,material:mat,normal,colors} of parts){
      const color=mat.color.clone().convertLinearToSRGB().toArray();
      const v=[];
      for(let i=0;i<p.length;i+=3){
        const x=p[i],y=p[i+1],z=p[i+2];
        const nx=normal[i],ny=normal[i+1],nz=normal[i+2];
        let light=.68+(nx*r[1]+ny*r[5]+nz*r[9])*.32+(nx*r[2]+ny*r[6]+nz*r[10])*.24-(nx*r[0]+ny*r[4]+nz*r[8])*.16;
        v.push([n*.5+k*(x*r[0]+y*r[4]+z*r[8]),m*.5-k*(x*r[1]+y*r[5]+z*r[9]),x*r[2]+y*r[6]+z*r[10],light*(colors?colors[i]:1)]);
      }
      for(let j=0;j<ix.length;j+=3){
        const [x,y,z,l]=v[ix[j]],[a,b,c,d]=v[ix[j+1]],[e,f,g,h]=v[ix[j+2]];
        const dx=a-x,dy=b-y,ex=e-x,ey=f-y,det=dx*ey-ex*dy;
        if(Math.abs(det)<.001)continue;
        const X=Math.min(n-1,Math.ceil(Math.max(x,a,e))),Y=Math.min(m-1,Math.ceil(Math.max(y,b,f)));
        const x0=Math.max(0,Math.floor(Math.min(x,a,e))),y0=Math.max(0,Math.floor(Math.min(y,b,f)));
        for(let u=y0;u<=Y;u++)for(let t=x0;t<=X;t++){
          const A=((t-x)*ey-(u-y)*ex)/det,B=((u-y)*dx-(t-x)*dy)/det;
          if(A<0||B<0||A+B>1)continue;
          const index=u*n+t,V=z+(c-z)*A+(g-z)*B;
          if(buf[index]>=V)continue;
          buf[index]=V;const s=(l+(d-l)*A+(h-l)*B)*255;
          for(let q=0;q<3;q++)image.data[index*4+q]=s*color[q];
          image.data[index*4+3]=255;
        }
      }
    }
    ctx.putImageData(image,0,0);
  }
  function open(host,selected,ids,done){
    const panel=document.createElement('dialog');
    panel.className='inspector';panel.setAttribute('aria-label','選手の立体と図面');
    panel.innerHTML=`<div class="studio">
      <div class="row header"><strong></strong><button data-key="close" aria-label="立体表示を閉じる">閉じる ×</button></div>
      <div class="modes"><button data-key="model">3Dモデル</button><button data-key="sheet">AltSpice 図面</button></div>
      <div class="workbench"><canvas aria-label="ドラッグで立体を回転" tabindex="0"></canvas><div class="sheet" hidden></div></div>
      <div class="orient"><button data-key="default">斜め</button><button data-key="front">正面</button><button data-key="top">真上</button><button data-key="right">右側面</button><button data-key="under">裏側</button></div>
      <div class="specs"></div>
      <div class="io"><button data-key="prev" aria-label="前の選手">‹</button>
      <button data-key="glb">GLBを保存</button><button data-key="cad">図面JSONを保存</button>
      <button data-key="next" aria-label="次の選手">›</button></div>
    </div>`;
    host.append(panel);
    const $=s=>panel.querySelector(s),canvas=$('canvas'),sheet=$('.sheet');
    let id=selected,model=null,mode='model',parts,data,zoom=1,drag=null,frame=0,rev=0;
    if(!ids.includes(id))ids=[id,...ids];
    const camera=new T.OrthographicCamera(-1,1,1,-1,.01,60),scene=new T.Scene(),pivot=new T.Group();
    const light=new T.DirectionalLight('#fff1d8',2.32);light.position.set(-5,9,6);
    const fill=new T.DirectionalLight('#e2f7ff',1.2);fill.position.set(6,4,-5);
    scene.add(pivot,new T.HemisphereLight('#fffaff','#d6dcff',1.67),light,fill);
    camera.position.set(0,0,12);
    let renderer,ctx;
    const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true});
    if(gl)renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    else ctx=canvas.getContext('2d');
    function redraw(){
      if(frame||mode!=='model')return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        const w=canvas.clientWidth,h=canvas.clientHeight;
        if(!h||!w||!model)return;
        const scale=Math.min(devicePixelRatio||1,2,renderer?2:820/Math.max(w,h));
        const dim=(Roster.list[id].section||Sections[id]).slice(0,3);
        const radius=Math.hypot(...dim)*.5/20,sz=radius*1.075/zoom;
        if(renderer){
          const sw=sz*Math.max(1,w/h),sh=sz*Math.max(1,h/w);
          Object.assign(camera,{left:-sw,right:sw,top:sh,bottom:-sh});
          camera.updateProjectionMatrix();
          if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale))renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);
          renderer.render(scene,camera);
        }else{
          canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
          renderCPU(ctx,parts,pivot.rotation,zoom,radius);
        }
      });
    }
    const face={default:[.51,.53],top:[Math.PI/2,0],front:[0,0],right:[0,-Math.PI/2],under:[-Math.PI/2,0]};
    function turn(k){
      pivot.rotation.set(...face[k],0,'XYZ');zoom=1;redraw();
      for(const a of panel.querySelectorAll('.orient button'))a.setAttribute('aria-pressed',a.dataset.key===k);
    }
    function dispose(){
      if(!model)return;
      model.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
      pivot.remove(model);model=null;
    }
    function show(){
      canvas.hidden=mode==='sheet';sheet.hidden=mode==='model';$('.orient').hidden=canvas.hidden;
      for(const a of panel.querySelectorAll('.modes button'))a.setAttribute('aria-pressed',a.dataset.key===mode);
      const [w,h,d]=(Roster.list[id].section||Sections[id]);
      $('.specs').textContent=`幅 ${w} × 高さ ${h} × 奥行 ${d} mm　｜　${mode==='model'?'ドラッグで回転':'図面を押すと拡大・縮小'}`;
      redraw();
    }
    async function load(next){
      dispose();id=next;
      const p=Roster.list[id],ticket=++rev;
      $('.header strong').textContent=number(p)+'　'+p.name;
      if(p.sushi)mode='model';
      for(const key of ['cad','sheet'])panel.querySelector('[data-key='+key+']').hidden=!!p.sushi;
      model=PlayerSolids.build(p);parts=PlayerGLB.extract(model);pivot.add(model);
      turn('default');sheet.classList.remove('enlarged');data=null;
      sheet.textContent='図面を読み込み中…';show();
      const cad=$('[data-key=cad]');cad.disabled=true;
      if(p.sushi)return;
      try{
        const info=await drawing(p);
        if(rev!==ticket)return;
        data=info.d;sheet.replaceChildren(info.svg);cad.disabled=false;
      }catch{
        if(rev===ticket)sheet.textContent='図面の展開には DecompressionStream 対応のブラウザが必要です。';
      }
    }
    const move=n=>load(ids[(ids.indexOf(id)+n+ids.length)%ids.length]);
    if(ids.length<2)for(const k of ['prev','next'])$(`[data-key=${k}]`).disabled=true;
    panel.onclick=e=>{
      const k=e.target.closest('button')?.dataset.key,p=Roster.list[id];
      if(k==='close')panel.close();
      else if(k==='prev'||k==='next')move(k==='next'?1:-1);
      else if(k==='glb')save(number(p)+'.glb',PlayerGLB.glb(p,parts),'model/gltf-binary');
      else if(k==='cad'&&data)save(number(p)+'.json',JSON.stringify(data),'application/json');
      else if(k==='sheet'||k==='model'){mode=k;show();}
      else if(face[k])turn(k);
    };
    sheet.onclick=()=>sheet.classList.toggle('enlarged');
    canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
    canvas.onpointermove=e=>{
      if(!drag)return;
      pivot.rotation.y+=(e.clientX-drag[0])*.013;
      pivot.rotation.x+=(e.clientY-drag[1])*.013;
      drag=[e.clientX,e.clientY];
      for(const a of panel.querySelectorAll('.orient button'))a.setAttribute('aria-pressed',false);
      redraw();
    };
    canvas.onpointerup=canvas.onlostpointercapture=()=>{drag=null;};
    canvas.onwheel=e=>{e.preventDefault();zoom=Math.min(2.7,Math.max(.62,zoom*Math.exp(-e.deltaY*.001)));redraw();};
    panel.onkeydown=e=>{
      e.stopPropagation();
      if(e.key==='ArrowRight'||e.key==='ArrowLeft')move(e.key==='ArrowRight'?1:-1);
    };
    const ro=new ResizeObserver(redraw);ro.observe(canvas);
    panel.onclose=()=>{
      rev++;ro.disconnect();cancelAnimationFrame(frame);dispose();
      renderer?.dispose();renderer?.forceContextLoss();
      panel.remove();done(id);
    };
    panel.showModal();load(id);
  }
  return {open};
})();
