// 第4・第5駅の道具：網、水の竜、氷の箱、コンクリートの玉、鉄板、弁当、一味
import * as T from 'three';
const V=(x,y,z)=>new T.Vector3(x,y,z);
export class Sea{
  constructor(s,grad){ this.s=s; this.all=[]; const m=(c,e=0)=>new T.MeshToonMaterial({color:c,gradientMap:grad,emissive:c,emissiveIntensity:e}),M=(g,c,e)=>new T.Mesh(g,typeof c==='number'?m(c,e):c),add=o=>{ o.visible=false; s.add(o); this.all.push(o); return o };
    // 網：ひし形の目を描いた、すその広い袋
    const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'); x.strokeStyle='#fff'; x.lineWidth=7; x.beginPath(); x.moveTo(0,0); x.lineTo(64,64); x.moveTo(64,0); x.lineTo(0,64); x.stroke(); const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(11,7); t.magFilter=T.NearestFilter;
    const bag=new T.LatheGeometry([[.02,1],[.3,.94],[.46,.74],[.52,.45],[.56,.16],[.62,0]].map(p=>new T.Vector2(...p)),18), rim=new T.TorusGeometry(.62,.035,6,20), nm=k=>new T.MeshBasicMaterial({map:t,color:k,alphaTest:.4,transparent:true,side:2});
    this.nets=Array.from({length:7},(_,i)=>{ const o=new T.Group(),a=new T.Mesh(bag,nm(i<3?0xd8f0c0:0xffc890)),b=M(rim,0x6a5a48); b.rotation.x=Math.PI/2; b.position.y=.03; o.add(a,b); return add(o) });
    // 水の竜：頭と、つながる水の玉
    const h=new T.Group(),W=new T.MeshToonMaterial({color:0x4ab4f0,gradientMap:grad,emissive:0x1a6ac8,emissiveIntensity:.7}),L=m(0xd8f6ff,.5); const sk=new T.Mesh(new T.SphereGeometry(.42,14,10),W); sk.scale.set(1.15,.85,.9); const j1=new T.Mesh(new T.ConeGeometry(.3,.75,10),W); j1.rotation.z=-1.62; j1.position.set(.58,.05,0); const j2=new T.Mesh(new T.ConeGeometry(.2,.6,8),L); j2.rotation.z=-1.95; j2.position.set(.45,-.26,0); h.add(sk,j1,j2);
    for(const q of [-1,1]){ const e=new T.Mesh(new T.SphereGeometry(.09,8,6),new T.MeshBasicMaterial({color:0xfff0a0})); e.position.set(.24,.2,q*.3); const n=new T.Mesh(new T.ConeGeometry(.08,.6,6),L); n.position.set(-.25,.45,q*.2); n.rotation.z=.75; const w=new T.Mesh(new T.CylinderGeometry(.02,.035,.9,5),L); w.position.set(.5,-.02,q*.42); w.rotation.set(q*.5,0,1.1); h.add(e,n,w) } this.head=add(h);
    this.body=Array.from({length:16},(_,i)=>{ const o=new T.Group(),r=.36*(1-i/22),a=new T.Mesh(new T.SphereGeometry(r,10,8),W),f=new T.Mesh(new T.ConeGeometry(r*.34,r*1.2,5),L); f.position.y=r*1.05; f.rotation.z=.5; o.add(a,f); return add(o) });
    this.ice=Array.from({length:8},()=>{ const o=new T.Group(),a=M(new T.BoxGeometry(.5,.38,.42),0xa8e4ff,.35),b=M(new T.BoxGeometry(.52,.07,.44),0xffffff,.3); b.position.y=.18; o.add(a,b); return add(o) });
    const gg=new T.IcosahedronGeometry(1,1); this.globs=Array.from({length:22},()=>add(new T.Mesh(gg,m(0x8a8c94))));
    // 熱い鉄板
    this.plates=Array.from({length:3},()=>{ const o=new T.Group(),a=M(new T.BoxGeometry(1.7,.12,1.3),0x2c2a30),hot=new T.MeshBasicMaterial({color:0xff5a20}),b=new T.Mesh(new T.BoxGeometry(1.5,.02,1.1),hot); b.position.y=.07; o.add(a,b); for(const q of [-1,1]){ const k=M(new T.TorusGeometry(.14,.035,6,10),0x6a6a74); k.position.set(q*.9,.02,0); k.rotation.y=Math.PI/2; o.add(k) } o.hot=hot; return add(o) });
    this.bento=(()=>{ const o=new T.Group(),a=M(new T.BoxGeometry(.42,.16,.32),0x20202a),r=M(new T.BoxGeometry(.36,.04,.26),0xfffaf0,.2),u=M(new T.SphereGeometry(.045,8,6),0xe03a30,.3),g=M(new T.BoxGeometry(.1,.05,.24),0x5ab04a,.2),d=M(new T.BoxGeometry(.44,.05,.34),0xc8322c,.15); r.position.y=.08; u.position.set(-.06,.11,0); g.position.set(.13,.095,0); d.position.y=.12; o.add(a,r,u,g,d); o.lid=d; return add(o) })();
    this.chili=(()=>{ const o=new T.Group(),a=M(new T.CylinderGeometry(.09,.09,.24,12),0xd8342c,.25),b=M(new T.CylinderGeometry(.06,.09,.08,12),0xf4ead0,.1),l=M(new T.CylinderGeometry(.093,.093,.09,12),0xffe9b0,.1); b.position.y=.16; o.add(a,b,l); return add(o) })();
    // 飛びかう料理：エビ、ピーマン、肉、たまご
    this.food=[0xff8a5a,0x5ab04a,0xa8502c,0xffd84a,0xff8a5a,0xf4ead0,0x5ab04a,0xa8502c,0xffd84a].map((k,i)=>add(M(i%3===0?new T.TorusGeometry(.12,.05,6,8,4):i%3===1?new T.BoxGeometry(.2,.06,.14):new T.CylinderGeometry(.12,.12,.05,8),k,.3))) }
  net(){ const o=this.nets.find(n=>!n.visible)||this.nets[0]; o.visible=true; o.rotation.set(0,0,0); o.scale.setScalar(1); return o }
  pick(l){ return l.find(o=>!o.visible)||l[0] }
  glob(c=0x8a8c94){ const o=this.pick(this.globs); o.material.color.set(c); o.material.emissive.set(c); o.material.emissiveIntensity=.12; o.visible=true; return o }
  show(){ this.all.forEach(o=>{o.visible=true;o.position.set(0,1,0)}) }
  clear(){ this.all.forEach(o=>{o.visible=false}) } }
