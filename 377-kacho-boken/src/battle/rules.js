// 戦闘のルールだけ。画面・音・時間のことは何も知らない（演出を飛ばしても結果は同じ）
// 味方は1〜4人、敵は何体でも。全員の行動を先に受け取り、素早さ順に解決する
import {BAGS,MASTERY,MAX_BAG,GAUGE,HEROES,SKILLS,SPECIALS,COMBO,ITEMS,FOES,BURN,AWA,WET,UP,NET,BARE,KEK,KYO} from '../data/battle.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), ri=(r,[a,b])=>a+Math.floor(r()*(b-a+1));
export const newHero=(id,o={})=>{ const h=HEROES[id]; return {id,name:h.name,hp:h.hp,mhp:h.hp,sp:h.sp,msp:h.sp,g:0,bag:1,mast:0,...o} };
// o={party:[newHero…], foes:['kan',…], items:{}, bond:数, levelInBattle:腕だめしだけtrue, notes:{}}
export function newBattle(o={}){ return { turn:1, over:null, notes:{...o.notes}, fled:false, trial:!!o.trial, bond:o.bond||0, items:{drink:2,candy:1,...o.items}, used:{special:0,item:0,guard:0,combo:0}, drops:{},
  party:(o.party||[newHero('kacho')]).map(p=>({...p})), foes:(o.foes||['jihan']).map((kind,i)=>({i,kind,name:FOES[kind].name,hp:FOES[kind].hp,mhp:FOES[kind].hp,mode:'normal',queue:[],round:0,next:null,armor:FOES[kind].armor?1:0,plate:FOES[kind].plate||0,kek:FOES[kind].kek||0})), noFlee:(o.foes||['jihan']).some(k=>FOES[k].boss) } }
const PRESS=['mushi','open','ogamu','hassha'];
export const alive=l=>l.filter(x=>x.hp>0);
export const atkOf=p=>p.id==='kacho'?BAGS[p.bag-1].atk:HEROES[p.id].atk;
export const canAct=p=>p.hp>0&&!p.net;
export const partner=(s,i)=>{ const id=s.party[i].id; return COMBO.pair.includes(id)?s.party.findIndex((x,j)=>j!==i&&COMBO.pair.includes(x.id)&&x.hp>0&&!x.net):-1 };
export function canUse(s,i,c){ const p=s.party[i]; if(s.over||!p||p.hp<=0||p.net)return false;
  if(c==='attack'||c==='guard')return true; if(c==='flee')return !s.noFlee; if(c==='special')return p.g>=100;
  if(c==='combo'){ const q=s.party[partner(s,i)]; return !!q&&!p.kyo&&!q.kyo&&s.bond>=COMBO.need&&p.sp>=COMBO.sp&&q.sp>=COMBO.sp }
  if(SKILLS[c]&&p.kyo)return false;
  if(SKILLS[c])return HEROES[p.id].skills.includes(c)&&p.sp>=SKILLS[c].sp&&(c!=='heal'||s.party.some(x=>x.hp>0&&x.hp<x.mhp))&&(c!=='cure'||s.party.some(x=>x.hp>0&&(x.hp<x.mhp||x.burn||x.awa||x.kyo)))&&(c!=='amikiri'||s.party.some(x=>x.net&&x.hp>0))&&(c!=='suzu'||s.party.some(x=>x.hp>0&&x.hp<x.mhp))&&(c!=='kekkai'||s.party.some(x=>x.hp>0&&!x.wall))&&(c!=='bento'||s.party.some(x=>x.hp>0&&!x.net))&&(c!=='spice'||s.party.some((x,j)=>j!==i&&x.hp>0&&x.g<100))&&(c!=='battery'||s.party.some((x,j)=>j!==i&&x.hp>0&&x.sp<x.msp))&&(!SKILLS[c].needBag||p.bag>=SKILLS[c].needBag);
  if(c==='drink')return s.items.drink>0&&s.party.some(x=>x.hp>0&&x.hp<x.mhp); if(c==='candy')return s.items.candy>0&&s.party.some(x=>x.hp>0&&x.sp<x.msp); return false }
