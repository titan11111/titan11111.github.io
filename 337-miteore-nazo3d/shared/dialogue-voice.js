/* Recorded dialogue player: cancel stale async requests when the reader advances. */
(function(root){
 'use strict';
 function create(ctx,out,{isMuted=()=>false,onError=()=>{}}={}){
  let token=0,source=null;const buffers=new Map(),pending=new Map();
  const stats={requested:0,played:0,missing:[],errors:[],lastFile:null};
  const ready=fetch('voices/manifest-lv5.json?v=readings-1').then(r=>{if(!r.ok)throw Error('Voice manifest HTTP '+r.status);return r.json();}).then(m=>{m.lookup=new Map(m.entries.map(e=>[e.key,e]));return m;});
  function stop(){token++;if(source){try{source.stop();}catch(e){}source=null;}}
  async function buffer(file){
   if(buffers.has(file))return buffers.get(file);
   if(!pending.has(file))pending.set(file,fetch(file).then(r=>{if(!r.ok)throw Error(file+' HTTP '+r.status);return r.arrayBuffer();}).then(a=>ctx.decodeAudioData(a)).then(b=>{buffers.set(file,b);pending.delete(file);return b;}));
   return pending.get(file);
  }
  async function play(who,text){
   stop();const current=token;stats.requested++;
   try{
    const m=await ready,e=m.lookup.get(who+'\n'+text);
    if(!e){stats.missing.push({who,text});throw Error('Missing recorded dialogue: '+who);}
    const b=await buffer(e.file);if(current!==token||isMuted()||document.hidden)return;
    if(ctx.state==='suspended')await ctx.resume();if(current!==token)return;
    const s=ctx.createBufferSource(),g=ctx.createGain();g.gain.value=1.45;s.buffer=b;s.connect(g);g.connect(out);source=s;
    stats.lastFile=e.file;stats.played++;s.start();s.onended=()=>{s.disconnect();g.disconnect();if(source===s)source=null;};
   }catch(e){stats.errors.push(String(e));onError(e);}
  }
  async function prefetch(lines){try{const m=await ready;for(const [who,text] of lines.slice(0,2)){const e=m.lookup.get(who+'\n'+text);if(e)buffer(e.file).catch(()=>{});}}catch(e){/* play reports a user-facing loading error */}}
  return {ready,play,stop,prefetch,stats,buffer};
 }
 root.DialogueVoice={create};
})(globalThis);
