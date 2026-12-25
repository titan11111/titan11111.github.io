// 大工道具：角材・くさび・墨の線・もち。形は1回だけ作って、使い回す
import * as T from 'three';
const R=Math.random;
const tex=(w,h,f)=>{ const c=document.createElement('canvas'); c.width=w;c.height=h; f(c.getContext('2d')); const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.magFilter=T.NearestFilter; return t };
export class Carpentry{
  constructor(s,grad){ this.s=s; const m=t=>new T.MeshToonMaterial({map:t,gradientMap:grad});
    const side=m(tex(64,16,x=>{ x.fillStyle='#d9a566';x.fillRect(0,0,64,16); for(let i=0;i<26;i++){ x.fillStyle=['#c48a4c','#e8bd83','#b87a3e'][i%3]; x.fillRect(R()*56|0,R()*16|0,8+R()*26|0,1) } x.fillStyle='#9a6030';x.fillRect(18,6,5,3);x.fillRect(44,10,4,3);x.fillStyle='#e8bd83';x.fillRect(19,7,3,1) }));
    const end=m(tex(16,16,x=>{ x.fillStyle='#ecc88f';x.fillRect(0,0,16,16); x.strokeStyle='#b87a3e'; for(const r of [2,4.5,7]){x.beginPath();x.arc(8,8,r,0,7);x.stroke()} }));
    this.box=new T.BoxGeometry(1,1,1); this.wood=[end,end,side,side,side,side];   // 長い向き＝x
    this.pool=Array.from({length:22},()=>{ const o=new T.Mesh(this.box,this.wood); o.castShadow=true; o.visible=false; s.add(o); return o });
    this.ink=new T.MeshBasicMaterial({color:0x07060c,toneMapped:false}); this.halo=new T.MeshBasicMaterial({color:0xfff2d0,transparent:true,opacity:.85});
    this.lines=Array.from({length:6},()=>{ const g=new T.Group(),a=new T.Mesh(this.box,this.halo),b=new T.Mesh(this.box,this.ink); a.scale.set(1,1.9,.5); g.add(a,b); g.visible=false; s.add(g); return g });
    this.mg=new T.SphereGeometry(.12,10,8); this.mm=[0xfffaf0,0xffb3c4].map(c=>new T.MeshToonMaterial({color:c,gradientMap:grad,emissive:c,emissiveIntensity:.25})); this.mochi=Array.from({length:18},(_,i)=>{ const o=new T.Mesh(this.mg,this.mm[i%2]); o.scale.set(1,.7,1); o.castShadow=true; o.visible=false; s.add(o); return o }) }
  // 角材1本。a と b は両端。太さ w
  beam(a,b,w=.17){ const o=this.pool.find(q=>!q.visible)||this.pool[0]; o.visible=true; this.span(o,a,b,w); return o }
  span(o,a,b,w){ const d=b.clone().sub(a),l=Math.max(.01,d.length()); o.position.copy(a).addScaledVector(d,.5); o.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),d.divideScalar(l)); o.scale.set(l,w,w) }
  line(a,b,w=.035){ const o=this.lines.find(q=>!q.visible)||this.lines[0]; o.visible=true; this.span(o,a,b,w); return o }
  show(){ this.pool[0].visible=this.lines[0].visible=this.mochi[0].visible=this.mochi[1].visible=true; for(const o of [this.pool[0],this.lines[0],this.mochi[0],this.mochi[1]])o.position.set(0,1,1) }
  clear(){ for(const o of [...this.pool,...this.lines,...this.mochi])o.visible=false } }
