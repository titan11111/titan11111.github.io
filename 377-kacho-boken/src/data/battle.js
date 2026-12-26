// 数値はすべて仮。ここだけ直せばバランスが変わる
export const BAGS=[ {lv:1,name:'使い古した通勤カバン',atk:8,skill:null}, {lv:2,name:'補強された業務カバン',atk:15,skill:'spin'}, {lv:3,name:'百戦錬磨の業務カバン',atk:26,skill:'impact'}, {lv:4,name:'伝説の出張カバン',atk:42,skill:'final'} ];
export const MASTERY=[0,3,14,30], MAX_BAG=2;   // Lv3以降は次の章から
export const GAUGE={ atk:12, skill:18, hurt:8, weak:10 };
export const HEROES={
  kacho:{ name:'課長', hp:100, sp:20, spd:10, skills:['think','spin'], special:'final' },
  tetsu:{ name:'鉄さん', hp:130, sp:16, spd:7, atk:17, weapon:'大工の木づち', skills:['crush','sumi','cover'], special:'muneage' },
  chigusa:{ name:'千草さん', hp:92, sp:28, spd:9, atk:11, weapon:'木の薬箱', skills:['heal','cure','bitter'], special:'tokusei' },
  akari:{ name:'灯さん', hp:96, sp:26, spd:11, atk:13, weapon:'検電ドライバー', skills:['denki','breaker','battery'], special:'itten' },
  hama:{ name:'浜さん', hp:126, sp:18, spd:8, atk:16, weapon:'大物用のつりざお', skills:['toami','ippon','amikiri'], special:'tairyo' },
  fuku:{ name:'福さん', hp:118, sp:24, spd:6.8, atk:13, weapon:'鉄のフライパン', skills:['bento','teppan','spice'], special:'ranbu' },
  miya:{ name:'宮さん', hp:104, sp:30, spd:7.6, atk:11, weapon:'大きなおおぬさ', skills:['harae','kekkai','suzu'], special:'hachiho' } };
