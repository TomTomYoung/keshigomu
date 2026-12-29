// [id, name, group, original cost, optional mass, bounce, grip, softness]
const materials = [
  [1,"はんぺん",2,1],
  [2,"板こんにゃく",3,4],
  [3,"焼き餅",4,3],
  [4,"煮卵",2,4],
  [5,"しいたけ",7,7],
  [6,"大根",2,9],
  [7,"ちくわ",2,6],
  [8,"豆腐王",0,5],
  [9,"なると",2,7],
  [10,"三色団子",4,10],
  [11,"絹ごし豆腐",0,1],
  [12,"木綿豆腐",0,2],
  [13,"焼き豆腐",0,3],
  [14,"高野豆腐",0,2],
  [15,"おぼろ豆腐",0,1],
  [16,"寄せ豆腐",0,2],
  [17,"厚揚げ",0,3],
  [18,"油揚げ",0,3],
  [19,"がんもどき",0,4],
  [20,"湯葉",0,5],
  [21,"枝豆豆腐",0,2],
  [22,"黒豆豆腐",0,3],
  [23,"ゆず豆腐",0,3],
  [24,"豆腐の味噌漬け",0,4],
  [25,"豆腐よう",0,6],
  [26,"ごま豆腐",1,2],
  [27,"黒ごま豆腐",1,4],
  [28,"くるみ豆腐",1,3],
  [29,"ジーマーミ豆腐",1,4],
  [30,"卵豆腐",1,2],
  [31,"牛乳豆腐",1,1],
  [32,"チーズ豆腐",1,3],
  [33,"杏仁豆腐",1,2],
  [34,"豆花",1,3],
  [35,"茶碗蒸し",1,5],
  [36,"黒はんぺん",2,3],
  [37,"ちくわぶ",2,5],
  [38,"かまぼこ",2,2],
  [39,"笹かまぼこ",2,4],
  [40,"伊達巻",2,5],
  [41,"さつま揚げ",2,3],
  [42,"つみれ",2,3],
  [43,"しんじょ",2,3],
  [44,"カニカマ",2,5],
  [45,"餅巾着",2,4],
  [46,"牛すじ",2,6],
  [47,"ロールキャベツ",2,4],
  [48,"玉こんにゃく",3,3],
  [49,"白こんにゃく",3,3],
  [50,"赤こんにゃく",3,4],
  [51,"刺身こんにゃく",3,5],
  [52,"しらたき",3,6],
  [53,"ところてん",3,7],
  [54,"寒天",3,3],
  [55,"煮こごり",3,5],
  [56,"ナタデココ",3,2],
  [57,"アロエ",3,4],
  [58,"ゼリー",3,5],
  [59,"グミ",3,4],
  [60,"角餅",4,3],
  [61,"丸餅",4,2],
  [62,"磯辺焼き",4,5],
  [63,"草餅",4,3],
  [64,"豆餅",4,4],
  [65,"わらび餅",4,3],
  [66,"くず餅",4,3],
  [67,"信玄餅",4,4],
  [68,"白玉",4,2],
  [69,"みたらし団子",4,6],
  [70,"大福",4,4],
  [71,"雪見大福風のアイス餅",4,5],
  [72,"ういろう",4,4],
  [73,"すあま",4,2],
  [74,"生麩",4,4],
  [75,"きりたんぽ",4,5],
  [76,"モッツァレラチーズ",5,4],
  [77,"カマンベールチーズ",5,5],
  [78,"クリームチーズ",5,2],
  [79,"プロセスチーズ",5,4],
  [80,"ブルーチーズ",5,9],
  [81,"バター",5,8],
  [82,"ヨーグルト",5,3],
  [83,"ミルク寒天",5,4],
  [84,"カスタードプリン",6,4],
  [85,"焼きプリン",6,5],
  [86,"マンゴープリン",6,6],
  [87,"パンナコッタ",6,3],
  [88,"ババロア",6,5],
  [89,"ムース",6,4],
  [90,"マシュマロ",6,5],
  [91,"羊羹",6,5],
  [92,"水羊羹",6,6],
  [93,"芋羊羹",6,3],
  [94,"栗羊羹",6,5],
  [95,"淡雪羹",6,5],
  [96,"琥珀糖",6,7],
  [97,"生チョコ",6,9],
  [98,"カステラ",6,6],
  [99,"スフレチーズケーキ",6,6],
  [100,"台湾カステラ",6,6],
  [101,"蒸しパン",6,4],
  [102,"里芋",7,2],
  [103,"山芋",7,4],
  [104,"長芋",7,6],
  [105,"かぼちゃの煮物",7,4],
  [106,"冬瓜の煮物",7,5],
  [107,"なすの煮浸し",7,6],
  [108,"アボカド",7,4],
  [109,"だし巻き卵",7,5],
  [110,"温泉卵",7,3],
  [111,"生卵",7,1],
  [112,"コーンビーフ",7,8],
  [113,"フォアグラ",7,11],
  [114,"角煮",7,14],
  [115,"脂身",7,2],
  [116,"スライム",8,0,0.86,0.08,0.92,1.4],
  [117,"氷",8,0,0.91,0.48,0.046,0.03],
  [118,"ひのき",8,0,0.61,0.52,0.58,0.06],
  [119,"鋼",8,0,3.25,0.57,0.23,0.01],
  [120,"ゴム",8,0,1.08,0.91,0.82,0.52],
  [121,"大理石",8,0,2.13,0.4,0.3,0.01],
  [122,"たこ焼き",9,0,0.78,0.21,0.67,1.25],
  [123,"メロン",9,0,1.61,0.32,0.71,0.35],
  [124,"スイカ",9,0,2.28,0.23,0.39,0.28],
  [125,"みかん",9,0,0.72,0.32,0.58,0.92],
  [126,"トマト",9,0,0.75,0.13,0.38,1.34],
  [127,"桃",9,0,0.89,0.26,0.62,0.93],
  [128,"りんご",9,0,1.02,0.62,0.28,0.26],
  [129,"キャベツ",9,0,1.32,0.35,0.84,0.74],
  [130,"玉ねぎ",9,0,0.93,0.49,0.18,0.43],
  [131,"あんパン",9,0,1.17,0.58,0.64,1.09],
  [132,"豆大福",9,0,1.13,0.18,0.96,1.1],
  [133,"ごま団子",9,0,0.84,0.66,0.8,0.77],
  [134,"サッカーボール",10,0,0.69,0.89,0.65,0.6],
  [135,"バスケットボール",10,0,0.96,0.94,0.9,0.46],
  [136,"野球ボール",10,0,1.12,0.72,0.51,0.19],
  [137,"テニスボール",10,0,0.54,0.84,0.86,0.58],
  [138,"ゴルフボール",10,0,1.42,0.81,0.26,0.05],
  [139,"バレーボール",10,0,0.62,0.76,0.55,0.68],
  [140,"ピンポン球",10,0,0.29,0.92,0.17,0.17],
  [141,"8番ボール",10,0,1.84,0.71,0.14,0.02],
  [142,"ビー玉",10,0,1.53,0.66,0.08,0.01],
  [143,"ミラーボール",10,0,1.48,0.42,0.27,0.08],
  [144,"地球",10,0,2.62,0.38,0.45,0.12],
  [145,"月",10,0,1.75,0.52,0.77,0.09],
  [146,"たこウインナー",9,2],
  [147,"白菜",9,2]
];

