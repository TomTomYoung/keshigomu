// Desk coordinates stay unchanged when the view moves or rotates.
const Camera=(()=>{
  const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const overview=$('overview'),mini=overview.getContext('2d');
  let v,stage,focus,zoom=1,cx,cy,manual=false,drag,last='',api;
  function target(){
    const p=api.selected();
    return p?api.point(p.x,p.y):{x:v.w*.5,y:v.h*.5};
  }
  function setPan(on){
    manual=on;if(v)v.pan=on;drag=null;
    $('pan').setAttribute('aria-pressed',String(on));
    $('pan').textContent=on?'弾く':'移動';
    $('pan').title=on?'駒を弾く操作に戻る':'盤面をドラッグして見回す';
  }
  function layout(view,s,reset){
    v=view;stage=s;
    if(reset){zoom=1;setPan(false);}
    focus=clamp(Math.max(2,s.factor||1),2,16);
    $('changeBoard').textContent='盤面 '+(s.factor||1)+'倍 ▾';
    $('changeBoard').title=s.name+'　'+s.w+' × '+s.h+'　広さを変更';
    last='';
    center();
  }
  function set(x,y,level=zoom){
    zoom=clamp(level,1,Math.max(4,focus*1.6));
    if(zoom<1.01){zoom=1;setPan(false);}
    const hw=v.w/zoom/2,hh=v.h/zoom/2;
    cx=clamp(x,hw,v.w-hw);cy=clamp(y,hh,v.h-hh);
    v.s=v.fit*zoom;v.zoom=zoom;
    v.x=v.box.x+v.box.w/2-cx*v.s;v.y=v.box.y+v.box.h/2-cy*v.s;
    v.pull=clamp(v.fit*Math.max(1,stage.factor||1)*155,v.width<610?73:101,v.width<610?110:186);
    const stamp=[Math.round(v.x*2),Math.round(v.y*2),zoom].join('/');
    if(stamp===last)return;
    last=stamp;
    $('zoomOut').disabled=zoom<=1;
    $('zoomIn').disabled=zoom>=Math.max(4,focus*1.6);
    $('focusView').textContent=zoom>1?'全体':'手元';
    $('focusView').title='表示 '+zoom.toFixed(1)+'倍　全体と手元を切り替える';
    Art.frame($('room'),v,stage);
  }
  function center(){
    if(!v)return;
    const p=target();set(p.x,p.y);
  }
  function turn(){
    if(!v)return;
    setPan(false);center();
  }
  function follow(p,dt){
    if(!v||zoom===1||manual||drag||!p)return;
    const dest=api.point(p.x,p.y),f=1-Math.exp(-17*dt);
    set(cx+(dest.x-cx)*f,cy+(dest.y-cy)*f);
  }
  function zoomTo(f){
    if(!v||api.locked())return;
    api.cancel();const at=zoom===1?target():{x:cx,y:cy};set(at.x,at.y,f);
  }
  function init(controls){
    api=controls;
    $('zoomIn').onclick=()=>zoomTo(zoom*1.6);
    $('zoomOut').onclick=()=>zoomTo(zoom/1.6);
    $('focusView').onclick=()=>zoomTo(zoom>1?1:focus);
    $('pan').onclick=()=>{
      if(api.locked())return;
      api.cancel();if(zoom===1)zoomTo(focus);
      setPan(!manual);
    };
    const field=$('field');
    field.addEventListener('wheel',e=>{
      if(e.ctrlKey||api.locked())return;
      e.preventDefault();
      zoomTo(zoom*(e.deltaY<0?1.22:1/1.22));
    },{passive:false});
    function locate(e){
      if(api.locked())return;
      const box=overview.getBoundingClientRect();
      set((e.clientX-box.x)/box.width*v.w,(e.clientY-box.y)/box.height*v.h,zoom===1?focus:zoom);
    }
    overview.onpointerdown=e=>{
      if(api.locked())return;
      e.preventDefault();api.cancel();overview.setPointerCapture(e.pointerId);locate(e);
    };
    overview.onpointermove=e=>{if(overview.hasPointerCapture(e.pointerId))locate(e);};
    field.addEventListener('pointerdown',e=>{
      if(!(manual||e.button===2||e.shiftKey)||api.locked()||drag)return;
      e.stopImmediatePropagation();e.preventDefault();api.cancel();
      if(zoom===1)zoomTo(focus);
      field.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx,cy};
    },true);
    field.addEventListener('pointermove',e=>{
      if(drag&&drag.id===e.pointerId)set(drag.cx-(e.clientX-drag.x)/v.s,drag.cy-(e.clientY-drag.y)/v.s);
    });
    for(const event of ['pointercancel','lostpointercapture','pointerup'])field.addEventListener(event,e=>{
      if(drag?.id===e.pointerId)drag=null;
    });
    document.addEventListener('keydown',e=>{
      if($('panel').open||e.ctrlKey||e.altKey||e.metaKey||api.locked())return;
      if(e.key==='Escape')setPan(false);
      if(e.key==='0')zoomTo(1);
      if(e.key==='+'||e.key==='=')zoomTo(zoom*1.6);
      if(e.key==='-')zoomTo(zoom/1.6);
    });
  }
  function map(pair,selected){
    const w=overview.width,h=overview.height;
    mini.fillStyle='#edc78d';mini.fillRect(0,0,w,h);
    function pt(x,y){const p=api.point(x,y);return [p.x/v.w*w,p.y/v.h*h];}
    for(const z of stage.zones.concat(api.pools())){
      if(z.type==='oil'&&!z.fuel)continue;
      const [x,y]=pt(z.x,z.y);
      mini.fillStyle={glue:'#9553c8',water:'#36add4',sand:'#bb7c21',fire:'#e15929',magnet:'#b44a8f',oil:z.lit?'#ec4b23':'#48374e'}[z.type];
      mini.beginPath();mini.arc(x,y,Math.max(1.6,z.rx*w/v.w),0,Math.PI*2);mini.fill();
    }
    mini.fillStyle='#513719';
    for(const b of api.blocks().concat(stage.holes)){
      const [x,y]=pt(b.x,b.y);mini.fillRect(x-1,y-1,2.5,2.5);
    }
    if(zoom>1){
      mini.fillStyle='#132a4359';mini.fillRect(0,0,w,h);
      const x=(cx/v.w-.5/zoom)*w,y=(cy/v.h-.5/zoom)*h;
      mini.fillStyle='#fff7d67a';mini.fillRect(x,y,w/zoom,h/zoom);
      mini.lineWidth=3;mini.strokeStyle='#fff';mini.strokeRect(x,y,w/zoom,h/zoom);
    }
    pair.forEach((p,i)=>{
      if(p.out)return;
      const [x,y]=pt(p.x,p.y);
      mini.fillStyle=p.side?'#ed352a':'#0066de';mini.beginPath();mini.arc(x,y,i===selected?7:5,0,Math.PI*2);mini.fill();
      mini.strokeStyle=i===selected?'#fff':'#30383c';mini.lineWidth=i===selected?3:1;mini.stroke();
    });
  }
  function markers(c,pair,selected){
    map(pair,selected);
    const {box}=v;
    for(const [i,p] of pair.entries()){
      if(p.out)continue;
      const pt=api.point(p.x,p.y),x=v.x+pt.x*v.s,y=v.y+pt.y*v.s;
      const px=clamp(x,box.x+12,box.x+box.w-12),py=clamp(y,box.y+12,box.y+box.h-12);
      const off=zoom>1&&(x<box.x||y<box.y||x>box.x+box.w||y>box.y+box.h);
      if(!off&&v.s*100>=22)continue;
      c.save();c.setTransform(v.dpr,0,0,v.dpr,0,0);
      c.translate(off?px:x,off?py:y);
      c.strokeStyle='white';c.lineWidth=2;c.fillStyle=p.side?'#e23029':'#056bda';
      if(off){
        c.rotate(Math.atan2(y-py,x-px));
        c.beginPath();c.moveTo(10,0);c.lineTo(-7,9);c.lineTo(-7,-9);c.closePath();c.fill();c.stroke();
      }else{
        const r=Math.max(i===selected?10:8,v.s*63+2);
        c.beginPath();c.arc(0,0,r,0,Math.PI*2);
        c.lineWidth=4;c.stroke();c.lineWidth=2.6;c.strokeStyle=c.fillStyle;c.stroke();
      }
      c.restore();
    }
  }
  return {init,layout,turn,center,follow,markers,aim:()=>setPan(false)};
})();
