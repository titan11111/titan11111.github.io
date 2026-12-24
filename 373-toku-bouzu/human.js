// Blenderで作った人物を動かす部品。play=動き、face=表情、say=口パク
import * as THREE from 'three';
export class Human{
  constructor(gltf,id,lite){ this.id=id; this.o=new THREE.Group(); const m=this.m=gltf.scene; this.o.add(m); this.mix=new THREE.AnimationMixer(m); this.act={}; this.morphs=[]; this.w={}; this.goal=''; this.blink=1+Math.random()*3; this.lip=0; this.home='idle'; this.bones={}; this.t=Math.random()*9;
    m.traverse(n=>{ if(n.isBone)this.bones[n.name]=n; if(!n.isMesh)return; const q=n.material,k=q.name; n.frustumCulled=false; n.receiveShadow=true; n.castShadow=!/Brows|Lashes|Eyes|Juban|Teeth/.test(k); q.envMapIntensity=.7;
      const solid=(a,s)=>{q.transparent=false;q.depthWrite=true;q.alphaTest=a;q.side=s};
      if(/Hair/.test(k)){solid(.38,THREE.DoubleSide);q.roughness=.55} else if(/Suit|Juban|Mage/.test(k)){solid(/Suit/.test(k)?.4:0,THREE.DoubleSide);q.shadowSide=THREE.BackSide} else if(/Teeth/.test(k)){solid(.4,THREE.FrontSide);q.color.setRGB(.92,.86,.80);q.envMapIntensity=.1;
        n.geometry.computeBoundingBox(); const zf=n.geometry.boundingBox.max.z.toFixed(4); // 口の奥ほど暗く（影の代わり）
        q.onBeforeCompile=h=>{h.vertexShader='varying float vD;\n'+h.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvD=position.z;');h.fragmentShader='varying float vD;\n'+h.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>\ndiffuseColor.rgb*=mix(.10,1.,smoothstep(${zf}-.034,${zf}-.010,vD));`)}}
      else if(/Brows|Lashes/.test(k)){q.transparent=true;q.depthWrite=false;q.alphaTest=.04;q.side=THREE.DoubleSide;if(/Lashes/.test(k)&&/Bouzu|Gonza|Tahei|Kuma|Oni|Kappa/.test(id))q.opacity=.42} else if(/Eyes/.test(k)){q.transparent=true;q.depthWrite=false;q.alphaTest=.02;q.roughness=.12;q.envMapIntensity=2.5}
      if(n.morphTargetDictionary)this.morphs.push(n) });
    for(const a of gltf.animations){ a.tracks=a.tracks.filter(t=>!/^(Jaw|LeftEye|RightEye)\./.test(t.name)); this.act[a.name.split('|').pop()]=this.mix.clipAction(a) } this.play('idle') }
  play(n,once=false,fade=.28){ const a=this.act[n]; if(!a||(this.cur===n&&!once))return; const p=this.act[this.cur]; a.reset(); a.timeScale=1; a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat); a.clampWhenFinished=once; a.play(); if(p&&p!==a)a.crossFadeFrom(p,fade,false); if(this.cur!==n)this.since=this.cur?0:1; this.cur=n; this.left=once?a.getClip().duration:0 }
  face(n){ this.goal=n||'' } say(s){ this.lip=s }
  tick(dt){ this.t+=dt; this.since+=dt; if(this.left>0&&(this.left-=dt)<=.2){this.left=0;this.play(this.home)} this.mix.update(dt); if(!this.morphs.length)return; this.lip=Math.max(0,this.lip-dt); this.blink-=dt; if(this.blink<-.16)this.blink=1.6+Math.random()*3.6;
    const shut=/meisou|namida|satori|akubi|oowarai|nemui/.test(this.goal), b=this.blink<0&&!shut?Math.sin(-this.blink/.16*Math.PI):0, l=this.lip>0&&!/akubi|gyouten/.test(this.goal)?(.35+.65*Math.abs(Math.sin(this.t*11)*Math.sin(this.t*4.3+1))):0, k=1-Math.exp(-dt*9);
    for(const n in this.morphs[0].morphTargetDictionary){ const g=n==='blink'?b:n==='talk'?l*.8:n===this.goal?1:0; const v=this.w[n]=(n==='blink'?g:(this.w[n]||0)+(g-(this.w[n]||0))*(n==='talk'?.5:k)); for(const m of this.morphs)m.morphTargetInfluences[m.morphTargetDictionary[n]]=v } }
}
