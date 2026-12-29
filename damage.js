// The two solvers use different units. Input power, structural damage and
// recovery are shared and independent of frame rate, board size and zoom.
const Damage=(()=>{
  'use strict';
  const items=['pen','ruler','tape','oil','carve','bolt'];
  const direct=key=>!items.includes(key)&&key!=='rest'&&key!=='stick';
  const hitsBody=key=>direct(key)||key==='pen';
  const hands=()=>[{pain:0,locked:false},{pain:0,locked:false}];
  const turns=h=>h.locked?Math.ceil(h.pain/34):0;
  const allowed=(h,key)=>key==='rest'?h.pain>0:!h.locked||!direct(key);
  function handAfter(h,p,key,power){
    // A rest or a tool consumes one of the owner's turns, even with no stock left.
    if(!direct(key)){
      const pain=Math.max(0,h.pain-34);
      return {pain,locked:h.locked&&pain>0};
    }
    const hard=p.group===13?Math.min(100,42+31*p.mass):
      p.group===11?14+6*p.mass:Math.max(4,12+11*p.mass-16*p.soft);
    const gain=Math.round(hard*Math.min(1,power)**2.35);
    const pain=Math.min(100,h.pain+gain);
    return {pain,locked:pain>=60};
  }
  // Below the first limit the material only flexes. Above it, cracks
  // accumulate even in a clean shot. Firm and baked blocks resist more.
  const tofu=id=>id===8||(id>=11&&id<=16)||(id>=21&&id<=34);
  function limits(id){
    if(tofu(id)){
      if([15,16,34].includes(id))return [.61,.85];
      if([11,23,30,31,33].includes(id))return [.65,.92];
      if([12,8,24,25].includes(id))return [.76,1.01];
      if([13,14].includes(id))return [.81,1.04];
      return [.70,.96];
    }
    if([84,85,86,87,88,89,54,58,83,110,111].includes(id))return [.73,1];
    return null;
  }
  function cracksAfter(cracks,p,key,force){
    const range=hitsBody(key)&&limits(p.id);
    if(!range||force<=range[0])return cracks;
    return Math.min(100,cracks+Math.round(100*((force-range[0])/(range[1]-range[0]))**2));
  }
  // Mass lost to chipping or fire is counted once. Cracks weaken the
  // remaining fraction. Round only for display, preserving the strict cutoff.
  const damage=(remaining,cracks=0)=>Math.max(0,100-Math.max(0,remaining)*(100-cracks));
  const retired=d=>d>80+1e-9;
  const percent=d=>retired(d)?Math.max(81,Math.round(d)):Math.round(d);
  function predict(h,p,key,power,force,remaining,cracks=0){
    const hand=handAfter(h,p,key,power);
    const next=cracksAfter(cracks,p,key,force);
    return {hand,cracks:next,damage:damage(remaining,next)};
  }
  // The CPU may accept finger fatigue but should never knowingly crush its piece.
  function safePower(p,remaining,cracks,boost,power){
    if(!limits(p.id))return power;
    while(power>.08&&retired(damage(remaining,cracksAfter(cracks,p,'normal',power*boost))))power-=.01;
    return Math.max(.08,power);
  }
  return {items,direct,hitsBody,hands,turns,allowed,handAfter,tofu,limits,cracksAfter,damage,retired,percent,predict,safePower};
})();
if(typeof module!=='undefined')module.exports=Damage;