const Sushi=(()=>{
function sushiMenu(){
 const shops={S:'スシロー',K:'くら寿司',H:'はま寿司',P:'かっぱ寿司'};
 const data=`まぐろ・かつお
tuna HPまぐろ Sまぐろ赤身 K熟成まぐろ K超熟成まぐろ P大切りまぐろ P上赤身 Kみなみまぐろ天身 S本まぐろ赤身 S本まぐろ KHP中とろ SKP大とろ Sインドまぐろ中とろ P大切り中とろ Pみなみまぐろ中とろ Kめばちまぐろ Pびん長まぐろ K熟成びん長まぐろ Hとろびんちょう Kねぎまぐろ Pねぎとろ Hまぐろたたき H角切りまぐろ
tuna H漬けまぐろ K熟成漬けまぐろ K漬けめばちまぐろ S漬け本まぐろ H漬け中とろ H漬けとろびんちょう Pゆず漬け上赤身 Sいぶりがっこチーズ漬け本まぐろ Kまぐろアボカドチーズ Hとろびんちょう山わさび Hとろびんちょう塩ごま油 Hとろびんちょうマヨアボカド H旨辛ねぎとろびんちょう Pねぎとろラー油
tuna S大とろ焦がし醤油 P塩炙り中とろ H炙り中とろゆず塩 P塩炙りみなみまぐろ中とろ Hとろびんちょうレアステーキ Pまぐろステーキ焦がし醤油 Pうに中とろ P大とろとろぶつのせ
bonito SP炭焼きかつおたたき Kゆず塩かつおたたき S麻辣かつお揚げねぎ
サーモン
salmon SKHPサーモン K生サーモン KPとろサーモン H大とろサーモン P大切りサーモン SKPオニオンサーモン HPサーモンマヨオニオン SPサーモンアボカド Kサーモンアボカドチーズ Hサーモンマヨアボカド Sサーモンバジルモッツァレラ Sサーモンサラダ寿司 Hサーモンゆず塩 Hサーモン山わさび H大とろサーモン山わさび S麻辣サーモン揚げねぎ Hサーモンおろし H旨辛ねぎサーモン H角切りサーモン
salmon K焼きはらす S焼きとろサーモン Sおろし焼きとろサーモン S炙りサーモンバター醤油 K炙りチーズサーモン SH炙りサーモンチーズマヨ S炙りサーモンバジルマヨチーズ P炙りサーモンマヨ P炙りサーモンマヨペッパー Hサーモンレアステーキ Hサーモンねぎ味噌焼き P塩炙りとろサーモン P醤油漬け焼きサーモン
白身・ぶり
white KHP真鯛 K熟成真鯛 K超熟成真鯛 S千年鯛岩塩 H炙り真鯛ゆず塩 P塩炙り真鯛 KPのどぐろ P塩炙りのどぐろ Pめいち K超熟成とらふぐ K炙りふぐ K超熟成かれい S炙りアブラガレイ昆布締め P宗八ガレイ天 Kパンガシウスたたきガーリック SKHPえんがわ K大葉えんがわ H炙りえんがわ Pえんがわ二枚重ね
yellow KHPはまち K大切りはまち Pはまちはらみ P塩炙りはまち Pはまち焦がし醤油 Hぶり K寒ぶり H炙りぶりゆず塩 Hぶりとろ H炙りぶりとろゆず塩 Hぶりとろレアステーキ
光り物・うなぎ
blue SKHPあじ P旬あじ P塩炙りあじ P塩炙り旬あじ SKいわし Sいわしねぎ生姜 P塩炙り〆いわし Hとろいわし H炙りとろいわし Hとろいわし漁師漬け SH〆さば S〆さばごまねぎ KPとろ〆さば H炙り〆さば H〆さばねぎ味噌焼き Hさばの押し寿司 Kこはだ K漬けさより Pにしん P塩炙りにしん
eel SKHうなぎ S地焼きうなぎ Sうなぎ蒲焼き HP炙りうなぎ Kあなご SHP煮あなご S上あなご K活締めあなご H煮あなごゆず塩 P一本あなご P上赤身あなご
えび・かに
ebi SKHPえび SKHP生えび SKHP甘えび SKHP赤えび KH大えび P頭肉付き大えび S車えび S生車えび SH炙り赤えび塩レモン H赤えび塩レモン P赤えび塩炙り S炙り赤えびバター醤油 S炙りえびバター醤油 Hえび塩ごま油 Hえびレアステーキ H赤えびレアステーキ P炙りえび HP炙りえびマヨ P炙りえびマヨペッパー K炙りえびチーズ SH炙りえびチーズマヨ S炙りえびバジルマヨチーズ K炙りえびマヨグラタン H炙り大えびマヨ H炙り大えびチーズマヨ SKPえびアボカド Hえびマヨアボカド Pオニオンえび Pオニオンえびマヨ S麻辣えび揚げねぎ S麻辣赤えび揚げねぎ H旨辛ねぎえび
crab HP生本ずわいがに P本ずわいがに Hたらばがにのふんどし Hたらばがに大葉かにみそ Pかにほぐし身かにみそ KHかにかま Kえびかに盛り
いか・たこ
squid SKHいか K超熟成いか HPアカイカ Hアカイカゆず塩 H大葉漬けアカイカ Hアカイカレアステーキ H旨辛ねぎアカイカ Pアカイカげそ Pアカイカげそ大葉 Pアカイカげそマヨ Sそでいか Sコウイカ Sいか塩レモン Hいかゆず塩 H真いか H真いかゆず塩 H真いか山わさび K松いか K大葉松いか Kするめいか Kほたるいか沖漬け Pむらさきいか Pやりいか Pいかそうめん
octo KP生たこ K大葉生たこ KH真だこ H水だこ H大葉水だこ
貝
shell SKHPほたて Sほたて油霜岩塩 K大盛り貝柱 S炙りほたてバター醤油 H炙りほたて Hほたてレアステーキ SKP赤貝 Sアイスランド貝 KPつぶ貝 H白つぶ貝 P平貝 Hほっき貝 H炙りほっき貝ゆず塩 Hあわび Pえぞあわび Kあわび醤油煮
魚卵・うに・珍味
roe SHP数の子 SKHPいくら軍艦 P大盛りいくら軍艦 H大葉いくら Hとろいくら S漬けいくら包み Hとびこ軍艦 Hつぶっこ軍艦 Pしゃもっこ軍艦 KHPうに軍艦 K海鮮うに軍艦 Sうにいか軍艦 S真だら白子軍艦 SKあん肝軍艦 SKHPかにみそ軍艦 H大葉かにみそ軍艦 H大盛りかにみそ軍艦 Pかにみそマヨ軍艦 S数の子ばらこ軍艦 S数の子松前漬け軍艦 K数の子マヨ軍艦 Pたらこ軍艦 H大葉たらこ軍艦 SKHPたらマヨ軍艦 K明太小柱軍艦 Pつぶ貝しゃもっこのせ
肉・ハム
meat SH生ハム S生ハムバジルモッツァレラ H生ハムマヨオニオン H生ハムマヨアボカド H旨辛ねぎ生ハム SH合鴨 H炙り合鴨 H合鴨マヨオニオン H合鴨ガーリック H合鴨山わさび S合鴨チーズマヨ炙り Sグリルチキン Sグリルチキンチーズマヨサラダ S炙りグリルチキンチーズマヨ K炙りチーズチキン P炙り肉寿司 Pマヨ炙り肉寿司 HPポーク玉子
beef SH豚塩カルビ K豚カルビ H豚塩カルビマヨ K炙りチーズ豚カルビ Hおろし豚塩カルビ H旨辛ねぎ豚塩カルビ Kイベリコ豚大とろ P豚タン塩だれ HP炙り豚タン P炙り豚タン塩だれ Kたれ牛カルビ H直火焼き牛カルビ H直火焼き牛カルビマヨ P炙り牛カルビ P炙り牛カルビマヨ H旨辛ねぎ牛カルビ S神戸牛ローストビーフ Hローストビーフ Hローストビーフガーリック Hローストビーフにんにく山わさび K宮崎牛 K和牛サーロイン H神戸牛すき焼き P牛カルビコーンペッパー
burger KHハンバーグ Hハンバーグマヨ H炙りハンバーグチーズマヨ S炙りダブルチーズハンバーグマヨ Pてりやきハンバーグ Pてりやきハンバーグマヨ Pハンバーグケチャップ
玉子・野菜・天ぷら
egg SKHP玉子 Hだし玉子 Hだし玉子マヨ H炙り玉子チーズマヨ P炙り玉子 H玉子ねぎ味噌焼き Pおでん玉子天 HPシャリ
veg SHわさびなす Sなす揚げびたし Kなすうま煮 P小なす浅漬け Pサラダにぎり Pサラダラー油 P海鮮たたきラー油 P海鮮盛り Pバジル塩レモン海鮮
fried SKHPえび天 S上えび天 Pえび天マヨ Hおろしえび天 KHPいか天 Pいか天マヨ Hいか天ガーリックマヨ Hおろしいか天 Hれんこん天 H大えびフライ H大えびフライタルタル H大えびフライお好みソース Kチェダーチーズ天 Pかにかま一本天 Pかにかま一本天マヨ
軍艦・海鮮
gfish SKねぎまぐろ軍艦 Pねぎとろ軍艦 Hまぐろ軍艦 Hまぐろたたき軍艦 Sまぐろとろろ軍艦 Sまぐろ納豆軍艦 Hまぐろたたき納豆軍艦 SKPまぐたく軍艦 K旨だれまぐろ軍艦 Kまぐろユッケ軍艦 S卵黄まぐろユッケ軍艦 Hピリ辛まぐろユッケ軍艦 Hピリ辛まぐろたたきユッケ軍艦 P山かけねぎとろ軍艦 Pまぐろぶつ軍艦 P店内仕込みまぐろぶつ軍艦 Pまぐろぶつ山かけ軍艦 Pまぐろぶつコーン軍艦 Pとろぶつ軍艦 Pサーモンぶつマヨ軍艦 Pサーモンぶつ大葉軍艦 Sサーモンシラチャー軍艦 K海鮮ユッケ軍艦 P海鮮たたき軍艦 P海鮮たたきラー油軍艦 P海鮮たたきラー油マヨ軍艦 Pかっぱ海鮮たたきラー油軍艦 H生しらす軍艦 Pにしん軍艦 Pみなみまぐろ中とろぶつ軍艦 Pぶり軍艦
gsea S赤えびマヨ軍艦 Kえびマヨ軍艦 Pかっぱ甘えびマヨ軍艦 Hかに軍艦 Hかにマヨ軍艦 SPいかオクラめかぶ軍艦 KHいかオクラ軍艦 Hいかオクラ納豆軍艦 Pいかオクラめかぶ納豆軍艦 Hわさびえんがわ軍艦 Kほたてひも辛わさび軍艦 Kうな玉軍艦
軍艦・サラダほか
gsalad SKHPコーン軍艦 Pかっぱコーン軍艦 SKHツナサラダ軍艦 Hツナコーン軍艦 Hツナキムチ軍艦 Sシーサラダ軍艦 KHシーフードサラダ軍艦 KPサラダ軍艦 Pサラダコーン軍艦 Pかにかまサラダ軍艦 Pかっぱかにかまサラダ軍艦 Sかに風サラダ軍艦 SH玉子サラダ軍艦 KHP納豆軍艦 S小粒納豆軍艦 H納豆キムチ軍艦 Kチャンジャ軍艦 H野沢菜昆布軍艦 Sミートボール軍艦 Sミートボールマヨ軍艦 Sうずらフライ軍艦 P卵黄とろろ軍艦 P納豆細巻軍艦
巻物・いなり
roll SKHP鉄火巻 Kねぎまぐろ鉄火巻 Hまぐろたたき巻 Pねぎとろ巻 Sまぐたく巻 SHKPかっぱ巻 Kしんこ巻 Hごまたくあん巻 P大葉ごまたくあん巻 KHP納豆巻 K納豆一本巻 S小粒納豆巻ねぎ抜き KPかんぴょう巻 K明太きゅうり昆布巻 Kさばしそ昆布巻 Hさばしそ巻 K海鮮細巻 S冬の海鮮重ね巻 Hサーモン巻 Hツナキムチ太巻 H生ハムロール Hカリフォルニアロール Sえびフライアボカドロール Pえび天巻 Hえび天ロール P魚の竜田ロール
hand Kまぐたく手巻 Sとろたく手巻 Kえび天手巻
inari SKPいなり Hごまいなり P肉いなり Pあなご天ちらしいなり
包み
wrap Hまぐろレアステーキ包み Hとろたく包み Hとろたくユッケ包み H本まぐろ中落ち包み Pまぐろ山かけ大葉包み Kまぐろ野菜包み Kサーモン野菜包み S本ずわいがに包み Hずわいがにいくら包み Pかに包み Hカキフライ包み Hカキフライタルタル包み Hカキフライお好みソース包み P大えび天包み P大えび天マヨ包み P釜揚げしらす包み P甘えび包み`;
 const groups=[],recipes=[];
 for(const line of data.split('\n')){
  const [family,...words]=line.trim().split(/\s+/);
  if(!words.length){groups.push(family);continue}
  for(const word of words){
   const [,stores,name]=word.match(/^([SKHP]+)(.+)$/);
   recipes.push({name,stores,family,category:groups.length-1})
  }
 }
 return {shops,groups,recipes}
}
function sushiQuery(t){
 return t.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,x=>String.fromCharCode(x.charCodeAt(0)-96))
  .replace(/[\s・＆&～~「」（）()]/g,'').replace(/鮪/g,'まぐろ').replace(/鮭|さけ/gu,'さーもん')
  .replace(/海老|蝦/g,'えび').replace(/蟹|がに/g,'かに').replace(/帆立|ほたて貝柱/g,'ほたて')
  .replace(/玉子|卵/g,'たまご').replace(/烏賊/g,'いか').replace(/蛸|だこ/g,'たこ')
  .replace(/真鯛/g,'まだい').replace(/鰤/g,'ぶり').replace(/鰻/g,'うなぎ').replace(/穴子/g,'あなご')
  .replace(/〆|締め/g,'しめ').replace(/炙り?|あぶり/g,'あぶり').replace(/葱/g,'ねぎ').replace(/大葉/g,'おおば')
  .replace(/きゅうり巻/g,'かっぱ巻').replace(/とろたく/g,'まぐたく')
  .replace(/雲丹/g,'うに').replace(/数の子/g,'かずのこ').replace(/鯖/g,'さば').replace(/鯵/g,'あじ')
  .replace(/鰯/g,'いわし').replace(/鰹/g,'かつお').replace(/平目/g,'ひらめ').replace(/納豆/g,'なっとう')
  .replace(/ぐんかん/g,'軍艦').replace(/つつみ/g,'包み').replace(/まき|巻き/g,'巻')
  .replace(/くりーむちーず/g,'ちーず').replace(/びん長/g,'びんちょう').replace(/たらこまよ/g,'たらまよ')
}
function sushiKeywords(B,a,name){
 const item=B.items[a],r=item.recipe,labels=[name,item.name,B.groups[item.group]];
 if(r){
  for(const k of r.stores)labels.push(B.shops[k]);
  for(const [re,alias] of [
   [/とろ|まぐろ|びん長|鉄火|赤身|びんちょう/,'鮪'],[/はらす/,'サーモン'],[/いか|イカ|げそ/,'いか'],[/つぶっこ/,'ししゃも卵'],
   [/かっぱ巻/,'きゅうり巻'],[/卵|玉/,'玉子'],[/^まぐろ赤身/,'赤身'],[/^まぐろ$/,'赤身'],
   [/^ねぎまぐろ/,'ねぎとろ'],[/かにかま/,'かにカマボコ'],[/ダブルチーズ/,'チーズチーズハンバーグマヨ炙り'],
   [/サーモンチーズマヨ/,'サーモンチーズマヨ炙り'],[/しらす/,'シラス'],[/麻辣/,'マーラー風'],
   [/たらば/,'タラバガニ'],[/ほたて/,'貝柱'],[/かれい|ガレイ/,'カレイ'],[/かにみそ/,'蟹味噌'],
   [/まぐたく/,'とろたく'],[/ねぎとろ/,'ねぎまぐろ'],[/^玉子$/,'たまご焼き'],[/いかオクラ/,'オクラいか'],
   [/とびこ/,'飛び子'],[/〆さば/,'さば'],[/インドまぐろ/,'南まぐろ'],[/えびかに/,'えびかにマウンテン'],[/シラチャー/,'アジアン風サーモン軍艦'],
   [/ほたて油霜/,'ほたて貝柱の油霜'],[/天身/,'みなみまぐろ'],[/たらばがに大葉/,'タラバガニのふんどし'],
   [/小粒納豆巻/,'小粒納豆巻ネギ抜き'],[/^まぐたく軍艦/,'とろたく軍艦'],[/釜揚げしらす/,'釜揚げシラス'],
   [/軍艦$/,'ぐんかん'],[/うなぎ蒲焼き/,'うなぎの蒲焼き'],[/^いくら軍艦/,'イクラ'],
   [/^あなご|煮あなご/,'穴子'],[/^海鮮ユッケ/,'魚介ユッケ'],[/^てりやき/,'照り焼きハンバーグ'],
   [/アカイカ/,'赤いか'],[/^コーン軍艦/,'感動コーン'],[/チーズ漬け本まぐろ/,'漬け本鮪赤身いぶりがっこクリームチーズ'],
   [/^豚タン/,'豚たん塩ダレ'],[/^真だこ/,'真たこ'],[/^だし玉子/,'旨だしたまご'],[/^ぶり|はまち|真鯛|大えび/,'活〆'+name]
  ])if(re.test(name)&&!(alias==='鮪'&&/サーモン|豚|いくら|とろろ/.test(name)))labels.push(alias);
  if(!/巻|軍艦|包み|いなり|ロール/.test(name))labels.push(name+'にぎり',name+'握り');
  if(/軍艦|包み|巻|ロール|いなり/.test(name))labels.push('寿司');
  if(/炙り/.test(name))labels.push(name.replace('炙り','')+'炙り');
 }
 return labels.join(' | ')
}
function sushiIcon({name:n,family:f}){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=156;
 const c=canvas.getContext('2d');c.scale(1.56,1.56);c.lineCap=c.lineJoin='round';
 let seed=1;for(let ch of n)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const has=re=>re.test(n);
 const ink='#68341f',ivory='#fff6ca',white='#fffef2';
 function grad(y,h,...colors){
  const g=c.createLinearGradient(42,y,52,y+h);
  colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));return g
 }
 function paint(p,color,edge,w=1.45){
  if(color){c.fillStyle=color;c.fill(p)}
  if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke(p)}
 }
 const path=(p,...a)=>paint(new Path2D(p),...a);
 const oval=(x,y,w,h,color,edge,l=1,r=0)=>{let p=new Path2D();p.ellipse(x,y,w,h,r,0,Math.PI*2);paint(p,color,edge,l)};
 const stripe=(s,color,w)=>path(s,null,color,w);
 const clip=(s,fn)=>{c.save();c.clip(new Path2D(s));fn();c.restore()};
 const dots=(x,y,rx,ry,m,fn)=>{
  for(let i=0;i<m;i++){let a=rnd()*6.28,r=Math.sqrt(rnd());fn(x+Math.cos(a)*r*rx,y+Math.sin(a)*r*ry,i)}
 };
 const nori=grad(25,55,'#365046','#192b2b','#384942','#101c20');
 const rice=grad(40,41,'#e1b883','#fff9de','#fffcf1','#d3a777');
 const roe=(x,y,r,z='#ed4915')=>{
  oval(x,y,r,r,grad(y-r,r*2,'#ffda73',z,'#b72c0c'),'#a54b1a',.72);
  oval(x-r*.23,y-r*.37,r*.36,r*.2,'#fffad5ed');oval(x+r*.33,y+r*.29,r*.23,r*.19,'#ffce5788')
 };
 function grains(x,y,rx,ry,m){
  dots(x,y,rx,ry,m,(a,b)=>oval(a,b,2.3,1.25,'#fffef1','#b38c593f',.48,rnd()*3))
 }
 function shade(s,x=1,y=3){c.save();c.translate(x,y);path(s,'#51201165');c.restore()}
 const sal=has(/サーモン|はらす/);
 const prawn=has(/えび/),kani=has(/かに|がに/),egg=has(/玉子|うな玉/),green=has(/オクラ|野沢菜|わさび|かっぱ巻/);
 const gold=has(/うに|コーン|たくあん|しんこ|数の子/),fishEgg=has(/いくら|とびこ|っこ軍艦|ばらこ|松前/);
 const fried=has(/フライ|天(?!身)|竜田/),grilled=has(/焼|炙|ステーキ|焦がし|直火|蒲/);
 const colors=(()=>{
  if(has(/かにみそ/))return ['#dace8f','#958052','#534932'];
  if(has(/なす/))return ['#c7acd7','#604483','#312448'];
  if(fried||f==='inari')return ['#ffec92','#eb9835','#a74c14'];
  if(f==='roe'&&fishEgg)return ['#fff2a1','#ff6723','#c92113'];
  if(egg||gold)return ['#fff598','#ffbc19','#e57a12'];
  if(has(/かんぴょう/))return ['#f8cd8d','#aa6b3a','#733914'];
  if(has(/納豆|あん肝/))return ['#efb061','#b66129','#713422'];
  if(has(/たらこ|たらマヨ|明太/))return ['#ffd2b9','#ff7262','#c73e37'];
  if(sal)return ['#ffcb87','#ff733c','#dc3b1c'];
  if(has(/甘えび|生えび/))return ['#fffce3','#ffbea8','#e46756'];
  if(prawn||kani)return ['#fff1ce','#fa784f','#cb301e'];
  if(has(/いか|イカ|えんがわ|しらす|白子|ふぐ|貝柱/))return ['#fffefc','#ffefd8','#d4ad9b'];
  if(has(/たこ|だこ|げそ/))return ['#ffebdd','#d66f77','#841c40'];
  if(has(/赤貝|ほっき貝/))return ['#fff2cf','#ff9467','#aa3124'];
  if(f==='shell')return ['#fffde8','#f5cf97','#ae6a36'];
  if(f==='blue'||has(/さば|にしん/))return ['#507c90','#d5e0df','#ab7d75'];
  if(f==='yellow'||f==='white')return ['#fff2df','#f3c4ad','#bc7371'];
  if(has(/はまち|ぶり/))return ['#ffd9bf','#e1958a','#b55244'];
  if(has(/赤身|熟成まぐろ|めばち/))return ['#ff9192','#bf1534','#800e25'];
  if(has(/漬け/))return ['#e38a79','#99202b','#5f1728'];
  if(has(/びん/))return ['#fff0de','#fcb1a7','#d95f69'];
  if(has(/大とろ|中とろ/))return ['#ffc2b9',has(/大とろ/)?'#ff878f':'#fa5666','#c32548'];
  if(has(/生ハム|ロースト/))return ['#ffd9b8','#ed7b78','#a93334'];
  if(f==='eel'||has(/ハンバーグ|ミート|牛|豚|肉|合鴨|チキン|チャンジャ|かつお|漬け/))return ['#ffc482','#b95731','#63231a'];
  if(green)return ['#dcee85','#75ab42','#316236'];
  if(has(/サラダ|ツナ|とろろ/))return ['#fff9de','#f4d297','#b28055'];
  return ['#ff9988','#e12c43','#9e1535']
 })();
 const [light,body,dark]=colors;
 const top=grad(18,44,light,body,body,dark);
 const seaweed=(x,y)=>{c.save();c.translate(x,y);path('M0 12L-6 4L-4 2L-9 -4L-5 -4L-4 -11L-1 -8L3 -16L7 -9L10 -10L9 -4L15 -5L12 2L16 3L8 12Z',grad(-16,28,'#a3cb36','#338442','#164e36'),'#426926',1);stripe('M2 10L3 -10M2 4L-4 -2M3 1L9 -4','#d4e776',1);c.restore()};
 const nigiri='M8 47 Q10 32 30 27 Q63 15 86 30 Q92 34 94 47 L91 53 Q73 44 53 54 Q27 67 8 56Z';
 const grainBody='M15 53 Q17 42 33 41 L79 37 Q88 41 88 57 Q89 68 82 72 Q65 82 31 81 Q11 80 15 53Z';
 const isRoll=f==='roll',isHand=f==='hand',isBoat=has(/軍艦|包み/);
 const bank=has(/いなり/);
 c.translate(50,50);c.rotate((isRoll?-.11:-.21)+(rnd()-.5)*.12);c.translate(-50,-50);
 if(isRoll||isHand){
  const outside=has(/ロール|昆布巻/);
  function maki(x,y,scale){
   c.save();c.translate(x,y);c.scale(scale,scale);c.translate(-50,-50);
   const shell=isHand?'M14 35Q12 22 49 18Q84 16 87 35L61 89Q57 98 49 90Z':'M12 36Q16 14 51 15Q87 15 88 37V60Q86 83 48 83Q13 82 12 60Z';
   path(shell,outside?rice:nori,'#37281d',2);
   if(outside)grains(49,62,32,12,38);
   else stripe(isHand?'M20 47L59 83 80 46':'M21 52L22 68M27 57L28 71M77 52L77 65','#83a39361',3);
   oval(50,36,37,23,outside?ivory:'#142722','#202723',1.4);
   oval(50,36,32,19,white,'#f0c790',1.2);grains(50,36,28,15,32);
   oval(50,36,20,13,dark,outside?'#283328':'#c7976b',outside?3:1);
   for(let j=0;j<8;j++)oval(50+Math.cos(j*2.4)*12,36+Math.sin(j*2.4)*6,8,5,j%3?body:light,dark,.6);
   oval(46,34,9,6,body);oval(43,32,4,1.6,'#fff9df9c');
   if(has(/かっぱ|きゅうり|アボカド|大葉|サラダ|カリフォルニア|海鮮/)){
    path('M31 38Q38 26 55 30L47 42Z','#a2d146','#328342',2);
    path('M55 30L64 34 59 43 51 41Z','#d1e56a','#568631',1)
   }
   if(has(/たく|カリフォルニア|海鮮|キムチ/))path('M45 35L63 30L69 41L54 47Z','#ffca0a',ink,1);
   if(has(/まぐ|とろ|鉄火/))oval(41,35,11,8,'#e6354b','#b12731');
   if(has(/カリフォルニア|海鮮|太巻/))oval(38,37,8,6,'#fa7252','#a13a1d');
   if(prawn){path('M58 36Q62 25 65 10L73 16L83 9Q91 27 58 36Z','#ee6340',ink);oval(50,35,13,8,'#ffbc3e',ink)}
   c.restore()
  }
  if(isHand||has(/ロール|太巻|一本/))maki(50,47,.99);
  else{maki(66,38,.76);maki(34,59,.79)}
 }else if(isBoat||bank){
  const wrapped=has(/包み/);
  const shell=wrapped?'M6 27L32 36L86 19L92 61Q79 87 36 82L14 71Z':'M10 42C9 14 91 13 90 41L89 64C90 89 12 92 11 64Z';
  path(shell,bank?grad(19,66,'#ffdd76','#f59b23','#ac4b14'):nori,bank?ink:'#111d1c',2);
  if(bank){
   dots(50,63,35,17,48,(x,y)=>oval(x,y,2,.9,'#8d3d1960'));
   path('M13 45L22 33Q42 26 73 31L86 44Q74 58 58 55Q42 53 21 62Z','#f8b147',ink)
  }else{
   for(let i=0;i<14;i++){const x=16+i*5;stripe('M'+x+' '+(49+rnd()*6)+'l1 '+(10+rnd()*12),'#bfecc825',1+rnd()*2)}
   oval(50,40,39,20,'#182525','#47544b',1.4);
  }
  oval(50,40,36,17,ivory);grains(48,40,31,15,34);
  if(has(/大葉|かっぱ|野菜|みそ/))seaweed(30,30);
  if(fishEgg||has(/漬けいくら/)){
   const r=has(/っこ|とびこ/)?3.3:6;
   for(let row=-2;row<=2;row++)for(let x=19+(row%2)*4;x<=82;x+=1.7*r){
    if(((x-50)/36)**2+(row*.43)**2<1)roe(x,36+row*8+rnd()*2,r)
   }
  }else if(has(/うに/)){
   for(let i=0;i<4;i++){
    const x=24+i*17;oval(x,36,11,17,grad(19,34,'#ffdc60','#fc8a1a','#bc4e12'),'#bb6213',1.2,.32);
    dots(x,36,8,12,15,(a,b)=>oval(a,b,1.3,2,'#ffd65596'))
   }
  }else if(has(/ミートボール|うずら/)){
   for(const x of [34,65]){oval(x,34,17,16,top,ink);oval(x-5,28,6,2,'#fff5c299')}
  }else if(!bank||has(/肉|ちらし/)){
   const chunk=has(/ぶつ|中落ち/)?8:has(/コーン|納豆/)?4:5;
   dots(50,37,32,16,has(/ぶつ/)?29:76,(x,y,i)=>{
    let tone=i%3?body:light;
    if(has(/コーン/)&&(!has(/ぶつ|ツナ|サラダ/ )||i%2))tone=i%2?'#ffcb19':'#ffe34e';
    else if(has(/オクラ|野沢菜/)&&i%3)tone='#86be37';
    else if(has(/キムチ|ラー油/)&&i%2)tone='#df4e21';
    else if(has(/かに|シーフード|海鮮|サラダ/)&&i%4===0)tone='#fff7d0';
    else if(has(/ぶつ|まぐろ/)&&!sal)tone=i%2?'#ed4054':'#ff9381';
    oval(x,y,chunk,chunk*.75,tone,dark+'77',.85,rnd()*2)
   });
   if(has(/しらす|白子|とろろ|山かけ/))dots(49,34,27,13,28,(x,y)=>oval(x,y,6,2.2,white,'#d2c4ae',1,rnd()*3));
   if(has(/ユッケ|卵黄/))roe(50,32,11,'#ffa011');
   if(has(/たく/))dots(59,36,18,10,12,(x,y)=>oval(x,y,4,3,'#ffd51c'));
   if(has(/フライ|えび天/))oval(48,34,29,15,grad(19,33,'#ffe885','#ef9921','#c4691e'),ink,1.5,-.15);
   if(has(/えび天/))path('M62 29L80 13 80 21 92 22 65 37Z','#ff5927',ink)
  }
 }else{
  path(grainBody,rice,'#754a30',1.9);
  clip(grainBody,()=>grains(50,63,40,18,89));
  if(has(/大葉|野菜|バジル/))seaweed(28,25);
  if(fishEgg){
   if(has(/大葉/))seaweed(36,32);
   oval(49,47,37,14,white,ink);
   if(has(/とろ/))oval(30,38,22,14,'#f96575',ink);
   for(let i=0;i<4;i++)for(let j=0;j<4;j++)roe(36+j*11+i%2*4,23+i*9,6);
  }else if(n==='シャリ'){oval(49,44,36,16,white,'#cdb998');grains(50,44,34,15,56)}
  else if(egg&&!fried){
   const e='M8 32L66 18L91 31L90 54L29 69L8 54Z';
   shade(e);path(e,grad(23,43,'#ffed73','#ffbb15','#e66f0a'),ink,1.8);
   path('M9 32L66 18L90 31L29 46Z','#ffdf43','#bd6e14');
   stripe('M31 53L86 40M32 59L86 46','#ffe786',2);
   if(has(/ポーク/))path('M12 32L64 15L87 26L32 43Z','#bf5145',ink);
   path('M35 25L51 21L65 35L65 75L50 79L50 41Z',nori,'#1e2920');
  }else if(has(/れんこん/)){
   oval(49,42,40,22,top,ink,2);
   for(let i=0;i<7;i++)oval(49+Math.cos(i*.898)*25,42+Math.sin(i*.898)*13,6,4,'#994f1b','#ffe8ad',2);
   oval(49,42,6,4,ink,ivory,2)
  }else if(prawn&&!fried){
   const tail='M70 36L89 16Q95 9 94 32L99 41L74 46Z';
   path(tail,'#f45725',ink,1.6);stripe('M77 38L92 27M81 40L94 38','#ffba76',2);
   for(let j=4;j>=0;j--){
    let x=25+12*j,y=44-j*2;
    oval(x,y,17-j,21-j*2,grad(y-20,37,light,body,white,body,dark),'#ae4d2f',1.15,.44);
    stripe('M'+(x-6)+' '+(y-13+j)+'q9 7 1 '+(28-2*j),'#fffcdf',3)
   }
    if(grilled) dots(45,40,24,14,26,(x,y)=>oval(x,y,2,1.2,'#8b331788'));
  }else if(f==='shell'&&has(/ほたて|貝柱/)){
   for(let x of [62,35]){oval(x,47,23,18,top,'#a56032',1.5);oval(x,38,23,15,grad(19,36,white,'#ffe7ac','#e6ac75'),'#b8743d');stripe('M'+(x-11)+' 33q8 -5 19 -3',white,3)}
    if(grilled)for(let x=23;x<=70;x+=11)stripe('M'+x+' 33l5 14','#b15823b0',2.5)
  }else if(f==='burger'){
   oval(50,43,42,23,top,ink,2);dots(49,40,36,16,42,(x,y)=>oval(x,y,2,1,'#5218097d'));
   stripe('M21 42Q25 29 48 29','#ffc486b8',3);
   if(has(/ケチャップ|てり/))stripe('M27 39L46 34 41 44 69 36',has(/ケチャップ/)?'#d72412':'#792308',5)
  }else{
   const shape=fried?'M6 46Q4 33 22 26L73 22Q94 22 91 46L72 53L21 62Q5 63 6 46Z':nigiri;
   shade(shape);path(shape,top,ink,1.8);
   clip(shape,()=>{
    if(fried){dots(50,41,47,20,128,(x,y,i)=>oval(x,y,2.7,2.2,i%3?'#ffca4c':'#fff09c','#a04a1955',.6))}
    else if(kani){
     for(let i=1;i<=5;i++)stripe('M10 '+(29+i*5)+'Q42 '+(17+i*5)+' 91 '+(24+i*5),i%2?'#ffebcc':'#d82a19',3);
    }else if(f==='octo'||has(/げそ/)){
     path('M5 46Q36 35 90 24L97 12L5 12Z','#92233a');
     for(let i=0;i<6;i++)oval(17+i*12,44-i*2,5,4,'#ffccbd','#972847',2)
    }else if(f==='eel'||f==='meat'||f==='beef'||f==='bonito'){
     for(let x=10;x<96;x+=10)stripe('M'+x+' 22l-8 37',has(/ハム|ロースト/)?'#ffdeb6a8':'#712613a0',3);
     stripe('M8 46Q47 38 92 29','#fed9969c',3)
    }else if(f==='squid'||has(/えんがわ/)){
     for(let x=7;x<98;x+=8)stripe('M'+x+' 22l-9 37','#c8967488',1.4);
     stripe('M8 47L92 25','#fffff5',4)
    }else{
     const pale=has(/とろ|サーモン|はらす/);
     for(let i=0;i<8;i++){
      const x=-8+i*(pale?15:18);
      path('M'+x+' 20q3 19 24 42l4 -2q-23 -27 -17 -41Z',pale?'#ffebc8cf':'#fff4d150')
     }
     if(f==='blue'||f==='yellow'||f==='white'){
      stripe('M0 48Q43 18 96 35',f==='blue'?'#325373':'#bd5b52',6);
      if(f==='blue')dots(52,32,40,10,32,(x,y)=>oval(x,y,2,1,'#254061ac'))
     }
    }
    if(grilled){dots(52,37,39,14,54,(x,y,i)=>oval(x,y,2.5,1.4,i%3?'#8c3a1590':'#502410b5',null,0,-.4))}
    stripe('M16 40Q34 26 69 28','#fffde3a6',3);
   });
   if(fried&&prawn)path('M73 26L92 15L90 27L98 36L76 42Z','#f06420',ink);
   if(/数の子|なす/.test(n))path('M38 27L51 24L58 77L45 80Z',nori,ink);
  }
 }
 if(has(/ねぎまぐろ$|ねぎとろ$|角切り|まぐろたたき$|海鮮盛り|海鮮たたきラー油$/)&&!isBoat) dots(48,35,29,11,22,(x,y,i)=>oval(x,y,7,5,i%2?body:light,dark,.7));
 if(has(/チーズ|モッツァレラ|バター/)){
  path('M25 32L61 20L77 32L40 48Z',has(/バター|モッツァ/)?'#fffbd5':'#ffe25d','#c4862b',1.2);
  dots(49,34,18,7,8,(x,y)=>oval(x,y,1.6,1,'#cf773b99'))
 }
 if(has(/アボカド|山わさび|わさびなす/))for(let i=0;i<3;i++){oval(40+i*11,31-i,8,15,'#bedd4f','#477424',1.6,.85);oval(39+i*11,30-i,4,9,'#e2f383',null,0,.85)}
 if(has(/マヨ|タルタル|お好みソース|グラタン|サラダ寿司/)){
  const s='M19 41L28 25L38 45L48 24L58 43L68 22L79 37';
  stripe(s,'#945c2166',6);stripe(s,has(/お好み/)?'#803310':ivory,4.4)
 }
 if(has(/オニオン|おろし|いぶりがっこ/)){
  for(let i=0;i<5;i++)oval(33+i*8,26+rnd()*8,13,5,has(/おろし/)?white:null,has(/いぶり/)?'#bd7e27':'#fff9ee',3.5,rnd()*2-1)
 }
 if(has(/麻辣|旨辛|ラー油|シラチャー|味噌/))dots(47,28,24,9,21,(x,y,i)=>oval(x,y,4,2.7,i%3?'#cf3114':'#fe831e','#8e2617',.6));
 if(has(/ねぎ|かつお|生姜|バジル|納豆|たたき|軍艦三昧/))dots(48,26,19,8,14,(x,y,i)=>oval(x,y,3.4,2.1,i%2?'#bcdc58':'#57a025','#32752d',1.3,rnd()*3));
 if(has(/ゆず|レモン|岩塩|柚子/)){
  path('M34 22L66 15Q68 37 34 22Z','#fff89c','#dda911',2.8);stripe('M46 20l-1 6M53 18l4 6',white,1.7)
 }
 if(has(/ごま|ガーリック|ペッパー|塩だれ/))dots(49,29,22,7,15,(x,y,i)=>oval(x,y,2.2,1.1,i%3?'#fbe7b9':ink,null,0,rnd()*3));
 if(has(/うに中とろ/))oval(50,29,18,9,'#f39812','#9d5216');
 if(f==='roe'&&has(/数の子/)&&!isBoat)dots(49,42,30,11,55,(x,y)=>oval(x,y,1.5,1.2,'#ffc620','#dd8e0a',.5));
 if(has(/シラチャー|チャンジャ/))stripe('M23 38L33 27L44 37L60 25L67 36','#ba2617',3);
 if(has(/コーンペッパー/))dots(48,32,23,10,18,(x,y)=>oval(x,y,3,2,'#ffda38','#a17217',.8));
 if(has(/とろぶつのせ/))dots(48,27,13,7,9,(x,y)=>oval(x,y,6,5,'#ea5266','#b8323d'));
 return canvas
}