function plan(s,f,r){ if(f.next)return f.next; const D=FOES[f.kind];
  if(f.kind==='jihan'){ if(f.mode==='charge')return f.next='blast'; if(f.mode==='stun')return f.next='rest' }
  if(f.kind==='suihan'){ if(f.mode==='mushi')return f.next='burst'; if(f.mode==='stun')return f.next='rest' }
  if(f.kind==='sentaku'){ if(f.mode==='mawaru')return f.next='dassui'; if(f.mode==='stun')return f.next='rest' }
  if(f.kind==='gyokaku'){ if(f.mode==='open')return f.next='marugoto'; if(f.mode==='stun')return f.next='rest' }
  if(f.kind==='kouji'){ if(f.mode==='zangyo')return f.next='kaishu'; if(f.mode==='stun')return f.next='rest' }
  if(f.kind==='sanpai'){ if(f.mode==='ogamu')return f.next='taigan'; if(f.mode==='stun')return f.next='rest' }
  if(f.kind==='kikan'){ if(f.mode==='hassha')return f.next='tokkyu'; if(f.mode==='stun')return f.next='rest' }
  if(D.acts)return f.next=D.acts[r()<.6?0:D.acts.length-1];
  if(f.kind==='tower'&&f.mode==='wobble')return f.next='quake';
  if(!D.loop)return f.next=f.kind==='hie'&&r()<.5?'cold':'roll';
  if(!f.queue.length){ f.queue=[...D.loop[f.round===0?0:1+Math.floor(r()*(D.loop.length-1))]]; f.round++ } return f.next=f.queue.shift() }
