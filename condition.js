// Keep the risk visible while aiming, before pointer-up commits the action.
const Condition=(()=>{
  const box=document.getElementById('condition');
  box.innerHTML='<b></b><span></span><span></span><strong></strong><button id="rest" type="button" title="この手を休んで指を34回復">指を休める</button>';
  const [sideLabel,finger,body,warning,rest]=box.children;
  function show(side,hand,loss,next,canRest,key,out){
    const set=(el,s)=>{if(el.textContent!==s)el.textContent=s;};
    const arrow=(n,k)=>n===k?n:n+'→'+k;
    const h=next?.hand||hand;
    const d=next?.damage??loss;
    const turns=Damage.turns(h);
    const stopping=Damage.retired(d);
    const message=stopping?'リタイア':turns?(next&&!hand.locked?'次の'+turns+'手は指で打てません':'回復まで '+turns+'手'):
      Damage.items.includes(key)?'指負担なし':hand.locked&&next?'回復完了':next&&d>loss?'ひび割れ':'';
    box.hidden=out&&!stopping;
    set(sideLabel,side?'赤':'青');
    sideLabel.style.background=side?'#ce3b35':'#1065c7';
    set(finger,'指ダメージ '+arrow(hand.pain,h.pain));
    set(body,'破損 '+arrow(Damage.percent(loss),Damage.percent(d))+'%');
    set(warning,message);
    finger.classList.toggle('risk',!!turns);
    body.classList.toggle('risk',stopping);
    warning.classList.toggle('risk',stopping||!!turns);
    rest.hidden=!canRest||!hand.pain||!!next;
  }
  return {show};
})();