// Tuning in game units. Each row is mass, restitution, grip, compliance and topping color.
const tuning={
 tuna:[1.14,.42,.43,.74,'#de374e'],bonito:[1.17,.45,.46,.63,'#96363a'],
 salmon:[1.11,.39,.26,.83,'#fc7741'],white:[.98,.52,.38,.61,'#ffe3ce'],
 yellow:[1.25,.44,.31,.69,'#f0a493'],blue:[1.07,.54,.33,.6,'#7a98ac'],
 eel:[1.32,.31,.6,.78,'#ac5221'],ebi:[.97,.63,.51,.52,'#ff7644'],
 crab:[.94,.38,.59,.74,'#e66643'],squid:[1.19,.82,.24,.44,'#edebe8'],
 octo:[1.31,.74,.66,.48,'#ac4060'],shell:[1.17,.56,.41,.55,'#edbf97'],
 roe:[.92,.27,.63,.99,'#ff6719'],meat:[1.33,.42,.54,.58,'#c16d4e'],
 beef:[1.43,.41,.48,.59,'#a94238'],burger:[1.53,.34,.69,.83,'#84401d'],
 egg:[.86,.58,.65,.92,'#ffce23'],veg:[.81,.46,.57,.61,'#77a940'],
 fried:[1.22,.55,.75,.46,'#eba032'],gfish:[1.09,.31,.65,.92,'#df5761'],
 gsea:[1.08,.35,.65,.88,'#faaf82'],gsalad:[1.19,.29,.69,.94,'#f4d495'],
 roll:[.79,.61,.42,.48,'#c8313c'],hand:[.87,.43,.57,.62,'#d95349'],
 inari:[1.27,.23,.68,.98,'#d48524'],wrap:[.96,.33,.55,.82,'#fb9580']
};
const {shops,groups,recipes}=sushiMenu();
const book={shops,groups,items:recipes.map(recipe=>({recipe,name:recipe.name,group:recipe.category}))};
const colors=[[/いくら|とびこ/,'#ff590e'],[/うに|コーン|たくあん|しんこ|かずのこ|数の子/,'#ffb718'],
 [/納豆|かにみそ|牛カルビ/,'#97521d'],[/かっぱ巻|きゅうり|おくら|オクラ|わさび巻/,'#73b639'],
 [/サーモン|はらす/,'#ff7940'],[/ねぎとろ|まぐろたたき|中とろ|大とろ|びん/,'#ff8291'],[/いか|しらす/,'#f9ede1'],
 [/えび|かに/,'#ff8c64'],[/まぐろ|鉄火|かつお/,'#d9304b'],[/たまご|玉子/,'#ffcc1b']];
