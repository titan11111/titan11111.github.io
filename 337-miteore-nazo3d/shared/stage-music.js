/* Original mystery scores for Miteore! Deshi yo. No external music assets. */
(function(root){
 'use strict';
 const SCORES={
  1:{name:'小鐘に残る手掛かり',key:50,bpm:94,swing:0,piano:true,chords:[0,5,8,7,0,3,5,7],mel:[12,15,19,17,15,null,14,10,12,null,7,10,14,15,11,null]},
  2:{name:'竹影に消えた足音',key:52,bpm:72,swing:0,air:true,chords:[0,8,5,7,0,3,8,7],mel:[19,null,15,14,null,11,12,null,7,null,8,11,12,null,19,null]},
  3:{name:'水底の証言',key:45,bpm:86,swing:0,glass:true,chords:[0,5,3,7,8,5,0,7],mel:[12,19,15,22,19,15,14,19,12,15,17,20,19,14,11,14]},
  4:{name:'妖怪市・午前零時',key:48,bpm:114,swing:.12,jazz:true,chords:[0,5,2,7,0,8,5,7],mel:[12,null,15,18,19,18,15,14,12,10,7,null,11,14,17,14]},
  5:{name:'天響・最後の推理',key:50,bpm:90,swing:0,strings:true,chords:[0,8,5,7,0,3,8,7],mel:[12,19,17,15,14,null,11,7,12,15,19,22,20,19,14,11]}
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
   const bar=Math.floor(i/8),pos=i%8,degree=score.chords[bar%score.chords.length],rootNote=score.key+degree;
   const major=[7,3,8].includes(degree),triad=[rootNote+12,rootNote+(major?16:15),rootNote+19];
   const melody=score.mel[(i+Math.floor(bar/8)*4)%score.mel.length];
   // Melody: original sparse motifs, with short spaces for the investigation.
   if(melody!==null&&(bar%4!==3||pos<6)){
    const octave=score.air?12:0;
    note(score.key+melody+octave,t,score.air?beat*1.7:score.glass?beat*.85:beat*.65,score.air?.026:score.jazz?.037:.04,score.air?'air':'piano',-.12);
    if(score.glass)note(score.key+melody+12,t+.012,beat*.65,.012,'sine',.3);
   }
   // Low ostinato / walking bass.
   if(pos%2===0){const walking=score.jazz?[0,7,10,11][pos/2]:[0,0,7,0][pos/2];note(rootNote-12+walking,t,beat*.83,.075,'triangle',0);}
   // Distinct accompaniment for each scene.
   if(score.glass){note(triad[pos%3]+(pos>3?12:0),t,beat*.55,.018,'sine',pos%2?.45:-.45);}
   else if(score.air){if(pos===0||pos===4)triad.forEach((n,k)=>note(n,t+k*.015,beat*2,.014,'air',(k-1)*.4));}
   else if(score.strings){if(pos===0)triad.forEach((n,k)=>note(n,t+k*.012,beat*3.8,.021,'strings',(k-1)*.4));if(pos===3||pos===6)note(rootNote+24,t,beat*.6,.025,'piano',.2);}
   else if(pos===2||pos===6){triad.forEach((n,k)=>note(n,t+k*.008,beat*.65,.025,'piano',(k-1)*.3));}
   if(!score.air){if(pos===0||pos===4)drum(t,'kick',score.strings?.065:.045);if(pos===2||pos===6)drum(t,'snare',score.jazz?.028:.013);drum(t,'hat',score.jazz?.015:.006);}
   else if(pos===3||pos===7)drum(t,'hat',.008);
  }
  function tick(){if(stopped)return;const now=ctx.currentTime,quiet=document.hidden||options.isMuted?.(),end=options.isEnding?.();
   mix.gain.setTargetAtTime(quiet||end?0:options.duck?.()?.34:.82,now,.07);
   if((ctx.state!=='running'&&typeof ctx.startRendering!=='function')||quiet||end){next=now+.06;return;}
   if(next<now-.2)next=now+.04;
   while(next<now+.24){schedule(next+(step%2?score.swing*stepTime:0),step);step++;next+=stepTime;}
  }
  timer=setInterval(tick,90);tick();
  function stop(){if(stopped)return;stopped=true;clearInterval(timer);mix.gain.setTargetAtTime(0,ctx.currentTime,.04);setTimeout(()=>{dry.disconnect();reverb.disconnect();wet.disconnect();mix.disconnect();},1200);}
  addEventListener('pagehide',stop,{once:true});
  return {name:score.name,stage:level,stop};
 }
 root.StageMusic={start,scores:SCORES};
})(globalThis);