export const SKILLS={
  think:{name:'戦況分析',sp:3,desc:'相手をよく見る。次の動きがわかる',target:1},
  spin:{name:'振り回し',sp:5,desc:'カバンを回して3回当てる',hits:3,rate:.52,target:1,needBag:2},
  crush:{name:'粉砕ハンマー',sp:5,desc:'重い一撃。かたい装甲をこわす',rate:1.45,target:1},
  sumi:{name:'墨打ち',sp:3,desc:'先に動いて、相手に墨の線を引く。次の一撃がよく効く',rate:1.7,target:1},
  cover:{name:'筋交い',sp:3,share:.6,desc:'角材を組んで仲間への攻撃を受け止める。全員への大技も弱める'},
  heal:{name:'手当て',sp:4,heal:48,ally:1,desc:'仲間1人の体力を48もどす'},
  cure:{name:'塗り薬',sp:4,heal:16,desc:'やけどと泡を落とし、全員の体力を16もどす'},
  bitter:{name:'苦い粉薬',sp:4,rate:.55,desc:'先に動いて、相手に飲ませる。次の攻撃が弱くなる',target:1},
  denki:{name:'電撃',sp:4,rate:1.25,wet:1.9,desc:'びりっと一撃。ぬれた相手には、とてもよく効く',target:1},
  breaker:{name:'ブレーカー落とし',sp:5,rate:.8,desc:'機械の電源を落とす。大技の準備中なら、止めて動けなくする',target:1},
  battery:{name:'予備バッテリー',sp:3,give:11,ally:1,desc:'仲間1人の気力を11もどす'},
  harae:{name:'おはらい',sp:4,rate:.8,desc:'敵の結界を全部やぶり、仲間の大凶も消す',target:1},
  kekkai:{name:'結界',sp:5,wall:1,rate:.4,desc:'先に動いて全員を光の壁で包む。次に受ける1回が、とても弱くなる'},
  suzu:{name:'鈴の音',sp:5,heal:24,desc:'すんだ音で、全員の体力を24もどす'},
  toami:{name:'投げ網',sp:4,rate:.7,soft:.7,desc:'先に動いて網をかける。小さな敵は動けず、大きな敵も次の攻撃が弱まる',target:1},
  ippon:{name:'一本釣り',sp:5,rate:1.3,big:2,desc:'つり上げてたたきつける。大技の準備中の相手に、とてもよく効く',target:1},
  amikiri:{name:'網切り',sp:2,heal:24,desc:'網に捕まった仲間をすぐに助け、体力を24もどす'},
  bento:{name:'栄養弁当',sp:4,heal:26,up:3,ally:1,desc:'仲間1人の体力を26もどし、3ターンのあいだ攻撃を強くする'},
  teppan:{name:'鉄板焼き',sp:5,rate:.85,soft:2,desc:'敵全員をじゅうっと焼く。かたい装甲も、熱でやわらかくなる'},
  spice:{name:'ぴり辛一味',sp:4,gauge:30,ally:1,desc:'仲間1人の必殺ゲージを30ふやす'},
};
export const SPECIALS={ hachiho:{name:'八方守護陣',base:50,rate:1.4,all:1,wall:3,cure:1,desc:'必殺技。八つの光で敵全員を打ち、仲間を3回ぶんの結界で守る。大凶も消える'}, final:{name:'最終決裁',base:72,rate:1.2,desc:'必殺技。金色のカバンを振り下ろす'}, muneage:{name:'大棟上げ',base:64,rate:1.2,all:1,heal:25,desc:'必殺技。敵の頭上に家の骨組みを建てて棟木を落とす。もちまきで味方も回復'}, tokusei:{name:'特製処方',base:50,rate:1.4,all:1,heal:60,cure:1,desc:'必殺技。大きな薬研で敵全員をひきつぶし、できた薬で味方を回復。やけども治る'}, itten:{name:'一斉点灯',base:56,rate:1.5,all:1,sp:10,wet:1.35,desc:'必殺技。町じゅうの明かりを一度に灯す。敵全員に大きな一撃、仲間の気力も10もどる'}, tairyo:{name:'大漁水龍陣',base:62,rate:1.4,all:1,soak:3,desc:'必殺技。海の水を竜に変えて敵全員にぶつける。相手はびしょぬれになる'}, ranbu:{name:'灼熱鉄板乱舞',base:54,rate:1.5,all:1,heal:30,up:3,desc:'必殺技。大きな鉄板で敵全員を焼き、できた料理で味方の体力と攻撃を上げる'} };
export const COMBO={ pair:['kacho','tetsu'], name:'くさび打ち決裁', sp:4, base:78, need:10, split:[.18,.24,.58], desc:'課長のカバンを相手のすき間にかませ、鉄さんが3回打ち込む' };
export const ITEMS={ drink:{name:'栄養ドリンク',heal:45,ally:1,desc:'体力を45もどす'}, candy:{name:'のど飴',sp:12,ally:1,desc:'気力を12もどす'} };
export const KEK=.35, KYO=2;   // 結界：受ける力が35%に（1回当たると1枚やぶれる）。大凶：職業技が使えない番の数
export const BURN={dmg:6,turns:3}, AWA={turns:3,rate:.6}, WET=2, UP=1.4, NET={hp:58,struggle:16}, BARE=1.25;   // 泡：攻撃が6割に。ぬれ：電気がよく効く
export const FOES={
  jihan:{ name:'暴走自販機', hp:300, spd:6, boss:1, can:{dmg:[4,6],shots:[3,4],shotsAngry:[4,5]}, claw:{dmg:[11,15]}, blast:{dmg:[42,48]}, stunRate:1.6, guard:{normal:.4,blast:.22},
    loop:[['can','claw','charge'],['claw','can','charge'],['can','charge'],['can','claw','can','charge']] },
  kan:{ name:'コロコロ缶', hp:26, spd:9, roll:{dmg:[6,9]}, guard:{normal:.4} },
  hie:{ name:'ひえひえ缶', hp:24, spd:8, roll:{dmg:[5,7]}, cold:{dmg:[3,5],sp:3}, guard:{normal:.4} },
  tower:{ name:'積み上げ缶タワー', hp:470, spd:5, boss:1, armor:.45, rain:{dmg:[8,12]}, slam:{dmg:[20,26]}, quake:{dmg:[24,30]}, guard:{normal:.4}, loop:[['rain','slam','wobble'],['slam','rain','wobble'],['rain','wobble']] },
  oni:{ name:'おにぎり足軽', hp:54, spd:6, acts:['thrust'], thrust:{dmg:[11,15]}, guard:{normal:.4} },
  yaki:{ name:'焼きおにぎり足軽', hp:50, spd:5, acts:['hot','thrust'], thrust:{dmg:[9,13]}, hot:{dmg:[7,10],burn:.7}, guard:{normal:.4} },
  suihan:{ name:'炊飯将軍', hp:720, spd:5, boss:1, press:[80,95], slap:{dmg:[27,34]}, rice:{dmg:[8,11],shots:[4,5],shotsAngry:[5,7]}, burst:{dmg:[66,76]}, stunRate:1.45, guard:{normal:.4,blast:.25}, loop:[['rice','slap','mushi'],['slap','rice','mushi'],['rice','mushi'],['slap','mushi']] },
  awa:{ name:'泡ぼうず', hp:62, spd:6, acts:['abuku','abuku','roll'], abuku:{dmg:[7,10]}, roll:{dmg:[12,16]}, guard:{normal:.4} },
  hasami:{ name:'はさみ虫', hp:74, spd:6.5, acts:['pinch'], pinch:{dmg:[8,11],n:2}, guard:{normal:.4} },
  sentaku:{ name:'洗濯大将', hp:1120, spd:5, boss:1, arai:{dmg:[15,20]}, susugi:{dmg:[15,19]}, hose:{dmg:[34,42]}, dassui:{dmg:[84,96]}, stunRate:1.45, guard:{normal:.4,blast:.25}, loop:[['arai','susugi','mawaru'],['hose','arai','mawaru'],['susugi','hose','mawaru'],['arai','hose','mawaru']] },
  tako:{ name:'タコつぼ坊', hp:80, spd:6, acts:['ink','roll'], ink:{dmg:[8,11],g:12}, roll:{dmg:[13,17]}, guard:{normal:.4} },
  buoy:{ name:'暴れブイ', hp:92, spd:5.5, acts:['bound'], bound:{dmg:[17,23]}, guard:{normal:.4} },
  gyokaku:{ name:'全自動漁獲マシン', hp:1220, spd:5, boss:1, press:[120,135], ami:{dmg:[8,12]}, tsuri:{dmg:[46,54]}, hook:{dmg:[28,35]}, koori:{dmg:[14,18]}, marugoto:{dmg:[78,90]}, stunRate:1.45, guard:{normal:.4,blast:.25}, loop:[['koori','ami','tsuri','funakura'],['hook','ami','tsuri','funakura'],['koori','hook','funakura'],['ami','tsuri','koori','funakura']] },
  cone:{ name:'三角コーン兵', hp:88, spd:6, acts:['ram'], ram:{dmg:[15,20]}, guard:{normal:.4} },
  drumkan:{ name:'ころがりドラム缶', hp:110, spd:5, acts:['oil','roll'], oil:{dmg:[10,14],burn:.7}, roll:{dmg:[18,23]}, guard:{normal:.4} },
  kouji:{ name:'万能工事ロボ', hp:1160, spd:5, boss:1, armor:.6, plate:140, drill:{dmg:[17,21],n:2}, dig:{dmg:[15,19]}, conc:{dmg:[16,21]}, kaishu:{dmg:[80,92]}, stunRate:1.4, guard:{normal:.4,blast:.25}, loop:[['dig','drill','zangyo'],['conc','dig','zangyo'],['drill','conc','zangyo'],['conc','drill','dig','zangyo']] },
  komainu:{ name:'こま犬ロボ', hp:104, spd:7, acts:['kamu'], kamu:{dmg:[17,23]}, guard:{normal:.4} },
  chochin:{ name:'ちょうちん番', hp:72, spd:8, acts:['hidama'], hidama:{dmg:[12,17],burn:.4}, guard:{normal:.4} },
  sanpai:{ name:'自動参拝マシン', hp:1050, spd:5, boss:1, kek:3, press:[120,135], saisen:{dmg:[7,10],shots:[5,6],shotsAngry:[6,7]}, kuji:{dmg:[15,19]}, torii:{dmg:[29,36]}, taigan:{dmg:[76,88]}, stunRate:1.4, guard:{normal:.4,blast:.25}, loop:[['saisen','kuji','ogamu'],['torii','hari','ogamu'],['kuji','saisen','ogamu'],['torii','kuji','hari','ogamu']] },
  kikan:{ name:'超合体発明機関車', hp:1680, spd:5, boss:1, press:[135,150], kancan:{dmg:[8,11],shots:[5,6],shotsAngry:[6,7]}, joki:{dmg:[16,20],burn:.6}, ami:{dmg:[12,16]}, tsuri:{dmg:[34,40]}, hook:{dmg:[22,28]}, fumi:{dmg:[30,37]}, kuji:{dmg:[15,19]}, tokkyu:{dmg:[78,90]}, stunRate:1.35, guard:{normal:.4,blast:.25}, loop:[['kancan','joki','hassha'],['ami','tsuri','hassha'],['fumi','kuji','hassha'],['joki','hari','fumi','hassha'],['kancan','ami','tsuri','hassha']] } };