for(const [i,r] of recipes.entries()){
 const n=r.name,f=r.family;
 let [mass,bounce,grip,soft,base]=tuning[f];
 const boat=/軍艦|包み/.test(n),roll=f==='roll',big=/大切|二枚|特大|ダブル|一本|大えび|ジャンボ|三昧|山盛/.test(n);
 if(big){mass+=.27;grip+=.06}
 if(/とろ|はらす|油霜|バター|アボカド/.test(n)){grip-=.1;soft+=.1;mass+=.05}
 if(/天ぷら|天$|揚げ|フライ/.test(n)){grip+=.11;bounce+=.06;mass+=.12;base='#efa63c'}
 if(/炙り|焼き|焦がし/.test(n)){grip+=.05;bounce+=.04;soft-=.09}
 if(/漬け|熟成|たたき/.test(n)){soft+=.09;bounce-=.06;grip-=.04}
 if(/チーズ|マヨ|サラダ/.test(n)){mass+=.13;bounce-=.08;soft+=.12}
 if(/納豆|とろろ|オクラ|めかぶ/.test(n)){grip+=.25;bounce-=.12;soft+=.18}
 if(/ねぎ|大葉|オニオン|わさび|ゆず|レモン/.test(n)){mass+=.04;grip+=.025}
 if(/いくら|うに/.test(n)&&!boat)mass+=.08;
 const bounded=(v,cap=2)=>+Math.max(.09,Math.min(cap,v)).toFixed(3);
 mass=bounded(mass);bounce=bounded(bounce,.9);grip=bounded(grip,.94);soft=bounded(soft,1.25);
 base=colors.find(([re])=>re.test(n))?.[1]||base;
 const tag=bounce>=.66?'高反発':grip>=.77?'粘り強い':grip<.32?'よく滑る':mass>=1.38?'重量級':soft>=.91?'衝撃吸収':mass<.9?'軽量':roll?'転がる細巻':boat?'厚い海苔':'バランス型';
 const desc='重さ '+mass.toFixed(2)+' ／ 反発 '+Math.round(bounce*100)+' ／ 摩擦 '+Math.round(grip*100);
 Object.assign(r,{i,boat,roll,big,tag,desc,mass,bounce,grip,soft,base,hi:'#fff5d6',dark:'#71352b',
  terms:sushiQuery(sushiKeywords(book,i,n)+' 寿司 '+tag)});
}
const favorites='まぐろ サーモン いくら軍艦 えび 玉子 鉄火巻 いか うなぎ かっぱ巻 うに軍艦 ほたて 大とろ'.split(' ').map(n=>recipes.find(r=>r.name===n));
const order=Array.from(new Set([...favorites,...recipes]));
const matches=(r,q)=>q.trim().split(/\s+/).every(x=>r.terms.includes(sushiQuery(x)));
const pictures=new Map(),urls=new Map();
function icon(i){
 if(!pictures.has(i)){
  if(pictures.size>=80)pictures.delete(pictures.keys().next().value);
  pictures.set(i,sushiIcon(recipes[i]))
 }
 return pictures.get(i)
}
function url(i){
 if(!urls.has(i))urls.set(i,icon(i).toDataURL());
 return urls.get(i)
}