// cmds=[{i:味方の番号,c:行動,t:対象の番号}]。連携の相棒は自動で行動ずみになる。戻り値は「起きたこと」の一覧
export function resolve(s,cmds,r=Math.random){
  if(s.over||!cmds.length||cmds.some(q=>!canUse(s,q.i,q.c)))return null;
  const ev=[],P=s.party,F=s.foes; F.forEach(f=>f.hp>0&&plan(s,f,r)); P.forEach(p=>{p.guard=false;p.cover=false});
  const cp=x=>({...x}), snap=o=>{ if(o.who!=null&&o.hits)for(const h of o.hits)if(h.foe!=null)F[h.foe].sumi=0; ev.push({...o,k:cp(P[o.who??0]),e:cp(F[o.foe??0]),P:P.map(cp),F:F.map(cp),items:{...s.items}}) };
  const note=id=>{ if(!id||s.notes[id])return null; s.notes[id]=1; return id }, gain=(p,n)=>{ p.g=clamp(p.g+n,0,100) };
  const hitF=(f,base,o={})=>{ const D=FOES[f.kind],weak=f.mode==='stun'||f.mode==='broken'; let d=base*(.92+r()*.16); if(weak)d*=D.stunRate||1.35; const bare=D.plate&&!f.armor; if(bare&&!weak)d*=BARE; if(f.sumi)d*=SKILLS.sumi.rate; if(f.armor&&D.plate)f.plate-=d*(f.soft?1.8:1)*(o.plate||1); if(f.armor&&!o.pierce)d*=f.soft?.85:D.armor; let kk=0; if(f.kek>0&&!weak){ d*=KEK; f.kek--; kk=1 } d=Math.max(1,Math.round(d)); if(PRESS.includes(f.mode))f.press-=d; P.forEach(p=>{if(p.net>0)p.net=Math.max(0,p.net-d)}); f.hp=clamp(f.hp-d,f.kind==='kikan'&&!f.bou?Math.round(f.mhp*.35):0,f.mhp); if(f.hp<=0)for(const k in D.drop||{})s.drops[k]=(s.drops[k]||0)+D.drop[k]; return {foe:f.i,d,weak:weak||!!bare||!!f.sumi||!!o.pierce&&!!f.armor,sumi:!!f.sumi,hard:!!f.armor&&!o.pierce,hp:f.hp,...(kk?{kek:1,left:f.kek}:{})} };
  const pick=t=>F[t]?.hp>0?F[t]:alive(F)[0];
  const train=(p,i)=>{ if(p.id!=='kacho')return; p.mast++; if(s.trial&&p.bag<MAX_BAG&&p.mast>=MASTERY[p.bag]&&alive(F).length){ p.bag++; snap({t:'lvup',who:i,lv:p.bag}) } };
  const won=()=>{ if(alive(F).length)return false; s.over='win'; snap({t:'win'}); return true };
  const power=p=>(atkOf(p)*1.55+2)*(p.awa?AWA.rate:1)*(p.up?UP:1);
  const sellOut=(f,lid)=>{ f.mode='stun'; f.next=null; f.queue=[]; snap({t:'stun',foe:f.i,lid,note:note({suihan:'lid',sentaku:'trip',gyokaku:'jam',kouji:'bare',sanpai:'tsumari',kikan:'dassen'}[f.kind]||'stun')}) };
  const free=()=>P.forEach((p,i)=>{ if(p.net===0){ p.net=undefined; delete p.net; snap({t:'rescue',who:i,note:note('rescue')}) } });
  const peel=()=>{ for(const f of F)if(f.hp>0&&f.armor&&FOES[f.kind].plate&&f.plate<=0){ f.armor=0; f.bare=3; f.soft=0; snap({t:'peel',foe:f.i,note:note('bare')}); if(f.mode==='zangyo'){ cancelled.add(f.i); sellOut(f,1) } } };
  const cureAll=()=>P.forEach(x=>{x.burn=0;x.awa=0;x.kyo=0});

  // --- 味方
  const order=cmds.map(q=>({...q,s:(q.c==='guard'||q.c==='cover'?100:q.c==='flee'?90:q.c==='sumi'||q.c==='bitter'||q.c==='toami'||q.c==='amikiri'||q.c==='kekkai'||q.c==='harae'?80:0)+HEROES[P[q.i].id].spd})).sort((a,b)=>b.s-a.s); const done=new Set(), cancelled=new Set();
  const heroAct=q=>{ const p=P[q.i],i=q.i; if(p.hp<=0||p.net||done.has(i))return; done.add(i); let f=pick(q.t); if(!f&&!['guard','cover','drink','candy','heal','cure','amikiri','bento','spice','kekkai','suzu'].includes(q.c))return;
    if(p.kyo&&(SKILLS[q.c]||q.c==='combo'))return snap({t:'wait',who:i});
    if(q.c==='guard'){ p.guard=true; s.used.guard++; snap({t:'guard',who:i}) }
    if(q.c==='cover'){ p.sp-=SKILLS.cover.sp; p.cover=true; p.guard=true; gain(p,GAUGE.skill); snap({t:'cover',who:i}) }
    if(q.c==='sumi'){ p.sp-=SKILLS.sumi.sp; f.sumi=1; gain(p,GAUGE.skill); snap({t:'sumi',who:i,foe:f.i,note:note('sumi')}) }
    if(q.c==='bitter'){ p.sp-=SKILLS.bitter.sp; f.bitter=1; gain(p,GAUGE.skill); snap({t:'bitter',who:i,foe:f.i,note:note('bitter')}) }
    if(q.c==='heal'){ p.sp-=SKILLS.heal.sp; gain(p,GAUGE.skill); const x=P[q.t]?.hp>0?P[q.t]:alive(P).sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp)[0],b=x.hp; x.hp=clamp(b+SKILLS.heal.heal,0,x.mhp); snap({t:'heal',who:i,heals:[{who:P.indexOf(x),d:x.hp-b}]}) }
    if(q.c==='cure'){ p.sp-=SKILLS.cure.sp; gain(p,GAUGE.skill); const heals=alive(P).map(x=>{ const b=x.hp,c=!!(x.burn||x.awa||x.kyo); x.hp=clamp(b+SKILLS.cure.heal,0,x.mhp); return {who:P.indexOf(x),d:x.hp-b,cure:c} }); cureAll(); snap({t:'cure',who:i,heals}) }
    if(q.c==='harae'){ p.sp-=SKILLS.harae.sp; const n=f.kek||0; f.kek=0; const h=hitF(f,power(p)*SKILLS.harae.rate); gain(p,GAUGE.skill); const L=P.map((x,j)=>x.kyo&&x.hp>0?j:-1).filter(j=>j>=0); P.forEach(x=>x.kyo=0); snap({t:'harae',who:i,foe:f.i,hits:[h],broke:n,cured:L,dead:f.hp<=0}) }
    if(q.c==='kekkai'){ p.sp-=SKILLS.kekkai.sp; gain(p,GAUGE.skill); alive(P).forEach(x=>x.wall=Math.max(x.wall||0,SKILLS.kekkai.wall)); snap({t:'kekkai',who:i}) }
    if(q.c==='suzu'){ p.sp-=SKILLS.suzu.sp; gain(p,GAUGE.skill); snap({t:'suzu',who:i,heals:alive(P).map(x=>{ const b=x.hp; x.hp=clamp(b+SKILLS.suzu.heal,0,x.mhp); return {who:P.indexOf(x),d:x.hp-b} })}) }
    if(q.c==='denki'){ p.sp-=SKILLS.denki.sp; const wet=!!f.wet,h=hitF(f,power(p)*(wet?SKILLS.denki.wet:SKILLS.denki.rate)); if(wet)h.weak=h.shock=true; gain(p,GAUGE.skill+(wet?GAUGE.weak:0)); snap({t:'denki',who:i,foe:f.i,hits:[h],wet,dead:f.hp<=0,note:wet?note('wet'):null}) }
    if(q.c==='breaker'){ p.sp-=SKILLS.breaker.sp; const on=(f.kind==='sentaku'&&f.mode==='mawaru')||(f.kind==='jihan'&&f.mode==='charge')||(f.kind==='suihan'&&f.mode==='mushi')||['open','zangyo','ogamu','hassha'].includes(f.mode),h=hitF(f,power(p)*SKILLS.breaker.rate); gain(p,GAUGE.skill); snap({t:'breaker',who:i,foe:f.i,hits:[h],trip:on&&f.hp>0,dead:f.hp<=0}); if(on&&f.hp>0){ cancelled.add(f.i); sellOut(f,1) } }
    if(q.c==='battery'){ p.sp-=SKILLS.battery.sp; gain(p,GAUGE.skill); const L=alive(P).filter(x=>x!==p&&x.sp<x.msp),x=P[q.t]?.hp>0&&P[q.t]!==p&&P[q.t].sp<P[q.t].msp?P[q.t]:L.sort((a,b)=>a.sp/a.msp-b.sp/b.msp)[0]; if(!x)snap({t:'wait',who:i}); else { const b=x.sp; x.sp=clamp(b+SKILLS.battery.give,0,x.msp); snap({t:'battery',who:i,to:P.indexOf(x),d:x.sp-b}) } }
    if(q.c==='toami'){ p.sp-=SKILLS.toami.sp; const h=hitF(f,power(p)*SKILLS.toami.rate); gain(p,GAUGE.skill); const small=!FOES[f.kind].boss; if(f.hp>0){ if(small)f.bind=1; else f.bitter=f.bitter||2 } snap({t:'toami',who:i,foe:f.i,hits:[h],bind:small&&f.hp>0,dead:f.hp<=0,note:note('toami')}) }
    if(q.c==='ippon'){ p.sp-=SKILLS.ippon.sp; const big=['open','zangyo','mawaru','mushi','charge','ogamu','hassha'].includes(f.mode),h=hitF(f,power(p)*(big?SKILLS.ippon.big:SKILLS.ippon.rate)); if(big)h.weak=true; gain(p,GAUGE.skill); snap({t:'ippon',who:i,foe:f.i,hits:[h],big,dead:f.hp<=0}) }
    if(q.c==='amikiri'){ p.sp-=SKILLS.amikiri.sp; gain(p,GAUGE.skill); const L=P.filter(x=>x.net&&x.hp>0); snap({t:'amikiri',who:i,heals:L.map(x=>{ const b=x.hp; x.hp=clamp(b+SKILLS.amikiri.heal,0,x.mhp); x.net=0; return {who:P.indexOf(x),d:x.hp-b} })}) }
    if(q.c==='bento'){ p.sp-=SKILLS.bento.sp; gain(p,GAUGE.skill); const L=P.filter(canAct),x=P[q.t]&&canAct(P[q.t])?P[q.t]:L[0],b=x.hp; x.hp=clamp(b+SKILLS.bento.heal,0,x.mhp); x.up=SKILLS.bento.up; snap({t:'bento',who:i,to:P.indexOf(x),d:x.hp-b}) }
    if(q.c==='spice'){ p.sp-=SKILLS.spice.sp; gain(p,GAUGE.skill); const L=alive(P).filter(x=>x!==p&&x.g<100),x=P[q.t]?.hp>0&&P[q.t]!==p&&P[q.t].g<100?P[q.t]:L.sort((a,b)=>b.g-a.g)[0]; if(!x)snap({t:'wait',who:i}); else { gain(x,SKILLS.spice.gauge); snap({t:'spice',who:i,to:P.indexOf(x)}) } }
    if(q.c==='teppan'){ p.sp-=SKILLS.teppan.sp; const L=alive(F),hits=L.map(x=>hitF(x,power(p)*SKILLS.teppan.rate)); L.forEach(x=>{if(x.armor&&FOES[x.kind].plate)x.soft=SKILLS.teppan.soft}); gain(p,GAUGE.skill); snap({t:'teppan',who:i,foe:f.i,hits,soft:L.some(x=>x.soft),dead:!alive(F).length,note:L.some(x=>x.soft)?note('teppan'):null}) }
    if(q.c==='flee'){ if(r()<.8){ s.over='flee'; snap({t:'flee',who:i,ok:true}) } else snap({t:'flee',who:i,ok:false}) }
    if(q.c==='attack'){ const h=hitF(f,power(p)); gain(p,GAUGE.atk+(h.weak?GAUGE.weak:0)); snap({t:'attack',who:i,foe:f.i,hits:[h],dead:f.hp<=0,note:note(h.hard?'armor':null)}); train(p,i) }
    if(q.c==='spin'){ p.sp-=SKILLS.spin.sp; const hits=[]; for(let n=0;n<SKILLS.spin.hits;n++)if(f.hp>0||n===0)hits.push(hitF(f,power(p)*SKILLS.spin.rate)); gain(p,GAUGE.skill+(hits[0].weak?GAUGE.weak:0)); snap({t:'spin',who:i,foe:f.i,hits,dead:f.hp<=0}); train(p,i) }
    if(q.c==='crush'){ p.sp-=SKILLS.crush.sp; const pl=!!FOES[f.kind].plate,br=f.armor&&!pl; if(!pl)f.armor=0; const h=hitF(f,power(p)*SKILLS.crush.rate,{plate:2}); if(br&&f.hp>0){f.mode='broken';f.br=2} gain(p,GAUGE.skill); snap({t:'crush',who:i,foe:f.i,hits:[h],broke:!!br,dead:f.hp<=0,note:br?note('break'):null}) }
    if(q.c==='special'){ const S=SPECIALS[HEROES[p.id].special]; p.g=0; s.used.special++; const L=S.all?alive(F):[f],hits=L.map(x=>hitF(x,(S.base+atkOf(p)*S.rate)*(S.wet&&x.wet?S.wet:1))); if(S.sp)alive(P).forEach(x=>x.sp=clamp(x.sp+S.sp,0,x.msp)); const c=f.kind==='jihan'&&f.mode==='charge'&&f.hp>0; const heals=S.heal?alive(P).map(x=>{ const b=x.hp; x.hp=clamp(b+S.heal,0,x.mhp); return {who:P.indexOf(x),d:x.hp-b} }):null; if(S.cure)cureAll(); if(S.soak)L.forEach(x=>x.wet=S.soak); if(S.wall)alive(P).forEach(x=>x.wall=S.wall); if(S.up)alive(P).forEach(x=>x.up=S.up); snap({t:'special',id:HEROES[p.id].special,heals,who:i,foe:f.i,hits,cancel:c,note:c?note('cancel'):null,dead:!alive(F).length}); if(c){ cancelled.add(f.i); sellOut(f) } }
    if(q.c==='combo'){ const j=partner(s,i); if(j<0){ const h=hitF(f,power(p)); snap({t:'attack',who:i,foe:f.i,hits:[h],dead:f.hp<=0}) } else { done.add(j); p.sp-=COMBO.sp; P[j].sp=Math.max(0,P[j].sp-COMBO.sp); s.used.combo++; const pw=COMBO.base+Math.min(24,s.bond)+(atkOf(p)+atkOf(P[j]))*.6,hits=[]; for(const m of COMBO.split)if(f.hp>0)hits.push(hitF(f,pw*m,{pierce:true})); gain(p,GAUGE.skill); gain(P[j],GAUGE.skill); s.bond+=2; snap({t:'combo',who:i,with:j,foe:f.i,hits,dead:f.hp<=0,note:FOES[f.kind].armor?note('combo'):null}) } }
    if(q.c==='think'){ p.sp-=SKILLS.think.sp; gain(p,GAUGE.skill); const a=plan(s,f,r),m={rest:{suihan:'lid',sentaku:'trip',gyokaku:'jam',kouji:'bare',sanpai:'tsumari',kikan:'dassen'}[f.kind]||'stun',slam:null,rain:null,quake:'wobble'}; snap({t:'think',who:i,foe:f.i,next:a,note:note(a in m?m[a]:a)}) }
    if(q.c==='drink'||q.c==='candy'){ const I=ITEMS[q.c],g=q.c==='drink'?'hp':'sp',m='m'+g; const L=alive(P).filter(x=>x[g]<x[m]); if(!L.length||!s.items[q.c]){ snap({t:'wait',who:i}); return } const x=P[q.t]?.hp>0&&P[q.t][g]<P[q.t][m]?P[q.t]:L.sort((a,b)=>a[g]/a[m]-b[g]/b[m])[0]; s.items[q.c]--; s.used.item++; const b=x[g]; x[g]=clamp(x[g]+(I.heal||I.sp),0,x[m]); snap({t:'item',id:q.c,who:i,to:P.indexOf(x),[g==='hp'?'heal':'sp']:x[g]-b}) } };
  // --- 敵
  const foeAct=f=>{ if(f.hp<=0||cancelled.has(f.i)||!alive(P).length)return; if(f.bind){ f.bind=0; f.next=null; snap({t:'bound0',foe:f.i}); return } const D=FOES[f.kind],a=plan(s,f,r); f.next=null; const angry=f.hp<f.mhp*.5;
    const cov=P.find(p=>p.cover&&p.hp>0&&!p.net), tgt=()=>{ if(cov)return cov; const L=alive(P); return L[Math.floor(r()*L.length)] };
    const hurt=(p,d,g='normal',all=false)=>{ const wl=p.wall>0; if(wl)p.wall--; const x=Math.max(1,Math.round(d*(p.guard?D.guard[g]??D.guard.normal:1)*(all&&cov&&p!==cov?SKILLS.cover.share:1)*(f.bitter===2?SKILLS.toami.soft:f.bitter?SKILLS.bitter.rate:1)*(wl?SKILLS.kekkai.rate:1))); p.hp=clamp(p.hp-x,0,p.mhp); return {who:P.indexOf(p),d:x,hp:p.hp,mhp:p.mhp,guard:p.guard,...(wl?{wall:1}:{})} };
    const burn=(p,h)=>{ if(p.hp>0&&!p.guard){p.burn=BURN.turns;h.burn=1} return h }, out=(t,hits,o={})=>{ f.bitter=0; const w=[...new Set(hits.map(h=>h.who))]; w.forEach(i=>gain(P[i],GAUGE.hurt+(o.g||0)*(P[i].guard?1:0))); snap({t,foe:f.i,who:w[0]??0,hits,guard:hits[0]?.guard,...o}) };
    if(a==='can'){ const n=ri(r,angry?D.can.shotsAngry:D.can.shots),p=tgt(),hits=[]; for(let i=0;i<n&&p.hp>0;i++)hits.push(hurt(p,ri(r,D.can.dmg))); out('can',hits,{note:note('can')}) }
    if(a==='claw')out('claw',[hurt(tgt(),ri(r,D.claw.dmg))],{note:note('claw')});
    if(a==='charge'){ f.mode='charge'; snap({t:'charge',foe:f.i}) }
    if(a==='blast'){ f.mode='normal'; note('charge'); out('blast',alive(P).map(p=>hurt(p,ri(r,D.blast.dmg)*(P.length>1?.8:1),'blast',true)),{g:12,note:note('blast')}); if(alive(P).length)sellOut(f) }
    if(a==='rest'){ f.mode='normal'; snap({t:'rest',foe:f.i}) }
    if(a==='thrust')out('thrust',[hurt(tgt(),ri(r,D.thrust.dmg))],{note:note('thrust')});
    if(a==='hot'){ const p=tgt(),h=hurt(p,ri(r,D.hot.dmg)); if(r()<D.hot.burn)burn(p,h); out('hot',[h],{note:note('hot')}) }
    if(a==='slap')out('slap',[hurt(tgt(),ri(r,D.slap.dmg))],{note:note('slap')});
    if(a==='rice'){ const hits=[],n=ri(r,angry?D.rice.shotsAngry:D.rice.shots); for(let i=0;i<n&&alive(P).length;i++)hits.push(hurt(tgt(),ri(r,D.rice.dmg))); out('rice',hits,{note:note('rice')}) }
    if(a==='mushi'){ f.mode='mushi'; f.press=D.press[angry?1:0]; f.pmax=f.press; snap({t:'mushi',foe:f.i,note:note('mushi')}) }
    if(a==='burst'){ f.mode='normal'; out('burst',alive(P).map(p=>burn(p,hurt(p,ri(r,D.burst.dmg)*(P.length>1?.8:1),'blast',true))),{g:12,note:note('burst')}); if(alive(P).length)sellOut(f) }
    const foam=(p,h)=>{ if(p.hp>0&&!p.guard){p.awa=AWA.turns;h.awa=1} return h };
    if(a==='abuku'){ const p=tgt(); out('abuku',[foam(p,hurt(p,ri(r,D.abuku.dmg)))],{note:note('abuku')}) }
    if(a==='pinch'){ const p=tgt(),hits=[]; for(let i=0;i<D.pinch.n&&p.hp>0;i++)hits.push(hurt(p,ri(r,D.pinch.dmg))); out('pinch',hits,{note:note('pinch')}) }
    if(a==='arai'){ const L=alive(P).sort(()=>r()-.5).slice(0,2); out('arai',L.map(p=>foam(p,hurt(p,ri(r,D.arai.dmg)))),{note:note('arai')}) }
    if(a==='susugi'){ const hits=alive(P).map(p=>{ const h=hurt(p,ri(r,D.susugi.dmg),'normal',true); if(p.awa){p.awa=0;h.rinse=1} return h }); f.wet=WET; out('susugi',hits,{note:note('susugi')}) }
    if(a==='hose')out('hose',[hurt(tgt(),ri(r,D.hose.dmg))],{note:note('hose')});
    if(a==='mawaru'){ f.mode='mawaru'; snap({t:'mawaru',foe:f.i,note:note('mawaru')}) }
    if(a==='dassui'){ f.mode='normal'; f.wet=0; out('dassui',alive(P).map(p=>hurt(p,ri(r,D.dassui.dmg)*(P.length>1?.8:1),'blast',true)),{g:12,note:note('dassui')}); if(alive(P).length)sellOut(f) }
    // 第4駅
    if(a==='ink'){ const p=tgt(),h=hurt(p,ri(r,D.ink.dmg)); if(!p.guard)p.g=Math.max(0,p.g-D.ink.g); out('ink',[h],{note:note('ink')}) }
    if(a==='bound')out('bound',[hurt(tgt(),ri(r,D.bound.dmg))],{note:note('bound')});
    if(a==='ram')out('ram',[hurt(tgt(),ri(r,D.ram.dmg))],{note:note('ram')});
    if(a==='hook')out('hook',[hurt(tgt(),ri(r,D.hook.dmg))],{note:note('hook')});
    if(a==='koori')out('koori',alive(P).map(p=>hurt(p,ri(r,D.koori.dmg),'normal',true)),{note:note('koori')});
    if(a==='ami'){ const L=P.filter(canAct),p=L.length<2?null:cov||L[Math.floor(r()*L.length)]; if(!p)out('hook',[hurt(tgt(),ri(r,D.hook.dmg))]); else { const h=hurt(p,ri(r,D.ami.dmg)); if(p.hp>0){ p.net=Math.round(NET.hp*(angry?1.25:1)); p.nmax=p.net; h.net=1 } out('ami',[h],{note:note('ami')}) } }
    if(a==='tsuri'){ const p=P.find(x=>x.net&&x.hp>0); if(p){ delete p.net; p.guard=false; out('tsuri',[hurt(p,ri(r,D.tsuri.dmg))],{note:note('tsuri')}) } else out('hook',[hurt(tgt(),ri(r,D.hook.dmg))]) }
    if(a==='funakura'){ f.mode='open'; f.press=D.press[angry?1:0]; f.pmax=f.press; snap({t:'funakura',foe:f.i,note:note('funakura')}) }
    if(a==='marugoto'){ f.mode='normal'; P.forEach(p=>{if(p.net)delete p.net}); out('marugoto',alive(P).map(p=>hurt(p,ri(r,D.marugoto.dmg)*(P.length>1?.8:1),'blast',true)),{g:12,note:note('marugoto')}); if(alive(P).length)sellOut(f) }
    // 第5駅
    if(a==='oil'){ const p=tgt(),h=hurt(p,ri(r,D.oil.dmg)); if(r()<D.oil.burn)burn(p,h); out('oil',[h],{note:note('oil')}) }
    if(a==='drill'){ const p=tgt(),hits=[]; for(let i=0;i<D.drill.n&&p.hp>0;i++)hits.push(hurt(p,ri(r,D.drill.dmg))); out('drill',hits,{note:note('drill')}) }
    if(a==='dig')out('dig',alive(P).map(p=>hurt(p,ri(r,D.dig.dmg),'normal',true)),{note:note('dig')});
    if(a==='conc'){ const L=alive(P).sort(()=>r()-.5).slice(0,2); out('conc',L.map(p=>{ const h=foam(p,hurt(p,ri(r,D.conc.dmg))); if(h.awa)p.mire='conc'; return h }),{note:note('conc')}) }
    if(a==='zangyo'){ f.mode='zangyo'; snap({t:'zangyo',foe:f.i,note:note('zangyo')}) }
    if(a==='kaishu'){ f.mode='normal'; out('kaishu',alive(P).map(p=>hurt(p,ri(r,D.kaishu.dmg)*(P.length>1?.8:1),'blast',true)),{g:12,note:note('kaishu')}); if(alive(P).length)sellOut(f) }
    // 第6駅・終点
    const bara=(t,o)=>{ const hits=[],n=ri(r,angry?o.shotsAngry:o.shots); for(let i=0;i<n&&alive(P).length;i++)hits.push(hurt(tgt(),ri(r,o.dmg))); out(t,hits,{note:note(t)}) }, two=()=>alive(P).sort(()=>r()-.5).slice(0,2);
    if(a==='kamu')out('kamu',[hurt(tgt(),ri(r,D.kamu.dmg))],{note:note('kamu')});
    if(a==='hidama'){ const p=tgt(),h=hurt(p,ri(r,D.hidama.dmg)); if(r()<D.hidama.burn)burn(p,h); out('hidama',[h],{note:note('hidama')}) }
    if(a==='saisen')bara('saisen',D.saisen); if(a==='kancan')bara('kancan',D.kancan);
    if(a==='kuji')out('kuji',two().map(p=>{ const h=hurt(p,ri(r,D.kuji.dmg)); if(p.hp>0&&!p.guard&&!h.wall){p.kyo=KYO+1;h.kyo=1} return h }),{note:note('kuji')});
    if(a==='torii')out('torii',[hurt(tgt(),ri(r,D.torii.dmg))],{note:note('torii')}); if(a==='fumi')out('fumi',[hurt(tgt(),ri(r,D.fumi.dmg))],{note:note('fumi')});
    if(a==='joki')out('joki',two().map(p=>{ const h=hurt(p,ri(r,D.joki.dmg)); if(r()<D.joki.burn)burn(p,h); return h }),{note:note('joki')});
    if(a==='hari'){ f.kek=3; snap({t:'hari',foe:f.i,note:note('kek')}) }
    if(a==='ogamu'||a==='hassha'){ f.mode=a; f.press=D.press[angry?1:0]; f.pmax=f.press; snap({t:a,foe:f.i,note:note(a)}) }
    if(a==='taigan'||a==='tokkyu'){ f.mode='normal'; P.forEach(p=>{if(p.net)delete p.net}); out(a,alive(P).map(p=>hurt(p,ri(r,D[a].dmg)*(P.length>1?.8:1),'blast',true)),{g:12,note:note(a)}); if(alive(P).length)sellOut(f) }
    if(a==='roll')out('roll',[hurt(tgt(),ri(r,D.roll.dmg))],{note:note('roll')});
    if(a==='cold'){ const p=tgt(),h=hurt(p,ri(r,D.cold.dmg)); p.sp=Math.max(0,p.sp-D.cold.sp); out('cold',[h],{note:note('cold')}) }
    if(a==='rain'){ const hits=[]; for(let i=0;i<alive(P).length+1&&alive(P).length;i++)hits.push(hurt(tgt(),ri(r,D.rain.dmg))); out('rain',hits) }
    if(a==='slam')out('slam',[hurt(tgt(),ri(r,D.slam.dmg))]);
    if(a==='wobble'){ if(f.mode==='broken'){ snap({t:'stagger',foe:f.i}) } else { f.mode='wobble'; snap({t:'wobble',foe:f.i}) } }
    if(a==='quake'){ f.mode='normal'; out('quake',alive(P).map(p=>hurt(p,ri(r,D.quake.dmg),'normal',true)),{brace:!!cov,note:note('wobble')||(cov?note('brace'):null)}) }
    if(f.mode==='broken'&&--f.br<=0){ f.mode='normal'; f.armor=1; snap({t:'rebuild',foe:f.i}) } };
  // 防御・筋交い・逃げる・墨打ちは最優先。あとは素早さ順（同じなら味方が先）
  const acts=[...order.map(q=>({s:q.s+.5,f:()=>heroAct(q)})),...alive(F).map(f=>({s:Math.min(FOES[f.kind].spd,6.9),f:()=>foeAct(f)}))].sort((a,b)=>b.s-a.s);
  for(const a of acts){ a.f(); free(); peel(); for(const f of F)if(PRESS.includes(f.mode)&&f.hp>0&&f.press<=0){ cancelled.add(f.i); sellOut(f,1) } if(s.over)return ev; if(won())return ev; if(!alive(P).length){ s.over='lose'; snap({t:'lose'}); return ev } }
  // 終点：追いつめると機関車が最後の力を出し、町のみんなと発明品が応援に来る（1回だけ。倒れた人も起き上がる）
  for(const f of F)if(f.kind==='kikan'&&f.hp>0&&!f.bou&&f.hp<=f.mhp*.45){ f.bou=1; snap({t:'bousou',foe:f.i}); const L=P.map((p,i)=>{ const b=p.hp; p.hp=clamp(b+60,0,p.mhp); p.g=100; p.sp=clamp(p.sp+10,0,p.msp); delete p.net; p.burn=p.awa=p.kyo=0; return {who:i,d:p.hp-b,up:b<=0} }); f.kek=0; f.next=null; f.queue=[]; const h=hitF(f,150); sellOut(f,1); ev.pop(); f.next=null; snap({t:'zenin',who:0,foe:f.i,heals:L,hits:[h],note:note('zenin')}) }
  const B=P.filter(p=>p.hp>0&&p.burn>0); if(B.length)snap({t:'burn',hits:B.map(p=>{ const d=Math.min(BURN.dmg,p.hp-1); p.hp-=d; p.burn--; return {who:P.indexOf(p),d,hp:p.hp,mhp:p.mhp} })});
  // 網の中でもがく。鉄板は、しばらくすると張り直される
  P.forEach(p=>{ if(p.net&&p.hp>0)p.net=Math.max(1,p.net-NET.struggle); if(p.hp<=0)delete p.net; if(p.up>0)p.up--; if(p.kyo>0)p.kyo--; });
  if(alive(P).length&&!P.some(canAct)){ alive(P).forEach(p=>{if(p.net)p.net=0}); free() }
  F.forEach(f=>{ if(f.soft>0)f.soft--; if(f.hp>0&&f.bare>0&&f.mode!=='stun'&&--f.bare<=0){ f.armor=1; f.plate=FOES[f.kind].plate; snap({t:'replate',foe:f.i}) } });
  P.forEach(p=>{if(p.awa>0)p.awa--}); F.forEach(f=>{if(f.wet>0&&f.mode!=='mawaru')f.wet--}); s.turn++; snap({t:'turn',turn:s.turn}); return ev }
