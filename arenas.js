const Arenas=(()=>{
  const items=[
    ['教室の机','いつもの一枚机。まずはここで練習。'],
    ['大講義室','同じ倍率の教室の約2倍の面積。遠くの相手を狙おう。',1400,868],
    ['傾いた机','矢印の向きが下り坂。動いている駒だけが流される。'],
    ['筆箱の迷路','斜めの鉛筆と真ん中のキャップが道をふさぐ。',1160,720],
    ['氷の机','摩擦は通常の約半分。軽く弾いて飛び出しを防ごう。'],
    ['ピンボール','ゴムバンパーが強く弾き返す。',1180,732],
    ['落とし穴','中心が丸い穴に入っても落下。穴の手前で止めよう。',1100,682],
    ['山なりの机','中央の尾根から両端へ下る。動く向きに注意。'],
    ['実験室','広い傾斜台にバンパーと穴。反射と飛び越しを使おう。',1400,868],
    ['文房具の山','軽い定規は飛び、重い筆箱は押し返す。',1400,868],
    ['水びたし','水に入ると濡れて滑り、火が消える。',1140,706],
    ['火の道','炎が燃え移る。焦げて小さくなり、破損率が80%を超えると脱落。',1250,775],
    ['砂場','砂の上では急減速し、回転も弱まる。',1160,720],
    ['磁石の机','鉄・鋼・鉄芯入りだけが磁石に引かれる。',1300,806],
    ['工作室','文具も滑り、燃え移る。水で消火、砂とのりで減速。',1440,894],
    ['油の実験台','油の上を滑って引火。水で消火できる。',1380,856],
    ['削れた机','削った縁で進路が曲がる。穴に文具も駒も落ちる。',1320,820]
  ];
  const list=items.map(([name,desc,w=1000,h=620],id)=>({id,name,desc,w,h,friction:id===4?.54:1,blocks:[],holes:[],zones:[]}));
  function add(id,kind,x,y,angle=0) {
    const s=list[id],r=kind==='pencil'?0:kind==='bumper'?41:36;
    s.blocks.push({x:s.w*x,y:s.h*y,a:angle,kind,hx:r||128,hy:r||16,r});
  }
  add(3,'pencil',.45,.22,.48);add(3,'pencil',.55,.78,.48);add(3,'cap',.50,.50);
  for(const pos of [[.5,.5],[.38,.22],[.38,.78],[.62,.22],[.62,.78]])add(5,'bumper',...pos);
  for(const pos of [[.43,.27],[.57,.73],[.5,.50]])list[6].holes.push({x:1100*pos[0],y:682*pos[1],r:54});
  list[8].holes=[{x:700,y:230,r:73},{x:700,y:638,r:73}];
  add(8,'bumper',.39,.47);add(8,'bumper',.61,.53);
  function stationery(id,kind,x,y,a,hx,hy,r=0){
    const s=list[id];s.blocks.push({x:x*s.w,y:y*s.h,a,hx,hy,r,kind});
  }
  stationery(9,'case',.465,.205,.16,136,47);
  stationery(9,'sharpener',.655,.235,-.31,51,41);
  stationery(9,'ruler',.475,.51,1.38,126,20);
  stationery(9,'clip',.365,.77,.36,43,34);
  stationery(9,'roll',.63,.9,0,45,45,45);
  stationery(14,'sharpener',.5,.15,.17,51,41);
  stationery(14,'case',.49,.84,-.1,136,47);
  function zone(id,type,x,y,rx,ry=rx){
    const s=list[id];s.zones.push({type,x:x*s.w,y:y*s.h,rx,ry});
  }
  for(const [i,type] of ['water','fire','sand','magnet'].entries()){
    const id=i+10,mag=i===3;
    zone(id,type,.50,mag?.36:.5,mag?244:136,mag?244:95);
    if(!mag){
      zone(id,type,.36,.19,91,65);zone(id,type,.64,.81,91,65);
    }else zone(id,type,.56,.83,185);
  }
  zone(14,'water',.345,.33,126,91);zone(14,'fire',.68,.34,116,86);
  zone(14,'sand',.675,.69,117,75);zone(14,'glue',.34,.73,109,65);
  zone(14,'magnet',.5,.5,219);
  zone(15,'fire',.54,.5,79,62);zone(15,'water',.68,.53,97,83);
  zone(15,'water',.34,.24,99,75);zone(15,'sand',.63,.22,95,55);
  zone(15,'oil',.37,.56,116,61);zone(15,'oil',.52,.74,135,59);
  stationery(15,'ruler',.47,.26,.23,126,20);
  stationery(15,'clip',.66,.73,.42,43,34);
  for(const [x,y,r] of [[.38,.28,52],[.50,.50,63],[.62,.72,52]])
    list[16].holes.push({x:1320*x,y:820*y,r,carved:true});
  stationery(16,'ruler',.39,.69,-.42,126,20);
  stationery(16,'sharpener',.59,.26,.15,51,41);
  return list;
})();
const Skills={
  stick:['押し付け','長押しで机に密着。攻撃を休み、相手の一手に耐える。','⇣'],
  dash:['超突進','初速を1.32倍に。自分の飛び出しにも注意。','»'],
  jump:['飛び越し','前半は浮き上がり、穴や障害物、ほかの駒を飛び越す。','⤴'],
  pen:['ノック式ボールペン','最大3回ノック。ばねで加速し、強い一撃を放つ。','✎'],
  ruler:['定規','空き場所に置く。相手の一手だけ残る。','▰'],
  tape:['両面テープ','相手を止める罠を置いて交代。相手の一手だけ残る。','◉'],
  oil:['ライターオイル','机をなぞって油を引く。滑り、火が伝わる。','滴'],
  carve:['机を削る','空き場所で引くほど大きな穴。一本の間残る。','◎'],
  bolt:['ロケット鉛筆','選手を動かさず芯を発射。命中した駒だけを押し出す。','➤']
};
const Board=(()=>{
  const sizes=[1,2,3,5,8,12];
  function make(id,factor=1){
    const s=Arenas[id];
    if(!sizes.includes(factor))throw Error('invalid board size');
    if(factor===1)return s;
    const w=s.w*factor,h=s.h*factor;
    // The opening workbench has two long diagonal lanes through the
    // centre and a second route along the far edges.
    if(id===14&&factor<=3){
      const k=factor/2.4;
      const zones=[
        ['water',.344,.305,199,138],['water',.66,.70,212,136],
        ['sand',.35,.787,178,133],['sand',.61,.168,178,115],
        ['magnet',.496,.454,315,315],['fire',.622,.415,151,110],
        ['fire',.444,.83,143,104],['glue',.384,.56,111,86],
        ['glue',.695,.222,102,81],['oil',.372,.407,106,62]
      ].map(([type,x,y,a,b])=>({type,x:w*x,y:h*y,rx:a*k,ry:b*k}));
      const blocks=[
        ['case',.468,.171,.22,136,47],['case',.56,.793,-.34,136,47],
        ['sharpener',.326,.471,.3,51,41],['sharpener',.659,.55,-.22,51,41],
        ['ruler',.468,.688,.37,126,20],['ruler',.59,.30,-.31,126,20],
        ['roll',.72,.837,.2,45,45],['clip',.308,.178,.35,43,34]
      ].map(([kind,x,y,a,hx,hy])=>({kind,x:w*x,y:h*y,a,hx,hy,r:kind==='roll'?45:0}));
      return {...s,w,h,blocks,holes:[{x:w*.548,y:h*.63,r:56*k,carved:true}],zones,factor};
    }
    const blocks=[],holes=[],zones=[];
    // Repeat terrain in the middle band. Keep lanes between clusters and
    // leave both deployment areas clear. Pencils and caps retain their size.
    const cols=factor<3?1:Math.ceil(factor*.58),rows=Math.ceil(factor*.79);
    const project=(b,i,j)=>({...b,
      x:w*(.28+.44*(i+(b.x/s.w-.5)*1.57+.5)/cols),
      y:h*(j+b.y/s.h)/rows});
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      for(const b of s.blocks)blocks.push(project(b,i,j));
      for(const b of s.holes)holes.push(project(b,i,j));
      for(const z of s.zones)zones.push(project(z,i,j));
    }
    return {...s,w,h,blocks,holes,zones,factor};
  }
  return {make,sizes};
})();
if(typeof module!=='undefined')module.exports={Arenas,Skills,Board};
