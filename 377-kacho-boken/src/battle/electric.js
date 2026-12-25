// 電気の道具：稲妻、電球のつらなり、ブレーカーの箱、予備バッテリー、水のかたまり
import * as T from 'three';
const V=(x,y,z)=>new T.Vector3(x,y,z), R=Math.random, UP=V(0,1,0), tmp=V(0,0,0);
export class Electric{
  constructor(s,grad){ this.s=s; const glow=c=>new T.MeshBasicMaterial({color:c,toneMapped:false}),m=(c,e=0)=>new T.MeshToonMaterial({color:c,gradientMap:grad,emissive:c,emissiveIntensity:e}); const add=o=>{ o.visible=false; s.add(o); return o };
    const g=new T.CylinderGeometry(1,1,1,5,1,true); this.core=glow(new T.Color(1.6,1.6,1.3)); this.halo=new T.MeshBasicMaterial({color:0x58b8ff,transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false});
    this.segs=Array.from({length:72},()=>{ const o=new T.Group(),a=new T.Mesh(g,this.core),b=new T.Mesh(g,this.halo); a.scale.set(.4,1,.4); o.add(a,b); o.t=0; return add(o) });
    // 電球：暗い球と、灯ったときの光の玉
    this.wire=Array.from({length:12},()=>add(new T.Mesh(new T.CylinderGeometry(.018,.018,1,5),m(0x2a2630))));
    this.bulbs=Array.from({length:11},()=>{ const o=new T.Group(),off=m(0x8a8490),on=glow(new T.Color(1.9,1.5,.7)),b=new T.Mesh(new T.SphereGeometry(.13,14,10),off),k=new T.Mesh(new T.CylinderGeometry(.07,.07,.12,10),m(0x3a3640)); k.position.y=.15; o.add(b,k); o.lit=v=>{b.material=v?on:off}; return add(o) });
    // ブレーカーの箱と、赤いレバー
    const box=new T.Group(),bd=new T.Mesh(new T.BoxGeometry(.62,.86,.2),m(0x6a7a8c)),pl=new T.Mesh(new T.BoxGeometry(.48,.7,.06),m(0xd8dce4)),yl=new T.Mesh(new T.BoxGeometry(.48,.09,.07),m(0xf0c020)),lv=new T.Group(),la=new T.Mesh(new T.BoxGeometry(.1,.36,.1),m(0xd0342c,.25)),lb=new T.Mesh(new T.BoxGeometry(.26,.1,.12),m(0xd0342c,.25)); pl.position.z=.12; yl.position.set(0,-.27,.13); la.position.y=.18; lb.position.y=.36; lv.add(la,lb); lv.position.set(0,.02,.2); box.add(bd,pl,yl,lv); this.lever=lv; this.box=add(box);
    const bt=new T.Group(),c0=new T.Mesh(new T.CylinderGeometry(.1,.1,.3,14),m(0x2f8a4a,.15)),c1=new T.Mesh(new T.CylinderGeometry(.103,.103,.08,14),m(0xf0c840,.2)),c2=new T.Mesh(new T.CylinderGeometry(.04,.04,.05,10),m(0xd8dce4)); c1.position.y=.1; c2.position.y=.175; bt.add(c0,c1,c2); this.cell=add(bt);
    this.water=new T.MeshToonMaterial({color:0x8ad8ff,gradientMap:grad,emissive:0x2a70b0,emissiveIntensity:.35,transparent:true,opacity:.86}); this.drops=Array.from({length:40},()=>add(new T.Mesh(new T.IcosahedronGeometry(1,1),this.water)));
    this.foamM=new T.MeshToonMaterial({color:0xffffff,gradientMap:grad,emissive:0xc8dcf4,emissiveIntensity:.35}); this.foams=Array.from({length:36},()=>add(new T.Mesh(new T.IcosahedronGeometry(1,1),this.foamM))) }
  span(o,a,b,w){ tmp.copy(b).sub(a); const L=tmp.length()||.001; o.position.copy(a).addScaledVector(tmp,.5); o.quaternion.setFromUnitVectors(UP,tmp.normalize()); o.scale.set(w,L,w) }
  // ぎざぎざの稲妻。枝わかれつき
  bolt(a,b,{w=.05,n=7,jag=.22,life=.12,fork=.35}={}){ let p=a.clone(); for(let i=1;i<=n;i++){ const q=a.clone().lerp(b,i/n); if(i<n)q.add(V((R()-.5)*jag*2,(R()-.5)*jag*2,(R()-.5)*jag)); const o=this.segs.find(s=>!s.visible); if(!o)return; o.visible=true; o.t=life*(.7+R()*.6); this.span(o,p,q,w); if(R()<fork){ const f=this.segs.find(s=>!s.visible); if(f){ f.visible=true; f.t=life*.6; this.span(f,q,q.clone().add(V((R()-.5)*.9,(R()-.5)*.9,(R()-.5)*.4)),w*.55) } } p=q } }
  string(A,B,sag){ const n=this.bulbs.length,P=i=>{ const t=i/(n+1); return V(A.x+(B.x-A.x)*t,A.y+(B.y-A.y)*t-Math.sin(t*Math.PI)*sag,A.z+(B.z-A.z)*t) }; for(let i=0;i<=n;i++){ const w=this.wire[i]; w.visible=true; this.span(w,P(i),P(i+1),1) } this.bulbs.forEach((b,i)=>{ b.visible=true; b.lit(false); b.position.copy(P(i+1)); b.position.y-=.24 }) }
  drop(x,y,z,s,foam){ const L=foam?this.foams:this.drops,o=L.find(q=>!q.visible)||L[0]; o.visible=true; o.position.set(x,y,z); o.scale.setScalar(s); return o }
  update(dt){ for(const o of this.segs)if(o.visible&&(o.t-=dt)<=0)o.visible=false }
  show(){ for(const o of [this.segs[0],this.bulbs[0],this.bulbs[1],this.wire[0],this.box,this.cell,this.drops[0],this.foams[0]]){ o.visible=true; o.position.set(0,1,1) } this.bulbs[1].lit(true) }
  clear(){ for(const o of [...this.segs,...this.bulbs,...this.wire,this.box,this.cell,...this.drops,...this.foams])o.visible=false } }
