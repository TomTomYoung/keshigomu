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
    ['実験室','広い傾斜台にバンパーと穴。反射と飛び越しを使おう。',1400,868]
  ];
  const list=items.map(([name,desc,w=1000,h=620],id)=>({id,name,desc,w,h,friction:id===4?.54:1,blocks:[],holes:[]}));
  function add(id,kind,x,y,angle=0) {
    const s=list[id],r=kind==='pencil'?0:kind==='bumper'?41:36;
    s.blocks.push({x:s.w*x,y:s.h*y,a:angle,kind,hx:r||128,hy:r||16,r});
  }
  add(3,'pencil',.45,.22,.48);add(3,'pencil',.55,.78,.48);add(3,'cap',.50,.50);
  for(const pos of [[.5,.5],[.38,.22],[.38,.78],[.62,.22],[.62,.78]])add(5,'bumper',...pos);
  for(const pos of [[.43,.27],[.57,.73],[.5,.50]])list[6].holes.push({x:1100*pos[0],y:682*pos[1],r:54});
  list[8].holes=[{x:700,y:230,r:73},{x:700,y:638,r:73}];
  add(8,'bumper',.39,.47);add(8,'bumper',.61,.53);
  return list;
})();
const Skills={
  spin:['支点スピン','両端を引き、片側を離して回転。曲がる方向も選べる。','↻'],
  stick:['押し付け','長押しで机に密着。攻撃を休み、相手の一手に耐える。','⇣'],
  dash:['超突進','初速を1.32倍に。自分の飛び出しにも注意。','»'],
  jump:['飛び越し','前半は浮き上がり、穴や障害物、ほかの駒を飛び越す。','⤴'],
  pen:['ノック式ボールペン','最大3回ノック。ばねで加速し、強い一撃を放つ。','✎'],
  ruler:['定規','空き場所に壁を置いて交代。相手の一手だけ残る。','▰'],
  tape:['両面テープ','相手を止める罠を置いて交代。相手の一手だけ残る。','◉'],
  bolt:['ロケット鉛筆','選手を動かさず芯を発射。命中した駒だけを押し出す。','➤']
};
const Board=(()=>{
  const sizes=[1,2,3,5,8,12];
  function make(id,factor=1){
    const s=Arenas[id];
    if(!sizes.includes(factor))throw Error('invalid board size');
    if(factor===1)return s;
    const w=s.w*factor,h=s.h*factor;
    const blocks=[],holes=[];
    // Repeat terrain in the middle band. Keep lanes between clusters and
    // leave both deployment areas clear. Pencils and caps retain their size.
    const cols=factor<3?1:Math.ceil(factor*.58),rows=Math.ceil(factor*.79);
    const project=(b,i,j)=>({...b,
      x:w*(.28+.44*(i+(b.x/s.w-.5)*1.57+.5)/cols),
      y:h*(j+b.y/s.h)/rows});
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      for(const b of s.blocks)blocks.push(project(b,i,j));
      for(const b of s.holes)holes.push(project(b,i,j));
    }
    return {...s,w,h,blocks,holes,factor};
  }
  return {make,sizes};
})();
if(typeof module!=='undefined')module.exports={Arenas,Skills,Board};
