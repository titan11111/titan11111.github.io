// 村の暮らし：村人と怪異がうろうろし、仕事をし、立ち話をする
import {BIMYO_TSU} from './data.js'; import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {Human} from './human.js';
const V3=THREE.Vector3, R=Math.random, pick=a=>a[Math.floor(R()*a.length)], wrap=d=>((d+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;
// V=歩く動き1周期ぶんの速さ, sp=歩く速さ, work=仕事の長さ(秒), w=ひとりごと[ふだん, 良い答えのあと, 残念な答えのあと]
const WAY={
 Tsuru:{V:.42,sp:.42,work:9,tool:'houki',w:[['腰にくるねえ','落ち葉がきりがない'],['嫁と味噌汁、つくったよ'],['あの坊さん、口がすべるねえ']]},
 Gonza:{V:.80,sp:.85,work:10,tool:'kuwa',w:[['今年の土は、いい土だ','よいしょっと'],['六助と、水を分けただ'],['坊さまは、田を知らねえだ']]},
 Tahei:{V:.62,sp:.6,work:5,w:[['ふむ、異常なし','年貢の帳面が合わぬ'],['肥溜めの話、ウケたぞ'],['また、みな黙っておる']]},
 Okoma:{V:.72,sp:.8,work:7,w:[['♪ ちゃんちきちん','今日はいい風'],['決めたの。ふふっ'],['お坊さんって、案外…']]},
 Kappa:{V:.50,sp:.65,work:9,w:[['どすこい！','皿の水、よし'],['のこった、のこった！'],['きゅうり食べて寝る']]},
 Oyone:{V:.80,sp:.85,work:8,tool:'houki',w:[['晩ごはん、何にしよ','まったく、あの人は'],['心配だって、言えたわ'],['坊主に聞くんじゃなかった']]},
 Kuma:{V:.60,sp:.6,work:10,tool:'tokkuri',drunk:1,w:[['うぃ〜っ','もう一杯だけ…'],['今日は半分で、おしまい'],['飲まなきゃ、やってられねえ']]},
 Noppera:{V:.66,sp:.55,work:5,w:[['………','ふう、いい夕暮れ'],['ただの散歩です。最高です'],['やはり、顔が…']]},
 Rokuro:{V:.55,sp:.5,work:7,neck:1,w:[['あら、よく見えること','どこのおうちも、魚ね'],['迷子、見つけたわ！'],['首が、伸びちゃう…']]},
 Oni:{V:.80,sp:.75,work:12,shy:1,w:[['花、ふまないように…','こわく、ないよ…'],['荷物、はこんだ。ほめられた'],['やっぱり、にげられた']]},
 Oyuki:{V:.40,sp:.5,work:9,glide:1,w:[['…冷えますね','雪は、静かです'],['文を、書いています'],['……さむい']]}};
const EXW=['毎度あり〜','いい天気だねえ','豆腐が安いよ','急がなきゃ','おや、お坊さま','どっこいしょ'];
export function makeLife(X){ const {scene,kit,npc,px,H,solids,VC,P,S,save,phone,cam}=X, ex=[], beasts=[], smoke=[], wisps=[]; let kara=null, hush=0;
  const ang=(h,x,z)=>Math.atan2(x-h.o.position.x,z-h.o.position.z), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const say=document.createElement('div'); say.id='mut'; say.hidden=true; document.body.append(say); let sayBy=null,sayT=0;
  const mutter=(h,t)=>{ if(sayBy||hush>0||!t)return; sayBy=h; sayT=3.2; say.textContent=t; h.say?.(1.4) };
  function spot(h){ // 次に行く所。家や井戸をよけ、道のまわりに
    const c=h.cs, r=h.ex?17:h.f?.yokai?9:7.5; for(let k=0;k<14;k++){ const s=c+(R()*2-1)*r,u=(R()*2-1)*(h.ex?3.6:4.4),x=px(s)+u,z=-s; if(Math.abs(s-158)<9)continue; if(solids.every(q=>q===h.sol||Math.hypot(q[0]-x,q[1]-z)>q[2]+.55)&&dist({x,z},P)>1.8)return [x,z] } return [h.o.position.x,h.o.position.z] }
  function toolOf(h){ const t=h.way.tool; if(!t)return; const o=h.tool=kit[t].clone(); o.traverse(m=>{if(m.isMesh)m.castShadow=true}); o.visible=false; scene.add(o) }
  const a=new V3(),b=new V3(),zz=new V3(0,0,1);
  function holdTool(h){ const o=h.tool; if(!o)return; o.visible=h.cur==='work'&&h.o.visible&&h.since>.12; if(!o.visible)return; h.o.updateMatrixWorld(true); h.bones.RightHandMiddle1.getWorldPosition(a); if(h.way.tool==='tokkuri'){ h.bones.Head.getWorldPosition(b); const up=Math.min(1,Math.max(0,(a.y-b.y+.28)/.26)); o.position.copy(a); o.rotation.set(0,h.o.rotation.y,0); o.rotateX(-1.9*up); return } h.bones.LeftHandMiddle1.getWorldPosition(b); o.position.copy(a); b.subVectors(a,b).normalize(); a.set(Math.sin(h.o.rotation.y),0,Math.cos(h.o.rotation.y)); /* モデルの+Y(前)＝GLBの+Y */ const m=new THREE.Matrix4(),y=b.clone(),zf=a.clone().addScaledVector(y,-a.dot(y)).normalize(),x=new V3().crossVectors(y,zf); m.makeBasis(x,y,zf); o.quaternion.setFromRotationMatrix(m) }
  function init(h){ h.way=WAY[h.id]||{V:.8,sp:.9,work:4}; h.cs=h.s; h.st='rest'; h.tm=R()*3; h.v=0; h.dir=h.o.rotation.y; h.chatT=8+R()*14; h.met=0; toolOf(h); h.life=1 }
  function near(h){ return dist(h.o.position,P) }
  function goto(h,x,z,next,sp=1){ h.to=[x,z]; h.st='go'; h.next=next; h.hurry=sp; h.stuck=0; h.tm=26 }
  function decide(h){ const r=R(); if(h.ex){const q=spot(h);goto(h,q[0],q[1],'rest');return} if(h.act.work&&r<.42){h.st='work';h.tm=h.way.work*(1+R()*.8);h.home='work';h.play('work');if(R()<.6)h.mt=1.5+R()*3;return}
    if(r<.62&&h.chatT<0){ const o=[...npc,...ex].find(q=>q&&q!==h&&!q.static&&q.life&&q.st==='rest'&&!q.near&&dist(q.o.position,h.o.position)<13&&q.o.visible); if(o){ const d=ang(o,h.o.position.x,h.o.position.z); h.chatT=o.chatT=25+R()*20; goto(h,o.o.position.x+Math.sin(d)*1.15,o.o.position.z+Math.cos(d)*1.15,'chat'); h.pal=o; o.st='wait'; o.tm=16; return } }
    const q=spot(h); goto(h,q[0],q[1],'rest') }
  function move(h,dt){ const o=h.o.position,[tx,tz]=h.to,w=h.way; let d=Math.hypot(tx-o.x,tz-o.z); h.tm-=dt; if(d<.22||h.tm<0){ h.v=0; const n=h.next; h.home='idle'; h.play('idle'); if(n==='chat'&&h.pal?.st==='wait'){h.st=h.pal.st='chat';h.tm=h.pal.tm=7+R()*5;h.turn=0;h.pal.pal=h;h.pal.turn=1} else {h.st='rest';h.tm=1.5+R()*4} return }
    let yaw=ang(h,tx,tz); if(w.drunk)yaw+=Math.sin(h.t*1.1)*.55*Math.min(1,d/1.5);
    // ぶつかりそうなら、横へよける
    for(const q of solids){ if(q===h.sol)continue; const dx=q[0]-o.x,dz=q[1]-o.z,g=Math.hypot(dx,dz)-q[2]-.3; if(g<1){ const s=wrap(Math.atan2(dx,dz)-yaw); if(Math.abs(s)<1.2)yaw-=Math.sign(s||1)*(1.2-Math.abs(s))*(1-Math.max(0,g))*1.1 } }
    { const dx=P.x-o.x,dz=P.z-o.z,g=Math.hypot(dx,dz)-.9; if(g<1.4){const s=wrap(Math.atan2(dx,dz)-yaw); if(Math.abs(s)<1.4)yaw-=Math.sign(s||1)*(1.4-Math.abs(s))} }
    const dd=wrap(yaw-h.dir); h.dir+=dd*(1-Math.exp(-dt*4.5)); const sp=w.sp*h.hurry*(Math.abs(dd)>1.2?.35:1); h.v+=(sp-h.v)*(1-Math.exp(-dt*5)); const ox=o.x,oz=o.z; o.x+=Math.sin(h.dir)*h.v*dt; o.z+=Math.cos(h.dir)*h.v*dt; for(const q of solids){ if(q===h.sol)continue; const dx=o.x-q[0],dz=o.z-q[1],l=Math.hypot(dx,dz),m=q[2]+.26; if(l<m&&l>.001){o.x=q[0]+dx/l*m;o.z=q[1]+dz/l*m} }
    h.stuck=Math.hypot(o.x-ox,o.z-oz)<h.v*dt*.3?h.stuck+dt:0; if(h.stuck>1.2){h.stuck=0;const q=spot(h);h.to=q;h.next='rest';if(h.pal){if(h.pal.st==='wait')h.pal.st='rest';h.pal=null}}
    h.home=w.glide?'idle':'walk'; h.play(h.home); if(!w.glide)h.act.walk.timeScale=Math.max(.3,h.v/w.V) ; h.gy=h.dir }
  function person(h,dt,mode){ const o=h.o.position,d=near(h),w=h.way; h.chatT-=dt; const see=mode==='walk'&&d<(h.ex?2.6:h.done?3.4:6.2)&&!(h.ex&&h.met>0);
    if(h.mt>0&&(h.mt-=dt)<=0&&d<12)mutter(h,save().odd?.[h.ex?h.v0:h.f?.v]?pick(BIMYO_TSU):h.ex?pick(EXW):pick(w.w?.[h.done?((q=>Array.isArray(q)?q[0]>q[1]:q>=1)(save().log[h.i])?1:2):0]||[]));
    // 坊主に気づく：手を止めて、こちらを向く
    if(see){ if(!h.near){ h.near=1; if(h.pal){h.pal.st='rest';h.pal.tm=2;h.pal=null} h.st='meet'; h.v=0; h.home='idle'; h.play('idle'); if(h.done||h.ex){h.play('ojigi',true);h.met=30;h.mt=.6} else if(w.shy)h.play('surprise',true) } if(!h.f?.back||h.done)h.dir=ang(h,P.x,P.z); else h.dir=ang(h,P.x,P.z)+Math.PI*.9; h.gy=h.dir; if(h.ex&&h.since>2.2){h.near=0;h.st='rest';h.tm=.2} return }
    h.met-=dt; if(h.near){h.near=0;h.st='rest';h.tm=1+R()*2}
    if(h.st==='go')move(h,dt);
    else { h.tm-=dt; if(h.st==='chat'){ const q=h.pal; if(!q||q.near){h.st='rest';h.tm=1;h.pal=null;return} h.dir=h.gy=ang(h,q.o.position.x,q.o.position.z); h.turnT=(h.turnT||0)-dt; if(h.turnT<=0){h.turnT=2.4;h.turn=1-h.turn; if(h.turn){h.home='idle';h.play(R()<.7?'talk':'banzai',true);h.say(1.8);if(d<11&&R()<.3)h.mt=.1; h.face('smile')} } }
      if(h.tm<0){ if(h.st==='chat'){h.pal=null;h.face('');h.play('ojigi',true);h.st='rest';h.tm=2.2} else if(h.st==='work'){h.home='idle';h.play('idle');h.st='rest';h.tm=1+R()*2} else if(h.st==='wait'){h.st='rest';h.tm=1} else decide(h) } }
    if(w.neck)h.stretch=h.st==='work'||(h.st==='go'&&Math.sin(h.t*.35)>.35)?.55:0 }
  // 通りすがり：村人の体を借りて、笠と荷で別人に
  const TINT=['#8fb0c9','#c9a98a','#9fbf8f','#c99aa5','#b5a6cc'];
  function passer(v,src){ const m=clone(src.gltf.scene), h=new Human({scene:m,animations:src.gltf.animations},src.id,true); h.id='ex'+ex.length; h.ex=1; h.v0=v; const c=new THREE.Color(TINT[ex.length%5]); m.traverse(q=>{ if(!q.isMesh)return; if(/Hachi|HK|Chon|Kan|Dango/.test(q.name)){q.visible=false} if(/Suit/.test(q.material.name)){q.material=q.material.clone();q.material.color.copy(c)} });
    const s=VC[v]+(R()*2-1)*15,x=px(s)+(R()*2-1)*2.4; h.s=s; h.o.position.set(0,0,0); h.tick(.01); h.o.updateMatrixWorld(true); const hb=h.bones.Head,p=new V3(); hb.getWorldPosition(p); const k=kit.kasa.clone(); k.position.set(p.x,p.y+.072,p.z+.012); k.rotation.x=.20; k.scale.setScalar(1.02); h.o.add(k); hb.attach(k); if(ex.length%2===0){ const g=kit.kago.clone(),q=h.bones.Spine2; q.getWorldPosition(p); g.position.set(p.x,p.y-.30,p.z-.215); g.scale.setScalar(.80); h.o.add(g); q.attach(g) }
    h.o.position.set(x,H(x,-s),-s); h.o.rotation.y=R()*6; scene.add(h.o); h.sol=[x,-s,.4]; solids.push(h.sol); init(h); h.way={V:WAY[src.id].V,sp:.95}; h.cs=VC[v]; ex.push(h) }
  // にわとり・猫・煙・人魂・唐傘
  VC.forEach((v,i)=>{ if(i<3)for(let k=0;k<(phone?3:4);k++){ const o=kit.niwatori.clone(),s=v+(i?-8:8)+R()*5-2,x=px(s)+(k%2?4.6:-4.8)+R(); o.position.set(x,H(x,-s),-s); o.scale.setScalar(k===3?.5:.95+R()*.1); o.rotation.y=R()*6; scene.add(o); beasts.push({o,k:'hen',t:R()*4,st:'peck',c:[x,-s],yaw:R()*6,v:i,ph:R()*9}) }
    { const s=v+(i%2?-4.6:4.4),x=px(s)+(i%2?5.2:-5.4),o=kit.neko.clone(); o.position.set(x,H(x,-s),-s); o.rotation.y=R()*6; scene.add(o); beasts.push({o,k:'cat',v:i,ph:R()*9}); solids.push([x,-s,.25]) } });
  const cv=document.createElement('canvas'); cv.width=cv.height=64; { const q=cv.getContext('2d'),g=q.createRadialGradient(32,32,2,32,32,31); g.addColorStop(0,'#fff'); g.addColorStop(.45,'#ffffff80'); g.addColorStop(1,'#fff0'); q.fillStyle=g; q.fillRect(0,0,64,64) } const tx=new THREE.CanvasTexture(cv);
  VC.forEach((v,i)=>[[-11.6,-9],[12,8]].forEach(([u,ds])=>{ const s=v+ds; for(let k=0;k<6;k++){ const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthWrite:false,opacity:0,color:'#e8e4de'})); m.userData={x:px(s)+u,z:-s,p:k/6,v:i}; scene.add(m); smoke.push(m) } }));
  for(let k=0;k<6;k++){ const g=new THREE.Group(),core=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:'#e8f6ff'})),halo=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:'#3f86ff'})); core.scale.set(.20,.24,1); halo.scale.set(.75,1.05,1); halo.position.y=.12; g.add(halo,core); for(let j=1;j<4;j++){const t=halo.clone();t.scale.set(.42-.1*j,.42-.1*j,1);g.add(t)} g.visible=false; scene.add(g); wisps.push({g,s:246+k*9,ph:k*2.1,sd:k%2?1:-1,h:[]}) }
  { const o=kit.karakasa.clone(),s=262; o.traverse(m=>{if(m.isMesh)m.castShadow=true}); o.position.set(px(s)+3.4,0,-s); scene.add(o); kara={o,s,yaw:0,t:0,to:null,seen:0} }
  const v2=new V3();
  return { ex, init,
    add(h){ // 村人が届いたら
      h.sol=h.sol||[h.o.position.x,h.o.position.z,.45]; init(h); const v=h.f.v; if(v<3&&!phone||v<3&&h.i%3!==2){ if(ex.filter(q=>q.v0===v).length<2&&h.gltf&&h.id!=='Kappa'&&h.id!=='Noppera')wait2(()=>passer(v,h)) } },
    step(dt,T,mode,env,busyWith){ hush=mode==='walk'?0:1; const active=mode==='walk'||mode==='talk';
      if(active){ for(const h of npc)if(h&&h.life&&!h.static&&h!==busyWith&&h.o.visible){ person(h,dt,mode); h.o.position.y+=(H(h.o.position.x,h.o.position.z)-h.o.position.y)*Math.min(1,dt*14); h.sol[0]=h.o.position.x; h.sol[1]=h.o.position.z; h.sol[2]=.42; h.s=-h.o.position.z }
        for(const h of ex){ const d=near(h); h.o.visible=d<40&&!(mode==='talk'&&d<4.2); if(!h.o.visible){h.sol[2]=0;continue} h.sol[2]=.38; person(h,dt,mode); h.o.position.y+=(H(h.o.position.x,h.o.position.z)-h.o.position.y)*Math.min(1,dt*14); h.sol[0]=h.o.position.x; h.sol[1]=h.o.position.z; h.o.rotation.y+=wrap(h.dir-h.o.rotation.y)*(1-Math.exp(-dt*7)); h.tick(dt) } } else for(const h of ex)h.o.visible=false;
      for(const h of npc)if(h?.tool){ if(h===busyWith||mode==='end')h.tool.visible=false; else holdTool(h) }
      // お地蔵さま：見ていない間だけ、向きと場所がかわる
      { const j=npc[2]; if(j&&mode==='walk'){ v2.copy(j.o.position).project(cam); const seen=Math.abs(v2.x)<1.15&&v2.z<1&&v2.z>0,d=near(j); j.un=seen?0:(j.un||0)+dt; if(j.un>2.5&&d<45){ j.un=-6; j.o.rotation.y=j.gy=ang(j,P.x,P.z); if(d>9&&R()<.7){ const s=VC[0]+12.5+(R()*2-1)*3.2,x=px(s)-(2.3+R()*1.2); j.o.position.set(x,H(x,-s),-s); j.s=s; if(j.sol){j.sol[0]=x;j.sol[1]=-s} } } } }
      for(const q of beasts){ const o=q.o,d=dist(o.position,P); o.visible=d<38; if(!o.visible)continue; if(q.k==='cat'){ const b_=1+.022*Math.sin(T*2+q.ph); o.scale.set(1,b_,1); continue } q.t-=dt; if(d<2.1&&q.st!=='run'){q.st='run';q.t=1.3;q.yaw=Math.atan2(o.position.x-P.x,o.position.z-P.z)+R()-.5;if(mode==='walk')S.hen()} else if(q.t<0){ if(q.st==='peck'){q.st='step';q.t=.8+R()*1.4;q.yaw=Math.hypot(o.position.x-q.c[0],o.position.z-q.c[1])>2.6?Math.atan2(q.c[0]-o.position.x,q.c[1]-o.position.z):R()*6.28} else {q.st='peck';q.t=1.2+R()*3} }
        const sp=q.st==='run'?2.6:q.st==='step'?.45:0; o.rotation.y+=wrap(q.yaw-o.rotation.y)*Math.min(1,dt*8); let nx=o.position.x+Math.sin(o.rotation.y)*sp*dt,nz=o.position.z+Math.cos(o.rotation.y)*sp*dt; if(solids.some(e=>e[2]>.6&&Math.hypot(e[0]-nx,e[1]-nz)<e[2]+.1)){q.yaw+=2;nx=o.position.x;nz=o.position.z} o.position.set(nx,H(nx,nz)+(sp?Math.abs(Math.sin(T*(sp>1?18:9)+q.ph))*.025:0),nz); o.rotation.x=q.st==='peck'?Math.max(0,Math.sin(T*7+q.ph))*.62*(Math.sin(T*1.3+q.ph)>-.2?1:0):0 }
      for(const m of smoke){ const u=m.userData; if(Math.abs(-u.z-P.s)>70){m.visible=false;continue} m.visible=true; u.p=(u.p+dt*.085)%1; const p=u.p; m.position.set(u.x+Math.sin(T*.4+u.x)*.3+p*p*2.6,6.3+p*4.8,u.z+Math.sin(p*5+u.x)*.4); m.scale.setScalar(.7+p*2.7); m.material.opacity=.26*Math.sin(Math.PI*Math.min(1,p*1.05))*(1-env.n*.55) }
      const ng=env.n>.55&&P.s>205&&mode!=='end'; for(const w of wisps){ w.g.visible=ng; if(!ng)continue; const t=T*.35+w.ph,s=w.s+Math.sin(t)*4,x=px(s)+w.sd*(4.6+1.4*Math.sin(t*1.7)); w.g.position.set(x,H(x,-s)+1.5+.35*Math.sin(t*2.3),-s); w.h.unshift(w.g.position.clone()); if(w.h.length>40)w.h.pop(); for(let j=0;j<3;j++){const q=w.h[Math.min(w.h.length-1,(j+1)*11)];w.g.children[2+j].position.copy(q).sub(w.g.position)} const f=.75+.25*Math.sin(T*7+w.ph); w.g.children[0].material.opacity=.55*f }
      if(kara){ const o=kara.o,d=dist(o.position,P); o.visible=P.s>205&&mode!=='end'&&!(mode==='talk'&&d<4); if(o.visible){ kara.t+=dt*1.55; const p=kara.t%1; if(p<kara.lp||!kara.to){ const s=258+Math.sin(T*.13)*11,x=px(s)+Math.cos(T*.21)*3.6; kara.to=[x,-s]; if(d<14&&mode==='walk')S.geta() } kara.lp=p; const air=p<.62?Math.sin(p/.62*Math.PI):0,sq=p>=.62?Math.sin((p-.62)/.38*Math.PI):0; if(d<2.6)kara.yaw=Math.atan2(P.x-o.position.x,P.z-o.position.z); else kara.yaw=Math.atan2(kara.to[0]-o.position.x,kara.to[1]-o.position.z); o.rotation.y+=wrap(kara.yaw-o.rotation.y)*Math.min(1,dt*5); if(p<.62&&d>1.6){ let nx=o.position.x+Math.sin(o.rotation.y)*1.25*dt,nz=o.position.z+Math.cos(o.rotation.y)*1.25*dt; if(!solids.some(e=>Math.hypot(e[0]-nx,e[1]-nz)<e[2]+.35)){o.position.x=nx;o.position.z=nz} else kara.to=null } o.position.y=H(o.position.x,o.position.z)+air*.34; o.scale.set(1+.10*sq-.04*air,1-.13*sq+.05*air,1+.10*sq-.04*air); o.rotation.z=Math.sin(T*3)*.07; if(d<4&&!kara.seen&&mode==='walk'){kara.seen=1;S.eek();mutter({o,static2:1,say(){}},'べろべろば〜')} } }
      // ひとりごとの吹き出し
      if(sayBy){ sayT-=dt; const o=sayBy.o; v2.copy(o.position); v2.y+=sayBy.bones?0:1.75; if(sayBy.bones){sayBy.bones.Head.getWorldPosition(v2);v2.y+=.42} const d=dist(o.position,P); v2.project(cam); const ok=sayT>0&&mode==='walk'&&v2.z<1&&Math.abs(v2.x)<.95&&d<14; say.hidden=!ok; if(ok)say.style.transform=`translate(-50%,-100%) translate(${(v2.x*.5+.5)*innerWidth}px,${(.5-v2.y*.5)*innerHeight}px)`; if(sayT<=0||mode!=='walk'){sayBy=null;say.hidden=true} } } };
  function wait2(f){ setTimeout(f,900+R()*900) }
}