export const NOTES={
  can:'缶ジュースを連射する。1発は軽い', claw:'鉄の爪で「お釣り」を押しつける', charge:'煙突の煙と赤い目は、大技の前ぶれ',
  blast:'溜めた次は「あったか〜い」大噴射。防御で小さくできる', stun:'大噴射のあとは売り切れ。このとき大きく効く', cancel:'溜めている間に最終決裁を当てると、大噴射が止まる' };
export const NOTES2={
  roll:'コロコロ缶は、ころがって体当たりする', cold:'ひえひえ缶の冷気は、気力をうばう', armor:'缶タワーはつぶれた缶の装甲でかたい',
  break:'粉砕ハンマーなら、装甲をこわせる', wobble:'大きくゆれたら、次は全員に倒れかかる', combo:'くさび打ち決裁は、装甲があってもよく効く', sumi:'墨の線を引いた相手には、次の一撃がよく効く', brace:'筋交いは横ゆれに強い。全員への大技も弱められる',
  thrust:'おにぎり足軽の竹串は、まっすぐ1人をねらう', hot:'焼きおにぎりの突きは、やけどすることがある。塗り薬で治る', slap:'将軍のしゃもじは重い。体力の少ない人は防御', rice:'米つぶは、ばらばらに飛んでくる',
  mushi:'蒸らしの間に集中攻撃すると、フタが開いて大技が止まる', burst:'炊きあがりの湯気は全員に当たり、やけどする。防御すれば、やけどしない', lid:'フタが開いた将軍は、しばらく動けない。攻めどき', bitter:'苦い粉薬を飲んだ相手は、次の攻撃が弱くなる' };
