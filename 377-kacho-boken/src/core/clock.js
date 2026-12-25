// ゲーム内の時計。止める・遅くする（ヒットストップ、スロー）を一か所で扱う
const waits=[],tweens=[]; export const clock={t:0,scale:1,stop:0,fast:1};
export const wait=s=>new Promise(r=>waits.push({at:clock.t+s,r}));
export const tween=(d,fn,ease=x=>x)=>new Promise(r=>tweens.push({t:0,d,fn,ease,r}));
export const ease={ out:x=>1-(1-x)**3, in:x=>x**3, io:x=>x<.5?4*x**3:1-(-2*x+2)**3/2, back:x=>1+2.7*(x-1)**3+1.7*(x-1)**2, pop:x=>Math.sin(x*Math.PI) };
export const hitstop=s=>{ clock.stop=Math.max(clock.stop,s) };
export function tick(real){ let dt=real*clock.fast; if(clock.stop>0){clock.stop-=dt;return 0} dt*=clock.scale; clock.t+=dt;
  for(let i=tweens.length-1;i>=0;i--){const w=tweens[i];w.t+=dt;const p=Math.min(1,w.t/w.d);w.fn(w.ease(p),p);if(p>=1){tweens.splice(i,1);w.r()}}
  for(let i=waits.length-1;i>=0;i--)if(waits[i].at<=clock.t)waits.splice(i,1)[0].r(); return dt }
export const reset=()=>{waits.length=tweens.length=0;clock.scale=1;clock.stop=0};