// Keep the menu independent of each game's keyboard controls and layout.
function pick({targets,place=0,choose,preset,caption}){
 const host=document.createElement('div');host.id='sushiMenu';
 const root=host.attachShadow({mode:'open'}),$=s=>root.querySelector(s);
 root.innerHTML=`<style>
 *{box-sizing:border-box}
 dialog{margin:auto;border:0;padding:0;width:min(792px,97vw);height:min(678px,95dvh);max-width:97vw;max-height:95dvh;
  box-shadow:0 18px 60px #08192870;border-radius:20px;color:#23364b;background:#fff8e7;font:700 15px/1.3 system-ui,sans-serif;overflow:hidden;user-select:none}
 dialog[open]{display:flex;flex-direction:column}
 dialog::backdrop{background:#0d1b32aa}
 header,footer,.filters{display:flex;gap:8px;align-items:center;padding:11px 15px;flex-wrap:wrap}
 header{background:#17344b;color:#fff6e2}h2{margin:0;font-size:20px;letter-spacing:.04em}
 button,select,input{border:1px solid #d2c5b0;color:inherit;min-width:0;min-height:38px;border-radius:10px;padding:6px 10px;font:inherit;background:white;cursor:pointer}
 select{color:#153549}button{touch-action:manipulation}
 button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #df7227;outline-offset:-2px}
 button:hover{background:#fff0c4;color:#9e341d;border-color:#d58833}
 #close{background:#ffffff14;border:1px solid #ffffff55;color:white}
 #target{flex:1;margin-left:auto;max-width:240px}
 #target:disabled{opacity:1;appearance:none;text-align:center}
 .filters{background:#f5edd8;border-bottom:1px solid #dcccb1}
 #q{flex:2;width:140px;cursor:text;font-size:16px}
 .filters select{flex:1}
 #reset{color:#805c39}
 #grid{flex:1;min-height:0;display:grid;align-content:start;overflow:auto;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;padding:12px;overscroll-behavior:contain;touch-action:pan-y}
 #grid button{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;position:relative;padding:5px;line-height:1.22;border-radius:14px;box-shadow:0 2px #e4d7bf;min-height:138px}
 #grid strong{font-size:14px;overflow-wrap:anywhere;margin-bottom:5px}
 #grid img{width:76px;height:76px;object-fit:contain}
 #grid small{margin-top:auto;letter-spacing:.04em;font-size:12px;color:#775335}
 #grid button[aria-pressed=true]{background:#fff2ca;border-color:#d45928;box-shadow:inset 0 0 0 2px #d45928}
 #grid p{grid-column:1/-1;text-align:center}
 footer{border-top:1px solid #e6d9c0;justify-content:space-between;background:#fffbf3}
 #preset{background:#ac3326;border-color:#8f2e21;color:#fff}
 #preset:hover{background:#c94931}
 #count{color:#8b321e}
 #info{font-size:13px;font-weight:600;color:#4d6475}
 @media(max-width:610px){
  header,.filters,footer{gap:5px;padding:7px 9px}
  select,button{font-size:13px;padding:5px;min-height:35px}
  h2{font-size:16px}#info{display:none}
  .filters{display:grid;grid-template-columns:1fr 1fr auto}#q{grid-column:1/3;width:100%}#reset{grid-row:1;grid-column:3}.filters select:last-of-type{grid-column:2/4}
  #grid{grid-template-columns:repeat(3,minmax(0,1fr));padding:7px;gap:6px}
  #grid button{min-height:117px}#grid strong{font-size:12px}#grid img{width:61px;height:61px}
  #grid small{font-size:11px}
 }
 @media(max-height:500px){header,.filters,footer{padding:4px 9px}button,select,input{min-height:31px;padding:4px}#grid button{min-height:110px}#grid img{width:58px;height:58px}#info{display:none}}
 </style>
 <dialog aria-label="寿司のお品書き">
 <header><h2>寿司のお品書き</h2><select id="target" aria-label="変更する場所"></select><button id="close">閉じる ×</button></header>
 <div class="filters"><input id="q" type="search" placeholder="ネタを検索" aria-label="寿司を検索">
 <select id="shop" aria-label="寿司店"><option value="">全ての店</option></select>
 <select id="cat" aria-label="寿司の種類"><option value="">全ての種類</option></select><button id="reset">クリア</button></div>
 <div id="grid"></div><footer><span id="count" aria-live="polite"></span><span id="info">ネタを選ぶと反映されます</span><button id="preset"></button></footer>
 </dialog>`;
 const d=$('dialog'),grid=$('#grid'),target=$('#target'),shop=$('#shop'),cat=$('#cat'),q=$('#q');
 for(const [i,t] of targets.entries())target.add(new Option(t.label,i));
 target.value=place;target.disabled=targets.length===1;
 for(const [k,n] of Object.entries(shops))shop.add(new Option(n,k));
 groups.forEach((n,i)=>cat.add(new Option(n,i)));
 $('#preset').textContent=caption;
 const hint=()=>$('#info').textContent='ネタを選ぶと反映されます';
 function show(){
  const list=order.filter(r=>r.stores.includes(shop.value)&&(cat.value===''||r.category===+cat.value)&&matches(r,q.value));
  grid.replaceChildren();grid.scrollTop=0;hint();
  $('#count').textContent=list.length+' / '+recipes.length+' 種';
  if(!list.length)grid.innerHTML='<p>該当するネタがありません。条件を変えてください。</p>';
  const selected=targets[+target.value].i;
  let pos=0;
  function more(){
   const frag=document.createDocumentFragment();
   for(const r of list.slice(pos,pos+36)){
    const b=document.createElement('button'),img=new Image();
    img.alt='';img.src=url(r.i);img.draggable=false;
    b.dataset.item=r.i;b.setAttribute('aria-label',r.name);b.setAttribute('aria-pressed',r.i===selected);
    b.innerHTML='<strong>'+r.name+'</strong><small>'+r.tag+'</small>';b.prepend(img);
    b.title=r.desc+'　'+[...r.stores].map(k=>shops[k]).join('・');
    b.onpointerenter=b.onfocus=()=>$('#info').textContent=r.desc;
    b.onclick=()=>{d.close();choose(r,targets[+target.value])};frag.append(b)
   }
   pos+=36;grid.append(frag)
  }
  more();grid.onscroll=()=>{if(pos<list.length&&grid.scrollTop+grid.clientHeight>grid.scrollHeight-350)more()};
 }
 q.oninput=shop.onchange=cat.onchange=target.onchange=show;
 $('#reset').onclick=()=>{q.value=cat.value=shop.value='';show()};
 $('#close').onclick=()=>d.close();
 $('#preset').onclick=()=>{d.close();preset(favorites)};
 d.onclose=()=>host.remove();
 for(const type of ['keydown','keyup','pointerdown','pointerup','click'])d.addEventListener(type,e=>e.stopPropagation());
 document.body.append(host);show();d.showModal();$('#close').focus()
}

