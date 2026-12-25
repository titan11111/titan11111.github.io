// 落ち葉：葉の形と葉脈を小さなドット絵にして、裏返りながら左右にゆれて落とす。地面に影、着地したら少し残って消える
const N=26,TAU=Math.PI*2;
const shapes={ // 中心が原点、上が葉先。大きさは±10くらい
  sakura:g=>{ g.moveTo(0,-11); g.bezierCurveTo(7,-6,7,4,0,9); g.bezierCurveTo(-7,4,-7,-6,0,-11) },
  icho:g=>{ g.moveTo(0,8); g.lineTo(-10,-3); g.quadraticCurveTo(-7,-10,-1,-8); g.lineTo(0,-4); g.lineTo(1,-8); g.quadraticCurveTo(7,-10,10,-3); g.closePath() },
  momiji:g=>{ const R=[11,4.4,10,4,8,3.4,3,3.4,8,4,10,4.4]; R.forEach((q,i)=>{ const a=-Math.PI/2+i/R.length*TAU; g[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q) }); g.closePath() } };
const KIND=[['sakura','#8fb544','#c3d86a','#4c6a26'],['sakura','#cf8a34','#f0b95a','#7a4418'],['icho','#e8b430','#ffdf76','#96681a'],['momiji','#cc5a30','#f08a50','#7a2a1a'],['sakura','#a86a34','#cf9254','#5c3418']];
const make=([s,c,l,d],back)=>{ const v=document.createElement('canvas'); v.width=v.height=N; const g=v.getContext('2d',{willReadFrequently:true}); g.translate(N/2,N/2); g.lineJoin='round';
  g.beginPath(); shapes[s](g); g.lineWidth=3; g.strokeStyle=d; g.stroke(); g.fillStyle=back?l:c; g.fill(); g.save(); g.clip(); g.fillStyle=back?c:l; g.globalAlpha=.75; g.fillRect(-12,-12,11.5,24); g.restore();
  g.strokeStyle=d; g.lineWidth=1.3; g.beginPath(); g.moveTo(0,s==='icho'?1:-8); g.lineTo(0,12); if(s==='sakura')for(const y of [-4,0,4]){ g.moveTo(0,y+2); g.lineTo(4,y-1); g.moveTo(0,y+2); g.lineTo(-4,y-1) } if(s==='icho')for(const x of [-6,-3,3,6]){ g.moveTo(0,6); g.lineTo(x,-4) } if(s==='momiji')for(const x of [-7,7]){ g.moveTo(0,1); g.lineTo(x,-2) } g.stroke();
  const D=g.getImageData(0,0,N,N),a=D.data; for(let i=3;i<a.length;i+=4)a[i]=a[i]>110?255:0; g.putImageData(D,0,0); return v }; // にじみを消して、ドットにする
export class Leaves{
  constructor(){ this.L=[]; this.art=KIND.map(k=>[make(k,0),make(k,1)]); this.t=0; this.wind=0 }
  clear(){ this.L=[] }
  update(dt,[cx,cy],w,h){ this.t+=dt; this.wind=10+9*Math.sin(this.t*.31)+Math.max(0,Math.sin(this.t*.53))**6*46; // ときどき、強めの風
    if(this.L.length<11&&Math.random()<dt*(1.1+this.wind*.03))this.L.push({x:cx-30+Math.random()*(w+10),y:cy+20+Math.random()*h,z:110+Math.random()*130,k:Math.floor(Math.random()*KIND.length),p:Math.random()*TAU,r:Math.random()*TAU,s:.5+Math.random()*.16,v:20+Math.random()*12,rest:0});
    for(const l of this.L){ if(l.z>0){ l.p+=dt*(2+this.wind*.02); l.z-=l.v*(1-.45*Math.abs(Math.cos(l.p)))*dt; l.x+=(this.wind+Math.cos(l.p)*22)*dt; l.r+=Math.cos(l.p)*1.3*dt; if(l.z<=0){l.z=0;l.rest=3.2} } else { l.rest-=dt; if(this.wind>40){ l.x+=(this.wind-34)*dt*2; l.r+=dt*2.4 } } } this.L=this.L.filter(l=>l.z>0||l.rest>0) }
  draw(g,air){ for(const l of this.L){ if((l.z>0)!==air)continue; if(air){ const a=.26*Math.max(0,1-l.z/200); g.fillStyle=`rgba(30,16,44,${a})`; g.beginPath(); g.ellipse(l.x,l.y,4.5,1.8,0,0,TAU); g.fill() }
      const q=air?Math.cos(l.p*1.5+l.r):1,f=Math.max(.22,Math.abs(q)); g.save(); g.globalAlpha=air?Math.min(1,(l.z>200?(240-l.z)/40:1)):Math.min(1,l.rest); g.translate(l.x,l.y-l.z); g.rotate(l.r+(air?Math.sin(l.p)*.5:0)); g.scale(l.s*(air?f:1),l.s*(air?1:.72)); g.imageSmoothingEnabled=true; g.drawImage(this.art[l.k][q<0?1:0],-N/2,-N/2); g.restore() } }
}