export const NOTES3={
  abuku:'泡がつくと、手がすべって攻撃が弱くなる。塗り薬で落とせる', pinch:'はさみ虫は、2回はさんでくる', arai:'「洗い」は泡だらけにしてくる', susugi:'「すすぎ」は全員に当たるが、泡も落ちる。大将もびしょぬれになる',
  wet:'ぬれた相手には、電撃がとてもよく効く', mawaru:'ドラムが回りはじめたら、次は「脱水」。いまならブレーカー落としで止められる', dassui:'「脱水」は全員をふき飛ばす。止められないときは防御', trip:'ブレーカーが落ちた大将は、しばらく動けない。攻めどき', hose:'排水ホースの一撃は重い' };

export const NOTES4={ ink:'タコつぼ坊の墨は、必殺ゲージをへらす', bound:'暴れブイの体当たりは重い', ami:'網に捕まると動けない。みんなで攻撃すれば、網がゆるんで助け出せる', tsuri:'網に捕まったままだと、つり上げられて大ダメージ', rescue:'攻撃を当てつづけると、網から仲間を助け出せた', koori:'「氷づけ」は全員に当たる', hook:'大きなつり針の一撃は重い',
  funakura:'船倉の口が開いたら、次は「丸ごと水揚げ」。いま集中攻撃すれば、口がつまって止まる', marugoto:'「丸ごと水揚げ」は全員に大ダメージ。止められないときは防御', jam:'口がつまったマシンは、しばらく動けない。攻めどき', toami:'投げ網をかけると、小さな敵は動けなくなる' };
export const NOTES5={ ram:'三角コーン兵は、まっすぐ突っこんでくる', oil:'ドラム缶の油で、やけどすることがある', plate:'しま模様の鉄板は、攻撃を半分ほどはじく。当てつづければ、はがれる', bare:'鉄板がはがれると、動力炉がむき出しになる。攻めどき', drill:'ドリルは2回当たる', dig:'バケットの土は、全員に当たる', conc:'コンクリートがつくと、体が重くて攻撃が弱くなる',
  zangyo:'「残業」が始まったら、次は「大改修」。いま鉄板をはがせば止まる', kaishu:'「大改修」は全員に大ダメージ。止められないときは防御', teppan:'熱した鉄板は、やわらかくなってはがれやすい' };

export const NOTES6={ kek:'結界がある間は、力がほとんど通らない。1回当てるごとに1枚やぶれる。何回も当てる技か、おはらいが効く', kuji:'「大凶」を引くと、職業技が使えない。おはらいか塗り薬で消える', torii:'「鳥居落とし」は重い一撃', saisen:'お賽銭は、ばらばらに飛んでくる', ogamu:'「大願」の準備を始めたら、次は「大願成就」。いま集中攻撃すれば、願いがつまって止まる', taigan:'「大願成就」は全員に大ダメージ。止められないときは、結界か防御', tsumari:'願いがつまったマシンは、しばらく動けない。攻めどき', kamu:'こま犬ロボのかみつきは痛い', hidama:'ちょうちん番の火の玉は、やけどをさせる' };
export const NOTES7={ kancan:'機関車の缶は、自販機と同じ。ばらばらに飛んでくる', joki:'機関車の蒸気は2人にとどく。やけどに注意', fumi:'「踏切」は、いちばん元気でない人にも落ちてくる。重い一撃', hassha:'「発車準備」の次は「超特急」。いま集中攻撃すれば、脱線して止まる', tokkyu:'「超特急」は全員に大ダメージ。止められないときは、結界か防御', dassen:'脱線した機関車は、しばらく動けない。攻めどき', zenin:'発明品たちも、町の人も、みんなで応援に来てくれた' };