return {recipes,groups,shops,icon,url,order,matches,favorites,pick};
})();
const Roster=(()=>{
  const groups=['豆腐・大豆','豆腐の仲間','おでん・練り物','こんにゃく・寒天','餅・団子','乳製品','甘味','野菜・その他','素材','食べ物','スポーツ・雑貨'];
  // Physical profiles are tuned in desk units. Grip and drag increase together.
  const families=[
    [1.04,.34,.55,.88],[.89,.32,.54,1.05],[1.06,.62,.48,.59],
    [.99,.78,.25,.72],[1.18,.39,.78,.91],[1.08,.3,.38,.57],
    [.81,.45,.51,1.02],[1.08,.36,.56,.73]
  ];
  const specials={
    1:[.68,.73,.65,.94],2:[1.18,.78,.39,.62],3:[1.29,.55,.75,.63],
    6:[1.48,.21,.49,.39],7:[.92,.73,.45,.48],8:[1.34,.4,.51,.78],
    11:[1,.38,.46,1],12:[1.09,.52,.53,.58],13:[1.23,.58,.55,.37],
    53:[.81,.26,.12,.84],58:[.86,.71,.36,1.19],59:[.75,.86,.75,.89],
    81:[1.15,.24,.04,.35],84:[.68,.55,.4,1.2],90:[.52,.81,.58,1.15],
    111:[.83,.17,.19,1.31],114:[1.65,.29,.68,.5],146:[.88,.56,.51,.93],147:[.7,.4,.7,.84]
  };
  const circular=new Set([4,5,6,9,15,16,19,34,35,40,42,43,45,48,53,61,63,65,67,68,70,71,74,76,77,78,82,84,85,86,87,88,89,90,101,102,110,111]);
  const elongated=new Set([7,10,37,44,46,50,52,57,60,69,75,91,92,93,94,104,107,109]);
  const list=[{id:0,name:'消しゴム',group:8,mass:1,bounce:.68,drag:1,soft:.04,r:0,hx:81,hy:36}];
  for(const [id,name,group,cost,...props] of materials) {
    let [mass,bounce,grip,soft]=props.length?props:(specials[id]||families[group]);
    if(!props.length && !specials[id]){
      mass+=Math.min(6,cost-3)*.042+(id%5-2)*.024;
      bounce+=(id%7-3)*.026;
      grip+=(id%3-1)*.049;
    }
    const round=circular.has(id)||(id>=116&&id<=145);
    const size=Math.min(62,Math.round(51+7*(mass-1)+(id%4)));
    const r=round?size:0;
    const [hx,hy]=round?[size,size]:elongated.has(id)?[73,36]:[size+3,size-4];
    const drag=.55+grip*.92;
    list.push({id,name,group,hx,hy,r,mass,bounce,drag,soft});
  }
  // Coordinates are measured from the centre of mass. A sleeve, iron core
  // or weight can move it away from the centre of the visible outline.
  groups.push('消しゴム','ゴム・樹脂','金属','キャップ・のり');
  list[0].group=11;list[119].magnet=1;list[119].group=13;list[119].trait='磁石に引かれる';list[120].group=12;
  function part(name,group,model,shape,hx,hy,mass,bounce,drag,color,trait,extra={}){
    const id=list.length,r=shape==='disc'?hx:0;
    const p={id,name,group,model,shape,hx,hy,r,mass,bounce,drag,color,trait,soft:.07,cx:0,cy:0,...extra};
    const X=hx,Y=hy;
    if(shape==='tri')p.hulls=[[[0,-Y],[X,Y],[-X,Y]]];
    if(shape==='hex')p.hulls=[[[-X,0],[-X*.58,-Y],[X*.58,-Y],[X,0],[X*.58,Y],[-X*.58,Y]]];
    if(shape==='cut')p.hulls=[[[-X,-Y],[X*.41,-Y],[X,Y*.12],[X,Y],[-X,Y]]];
    if(shape==='L')p.hulls=[[[-X,-Y],[-.28*X,-Y],[-.28*X,Y],[-X,Y]],[[-.28*X,Y*.26],[X,Y*.26],[X,Y],[-.28*X,Y]]];
    if(shape==='diamond')p.hulls=[[[0,-Y],[X,0],[0,Y],[-X,0]]];
    if(shape==='wedge')p.hulls=[[[-X,-Y],[X,-Y*.3],[X,Y*.3],[-X,Y]]];
    if((p.cx||p.cy)&&!p.hulls&&!r)p.hulls=[[[-X,-Y],[X,-Y],[X,Y],[-X,Y]]];
    if(p.hulls)p.hulls=p.hulls.map(poly=>poly.map(([x,y])=>[x-p.cx,y-p.cy]));
    list.push(p);
  }
  const er=(name,shape,x,y,m,b,d,col,trait,opts)=>part(name,11,'eraser',shape,x,y,m,b,d,col,trait,opts);
  er('極細消しゴム','box',85,15,.46,.6,.86,'#258795','細い隙間を通せる');
  er('ジャンボ消しゴム','box',86,54,1.84,.52,1.24,'#303f8d','大きくて重い');
  er('ミニ消しゴム','box',39,24,.35,.65,.8,'#ef5a74','軽くて速い');
  er('正方形消しゴム','box',53,53,1.15,.69,1.06,'#279d76','四隅で回転を狙う');
  er('丸消しゴム','disc',51,51,.83,.77,.78,'#44a99e','なめらかに転がる');
  er('三角消しゴム','tri',65,52,.81,.62,.92,'#ef9646','頂点で弾く',{cy:17});
  er('六角消しゴム','hex',68,49,1.04,.72,.88,'#695abc','六面で跳ね返す');
  er('Ｌ字消しゴム','L',60,53,.82,.5,1.02,'#298ccb','内角に引っ掛ける',{cx:-14,cy:12});
  er('角欠け消しゴム','cut',67,40,.88,.56,1.02,'#716dbf','斜面で受け流す',{cx:-6,cy:3});
  er('砂消しゴム','box',68,35,1.26,.29,1.8,'#a35636','高摩擦で止まる');
  er('透明消しゴム','box',70,33,.81,.73,.54,'#00aeca','よく滑る',{clear:true});
  er('片重り消しゴム','box',77,36,1.38,.62,.93,'#215692','鉄芯が右に偏る',{cx:32,magnet:.72});
  er('くさび消しゴム','wedge',73,42,.79,.67,.84,'#c74a68','太い側が重い',{cx:-13});
  er('ひし形消しゴム','diamond',75,46,.7,.78,.95,'#177973','鋭角が回り込む');
  const rubber=(n,x,m,b,d,c,t,extra)=>part(n,12,'rubber','disc',x,x,m,b,d,c,t,{soft:.73,...extra});
  rubber('スーパーボール',44,.55,.99,.62,'#e44064','高反発で跳ねる');
  rubber('シリコンゴム',55,1.14,.34,1.69,'#5e818e','衝撃を吸収');
  rubber('スポンジゴム',49,.36,.42,1.32,'#eaaa3e','軽くてつぶれる');
  part('防振ゴム',12,'pad','box',58,43,1.67,.08,2.22,'#27384c','ほとんど弾まない',{soft:.49});
  part('フッ素樹脂',12,'pad','disc',52,52,.89,.53,.24,'#d7ebef','超低摩擦');
  const metal=(n,shape,x,y,m,b,d,c,t,magnet,cx=0)=>part(n,13,'metal',shape,x,y,m,b,d,c,t,{magnet,cx,soft:0});
  metal('鉄の円盤','disc',53,53,2.18,.55,.8,'#758796','磁石に強く引かれる',1.4);
  metal('六角ナット','hex',59,49,1.92,.64,.86,'#597288','鉄製・磁力が効く',1.15);
  metal('アルミ板','box',71,40,.94,.65,.52,'#9ebdca','軽量・非磁性',0);
  metal('真鍮のおもり','disc',55,55,2.56,.37,1.18,'#c7903f','重く動きにくい',0);
  metal('銅の延べ棒','box',73,30,2.22,.48,.83,'#c97755','細身・非磁性',0);
  metal('偏心鉄板','box',72,36,2.05,.57,.76,'#465a71','左側に鉄のおもり',1.25,-29);
  part('ペットボトルの蓋',14,'cap','disc',48,48,.31,.8,.48,'#159aae','軽くて遠くまで滑る');
  part('逆さの蓋',14,'cap','disc',48,48,.31,.66,.92,'#ea624b','縁が机に触れる',{open:true});
  part('王冠キャップ',14,'cap','disc',45,45,.51,.72,.67,'#e8b73b','鉄製・磁力が効く',{magnet:1.1});
  part('スティックのり',14,'glue','box',70,28,1.08,.31,1.37,'#6d51af','粘着の跡が残る',{trail:'glue',cx:-9});
  part('ろうそく',14,'wax','box',64,25,.71,.43,.64,'#e4ba5f','滑るろうの跡が残る',{trail:'wax'});
  list[116].trail='slime';
  part('棒磁石',13,'magnet','box',78,29,1.38,.55,.76,'#ec3746','赤がN極、青がS極。鉄を引き、同極は反発、異極は吸引',{magnet:1.08,soft:0});
  const featured=[0,159,178,153,155,173,162,167,169,172,166,176,177,148,149,152,116,11,12,84,2,53,111,8,9,146,147,119,117,124,134,142,144];
  const sushiStart=list.length;
  groups.push('寿司');
  for(const sushi of Sushi.recipes){
    const {name,boat,roll,big,mass,bounce,soft,grip,tag,family}=sushi;
    const round=roll||family==='hand', hx=(round?46:boat?56:68)+(big?6:0),hy=round?hx:(boat?43:38)+(big?3:0);
    const section=[+(hx*.56).toFixed(2),(round?21:boat?22:family==='egg'?17:15)+(big?3:0),+(hy*.56).toFixed(2)];
    list.push({id:list.length,name,group:groups.length-1,hx,hy,r:round?hx:0,mass,bounce,drag:.55+grip*.92,soft,trait:tag,sushi,section});
  }
  featured.splice(1,0,...Sushi.favorites.slice(0,5).map(r=>sushiStart+r.i));
  return {groups,list,featured,sushiStart};
})();
if(typeof module!=='undefined')module.exports=Roster;
