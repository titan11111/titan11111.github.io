// 薬の道具：薬包、大きな薬研（やげん＝薬をひく舟形の台と車輪）
import * as T from 'three';
export class Pharmacy{
  constructor(s,grad){ const m=(c,e=0)=>new T.MeshToonMaterial({color:c,gradientMap:grad,emissive:c,emissiveIntensity:e,side:2}); const add=o=>{ o.visible=false; o.traverse(q=>{q.castShadow=true}); s.add(o); return o };
    // 薬包：白い紙を三角にたたんだ形。緑の印つき
    const g=new T.BufferGeometry(); const v=[-.13,-.08,0, .13,-.08,0, 0,.13,0, 0,-.01,.05, 0,-.01,-.05]; g.setAttribute('position',new T.BufferAttribute(new Float32Array(v),3)); g.setIndex([0,1,3, 1,2,3, 2,0,3, 1,0,4, 2,1,4, 0,2,4]); g.computeVertexNormals(); const pm=m(0xfffdf4,.3),gm=m(0x5ab04a,.3);
    this.packs=Array.from({length:9},()=>{ const o=new T.Group(),b=new T.Mesh(g,pm),c=new T.Mesh(new T.CircleGeometry(.032,8),gm); c.position.set(0,-.01,.052); o.add(b,c); return add(o) });
    // 車輪：青銅の円盤に、木の心棒
    const w=new T.Group(),br=m(0xb88a4a,.06),dk=m(0x7a5426),wd=m(0x9a6236); const disc=new T.Mesh(new T.CylinderGeometry(1,1,.16,28),br); disc.rotation.x=Math.PI/2; w.add(disc); for(const [r,h,q] of [[.86,.24,dk],[.36,.34,br]]){ const o=new T.Mesh(new T.CylinderGeometry(r,r,h,24),q); o.rotation.x=Math.PI/2; w.add(o) } for(let i=0;i<6;i++){ const o=new T.Mesh(new T.BoxGeometry(.12,.44,.3),br),a=i/6*6.283; o.position.set(Math.cos(a)*.6,Math.sin(a)*.6,0); o.rotation.z=a+Math.PI/2; w.add(o) } const ax=new T.Mesh(new T.CylinderGeometry(.1,.1,1.5,10),wd); ax.rotation.x=Math.PI/2; w.add(ax); this.wheel=add(w);
    // 舟：両はしが上がった、細長い受け皿
    const N=18,M=8,p=[],ix=[]; for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){ const u=i/N*2-1,a=(j/M-.5)*Math.PI*.9,r=.62*(1-u*u*.55); p.push(u*2.3,.62+u*u*.5-Math.cos(a)*r*.95,Math.sin(a)*r) } for(let i=0;i<N;i++)for(let j=0;j<M;j++){ const a=i*(M+1)+j; ix.push(a,a+M+1,a+1,a+1,a+M+1,a+M+2) } const bg=new T.BufferGeometry(); bg.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3)); bg.setIndex(ix); bg.computeVertexNormals(); this.boat=add(new T.Mesh(bg,dk)) }
  pack(){ const o=this.packs.find(q=>!q.visible)||this.packs[0]; o.visible=true; o.scale.setScalar(1); return o }
  show(){ for(const o of [this.packs[0],this.wheel,this.boat]){o.visible=true;o.position.set(0,1,1)} }
  clear(){ for(const o of [...this.packs,this.wheel,this.boat])o.visible=false } }
