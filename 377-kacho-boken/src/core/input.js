// 入力：キーボード、画面の十字キー（指をすべらせてもよい）、A/B。pad は歩くときの向き
export const pad={x:0,y:0};
export function initInput(on){ const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',KeyZ:'a',Enter:'a',Space:'a',KeyX:'b',Escape:'b',Backspace:'b',Tab:'memo',KeyM:'memo'}, dn=new Set(); let tx=0,ty=0;
  const calc=()=>{ pad.x=tx+(dn.has('right')?1:0)-(dn.has('left')?1:0); pad.y=ty+(dn.has('down')?1:0)-(dn.has('up')?1:0) };
  addEventListener('keydown',e=>{ const k=map[e.code]; if(!k||e.target.matches?.('input'))return; if(document.querySelector('#picker.on')){ if(k==='memo'||(k==='a'&&e.code!=='KeyZ'&&e.target.closest?.('#picker footer')))return; e.preventDefault(); on(k,e.repeat); return } if(document.querySelector('#sheet.on')||document.querySelector('#title.on')){ if(k==='b')on('b'); return } e.preventDefault(); dn.add(k); calc(); on(k,e.repeat) });
  addEventListener('keyup',e=>{ const k=map[e.code]; dn.delete(k); calc(); if(k==='a')on('aup') }); addEventListener('blur',()=>{dn.clear();tx=ty=0;calc()});
  // 十字キー：親指を置いたところから効き、行きすぎたら中心がついてくる（反対へ返すとき、親指を大きく動かさなくてよい）
  const d=document.querySelector('#dpad'),pic=d.querySelector('svg'); let cur='',tm,c=null,sec=-1; const A8=Math.PI/4;
  const dir=e=>{ const R=c.r; let x=e.clientX-c.x,y=e.clientY-c.y,L=Math.hypot(x,y); if(L>R){ c.x+=x*(1-R/L); c.y+=y*(1-R/L); x*=R/L; y*=R/L; L=R } const lim=v=>Math.max(-20,Math.min(20,v)); pic.style.transform=`translate(${lim(c.x-c.x0)}px,${lim(c.y-c.y0)}px)`;
    if(L<R*(sec<0?.17:.11)){ sec=-1; tx=ty=0; calc(); return '' }
    // 上下左右を広め（60度）、ななめをせまめ（30度）に。境目では、いまの向きを少しだけ優先して、ふらつきを止める
    const g=Math.atan2(y,x),gap=i=>Math.abs(Math.atan2(Math.sin(g-i*A8),Math.cos(g-i*A8))),wide=i=>i%2?.262:.524; if(sec<0||gap(sec)>wide(sec)+.12){ sec=0; for(let i=0;i<8;i++)if(gap(i)<=wide(i)+1e-6){sec=i;break} }
    tx=Math.round(Math.cos(sec*A8)*100)/100; ty=Math.round(Math.sin(sec*A8)*100)/100; calc(); return Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up') };
  const set=k=>{ if(k===cur)return; cur=k; d.dataset.k=k; clearTimeout(tm); clearInterval(tm); if(k){ on(k); navigator.vibrate?.(8); const f=k; tm=setTimeout(()=>{tm=setInterval(()=>cur===f&&on(f,true),110)},280) } };
  const start=e=>{ const r=d.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2; c={x,y,x0:x,y0:y,r:Math.min(34,r.width*.23),id:e.pointerId}; sec=-1; set(dir(e)) }, stop=()=>{ if(!c)return; c=null; sec=-1; tx=ty=0; calc(); set(''); pic.style.transform='' };
  d.addEventListener('pointerdown',e=>{ e.preventDefault(); d.setPointerCapture(e.pointerId); start(e) }); d.addEventListener('pointermove',e=>{ if(c&&e.pointerId===c.id)set(dir(e)) }); for(const n of ['pointerup','pointercancel','lostpointercapture'])d.addEventListener(n,e=>{ if(c&&e.pointerId===c.id)stop() }); addEventListener('blur',stop);
  for(const k of ['a','b']){ const b=document.querySelector('#btn'+k.toUpperCase()); b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('on');navigator.vibrate?.(10);on(k)}); for(const n of ['pointerup','pointercancel'])b.addEventListener(n,()=>{b.classList.remove('on');if(k==='a')on('aup')}) }
  document.addEventListener('contextmenu',e=>e.preventDefault()); document.addEventListener('dblclick',e=>e.preventDefault()); }
