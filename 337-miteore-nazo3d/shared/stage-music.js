/* Original Chinese adventure scores for Miteore! Deshi yo. No external music assets. */
(function(root){
 'use strict';
 const SCORES={
  1:{name:'小鐘の村・青空の拳',key:50,bpm:132,swing:0,theme:'village',chords:[0,5,7,0,9,5,7,0],a:[12,14,16,null,19,16,14,12,9,12,14,16,14,null,9,null,12,16,19,21,19,16,14,null,16,14,12,9,12,null,7,null],b:[21,19,16,19,14,16,12,null,16,19,21,24,21,null,19,null,21,19,16,14,12,14,16,19,16,14,12,9,12,null,null,null]},
  2:{name:'竹林・風渡る修行道',key:55,bpm:108,swing:0,theme:'bamboo',air:true,chords:[0,9,5,7,0,5,2,7],a:[19,null,21,19,16,14,12,null,14,16,19,null,16,null,14,null,12,14,16,19,21,null,19,16,14,null,12,9,12,null,null,null],b:[24,null,21,19,21,19,16,null,19,21,24,26,24,null,21,null,19,16,14,16,19,null,14,null,16,14,12,9,12,null,null,null]},
  3:{name:'飛瀑・龍門を駆けろ',key:45,bpm:144,swing:0,theme:'waterfall',minor:true,glass:true,chords:[0,5,7,0,10,5,7,0],a:[12,19,15,17,19,null,22,19,17,15,12,15,17,19,17,null,12,15,17,19,22,24,22,19,17,19,15,12,10,null,12,null],b:[24,22,19,22,24,27,24,null,22,19,17,15,17,19,22,null,24,22,19,17,19,22,19,15,17,15,12,10,12,null,null,null]},
  4:{name:'妖怪市・化かしの大行進',key:48,bpm:126,swing:.10,theme:'market',minor:true,jazz:true,chords:[0,10,5,7,0,5,10,7],a:[12,null,15,19,17,15,12,10,7,10,12,null,15,12,10,null,12,15,17,null,19,17,15,12,10,12,15,17,15,null,12,null],b:[19,22,24,null,22,19,17,15,17,19,22,19,17,null,15,null,19,17,15,12,15,17,19,22,19,15,12,10,12,null,null,null]},
  5:{name:'仙人山・天響の大団円',key:50,bpm:124,swing:0,theme:'summit',strings:true,chords:[0,5,9,7,0,5,7,0],a:[12,null,16,19,21,19,16,null,14,16,19,21,24,null,21,null,19,16,14,12,14,16,19,null,16,19,21,24,21,19,16,null],b:[24,21,19,16,19,21,24,26,28,null,26,24,21,24,19,null,24,21,19,16,14,16,19,21,19,16,14,12,14,16,12,null]}
 };
 const hz=m=>440*Math.pow(2,(m-69)/12);
 function start(ctx,out,level,options={}){
  const score=SCORES[level]||SCORES[1],mix=ctx.createGain();root.StageMusic.current={stage:level,name:score.name,bpm:score.bpm};mix.gain.value=0;mix.connect(out);
  const dry=ctx.createGain();dry.gain.value=.72;dry.connect(mix);
  const reverb=ctx.createConvolver(),wet=ctx.createGain();wet.gain.value=score.air?.25:.13;
  const impulse=ctx.createBuffer(2,Math.round(ctx.sampleRate*.9),ctx.sampleRate);
  let seed=107+level;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let c=0;c<2;c++){const data=impulse.getChannelData(c);for(let i=0;i<data.length;i++)data[i]=(random()*2-1)*Math.pow(1-i/data.length,3)*.7;}
  reverb.buffer=impulse;reverb.connect(wet);wet.connect(mix);
  const real=new Float32Array([0,1,.34,.18,.08,.025]),imag=new Float32Array(6),piano=ctx.createPeriodicWave(real,imag);
  const noise=ctx.createBuffer(1,Math.round(ctx.sampleRate*.13),ctx.sampleRate),nd=noise.getChannelData(0);
  for(let i=0;i<nd.length;i++)nd[i]=random()*2-1;
  let next=ctx.currentTime+.06,step=0,timer,stopped=false;
  const beat=60/score.bpm,stepTime=beat/2;
  function note(m,t,d,vol,type='piano',pan=0){
   const osc=ctx.createOscillator(),gain=ctx.createGain(),p=ctx.createStereoPanner();
   if(type==='piano')osc.setPeriodicWave(piano);else osc.type=type==='strings'?'sawtooth':type==='air'?'sine':type;
   osc.frequency.value=hz(m);osc.detune.value=type==='strings'?Math.sin(step*.7)*4:0;p.pan.value=pan;
   const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=type==='strings'?1200:type==='triangle'?700:score.glass?6500:2700;
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(Math.max(.001,vol),t+(type==='strings'?.15:.008));
   gain.gain.exponentialRampToValueAtTime(.0001,t+Math.max(d,.18));
   osc.connect(filter);filter.connect(gain);gain.connect(p);p.connect(dry);if(type!=='triangle')p.connect(reverb);
   osc.start(t);osc.stop(t+Math.max(d,.18)+.04);osc.onended=()=>{osc.disconnect();filter.disconnect();gain.disconnect();p.disconnect();};
  }
  function drum(t,kind,vol){
   if(kind==='kick'){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(38,t+.14);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+.18);o.connect(g);g.connect(dry);o.start(t);o.stop(t+.2);o.onended=()=>{o.disconnect();g.disconnect();};return;}
   const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=noise;
   f.type=kind==='hat'?'highpass':'bandpass';f.frequency.value=kind==='hat'?6000:1800;f.Q.value=.65;
   g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+(kind==='hat'?.045:.11));n.connect(f);f.connect(g);g.connect(dry);n.start(t);n.onended=()=>{n.disconnect();f.disconnect();g.disconnect();};
  }
  function schedule(t,i){
   const bar=Math.floor(i/8)%32,pos=i%8,section=bar<4?'intro':bar<12?'A':bar<20?'B':bar<24?'bridge':'return';
   const phraseBar=section==='intro'?bar:section==='A'?bar-4:section==='B'?bar-12:section==='bridge'?bar-20:bar-24;
   const degree=score.chords[phraseBar%8],rootNote=score.key+degree;
   const minor=score.minor?![7,10].includes(degree):[2,9].includes(degree),triad=[rootNote+12,rootNote+(minor?15:16),rootNote+19];
   const phrase=section==='B'?score.b:score.a,index=(phraseBar*8+pos)%32,melody=phrase[index];
   const bridge=section==='bridge',intro=section==='intro',leadType=score.air?'air':score.glass?'piano':'square';
   // A 32-bar arrangement: intro, A, B, breakdown, varied return.
   // Phrases have rests, held notes and question/answer contours, rather than a fixed ostinato lead.
   if(melody!==null&&(!intro||bar>=2)&&( !bridge||pos%2===0)){
    const duration=phrase[(index+1)%32]===null?beat*1.25:beat*.40;
    note(score.key+melody+(score.air?12:bridge?-12:0),t,duration,score.air?.034:.028,leadType,-.14);
    if(score.strings&&section==='B')note(score.key+melody-12,t+.01,duration,.018,'triangle',.16);
    if(score.glass&&section!=='intro')note(score.key+melody+12,t+.018,beat*.3,.010,'sine',.35);
   }
   // Root/fifth bass changes to passing notes during the B section.
   if(pos%2===0){const walk=section==='B'?[0,7,12,minor?10:11]:[0,7,0,7];note(rootNote-12+walk[pos/2],t,beat*.65,bridge?.036:.061,'triangle',-.06);}
   // Plucked Chinese-lute-like arpeggios, flute answers and sustained summit harmony.
   const arp=[0,2,1,2,0,1,2,1];
   if(!bridge&&(pos%2===1||score.glass))note(triad[arp[pos]]+(section==='B'&&pos>3?12:0),t,beat*.35,score.air?.018:.023,'piano',pos%2?.42:-.42);
   if(pos===0||pos===4){if(score.strings||score.air)triad.forEach((n,k)=>note(n,t+k*.012,beat*(score.strings?2:1.4),.013,score.strings?'strings':'air',(k-1)*.4));else if(!intro)triad.forEach((n,k)=>note(n,t+k*.009,beat*.45,.012,'piano',(k-1)*.3));}
   if((section==='B'||section==='return')&&pos===6&&phraseBar%2===1)note(score.key+phrase[(index+2)%32],t+stepTime*.5,beat*.5,.016,'air',.4);
   // Distinct drum grooves with bar-end fills; the bamboo stage leaves breathing room.
   if(!bridge){if(pos===0||pos===(score.jazz?5:4))drum(t,'kick',score.air?.025:.045);
    if(!score.air&&(pos===2||pos===6))drum(t,'snare',.022);
    if(pos%2===1||score.jazz)drum(t,'hat',score.air?.006:.009);
    if(phraseBar%4===3&&pos>=6){drum(t,'snare',.017);if(!score.air)drum(t+stepTime*.5,'snare',.013);}
   }else if(pos===0)drum(t,'kick',.025);
  }
  function tick(){if(stopped)return;const now=ctx.currentTime,quiet=document.hidden||options.isMuted?.(),end=options.isEnding?.();
   mix.gain.setTargetAtTime(quiet||end?0:options.duck?.()?.34:.82,now,.07);
   if((ctx.state!=='running'&&typeof ctx.startRendering!=='function')||quiet||end){next=now+.06;return;}
   if(next<now-.2)next=now+.04;
   while(next<now+.24){schedule(next+(step%2?score.swing*stepTime:0),step);step++;next+=stepTime;}
  }
  if(typeof ctx.startRendering==='function'){mix.gain.value=.82;for(let i=0,t=.06;t<ctx.length/ctx.sampleRate;i++,t+=stepTime)schedule(t+(i%2?score.swing*stepTime:0),i);}else{timer=setInterval(tick,90);tick();}
  function stop(){if(stopped)return;stopped=true;clearInterval(timer);mix.gain.setTargetAtTime(0,ctx.currentTime,.04);setTimeout(()=>{dry.disconnect();reverb.disconnect();wet.disconnect();mix.disconnect();},1200);}
  addEventListener('pagehide',stop,{once:true});
  return {name:score.name,stage:level,bars:32,form:['intro','A','B','bridge','return'],stop};
 }
 root.StageMusic={start,scores:SCORES};
})(globalThis);
