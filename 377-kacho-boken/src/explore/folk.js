// 町を歩く人と動物。決まった用事の場所を順にまわり、店をのぞいたり、休んだりする
const D={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
export class Folk{
  constructor(list,f){ this.L=list.filter(o=>!(o.hide&&f[o.hide])&&!(o.need&&!f[o.need])).map((o,k)=>{ const i=o.lead?0:(k*2+1)%o.pts.length,q=o.pts?.[i]||[0,0]; return {...o,folk:1,x:q[0],y:q[1],i,d:q[2]||'down',m:0,w:.4+k*.9%3,mv:false,say:'',st:0,trail:[]} }); for(const o of this.L)if(o.lead){ const h=this.L.find(q=>q.id===o.lead); if(h){o.x=h.x-24;o.y=h.y+3} } }
  update(dt,p,busy,ok){ for(const o of this.L){ o.mv=false; o.st=Math.max(0,o.st-dt); if(!o.st)o.say=''; const near=Math.hypot(p.x-o.x,p.y-o.y);
      if(busy&&near<96)continue;
      if(o.lead){ const h=this.L.find(q=>q.id===o.lead); if(!h)continue; if(h.mv)h.trail.unshift([h.x,h.y]); if(h.trail.length>90)h.trail.length=90; let l=0,t=null; for(let i=1;i<h.trail.length;i++){ l+=Math.hypot(h.trail[i][0]-h.trail[i-1][0],h.trail[i][1]-h.trail[i-1][1]); if(l>30){t=h.trail[i];break} } if(t)this.step(o,t[0],t[1]+2,dt,o.v||80); else if(!h.mv&&h.w>1&&!o.st&&Math.random()<dt*.25){o.say=o.cry;o.st=1.1} continue }
      if(o.w>0){ o.w-=dt; if(o.w<=0){ o.i=(o.i+1)%o.pts.length } continue }
      const q=o.pts[o.i],dx=q[0]-o.x,dy=q[1]-o.y,L=Math.hypot(dx,dy)||1; if(near<30&&((p.x-o.x)*dx+(p.y-o.y)*dy)/L>4){ // 前に人がいたら少し待ち、よけて通る
        o.bl=(o.bl||0)+dt; if(o.bl<.7)continue; const s=(o.x-p.x)*-dy+(o.y-p.y)*dx>=0?1:-1; for(const k of[s,-s]){ const ax=o.x-dy/L*k*12,ay=o.y+dx/L*k*12; if(ok(ax,ay)){ this.step(o,o.x-dy/L*k*40,o.y+dx/L*k*40,dt,o.v||48); break } } if(o.bl<3)continue } else o.bl=0;
      if(this.step(o,q[0],q[1],dt,o.v||48)){ if(q[2])o.d=q[2]; o.w=q[3]?q[3]*(.7+Math.random()*.7):.01; if(q[3]&&o.hum&&Math.random()<.7){ o.say=o.hum[Math.floor(Math.random()*o.hum.length)]; o.st=1.8 } } } }
  step(o,x,y,dt,v){ const dx=x-o.x,dy=y-o.y,L=Math.hypot(dx,dy),s=Math.min(L,v*dt); if(L<1.2)return true; o.x+=dx/L*s; o.y+=dy/L*s; o.m+=s; o.mv=true; o.d=Math.abs(dx)>=Math.abs(dy)*.9?(dx<0?'left':'right'):(dy<0?'up':'down'); return false }
  face(o,p){ const dx=p.x-o.x,dy=p.y-o.y; o.d=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down') } }
