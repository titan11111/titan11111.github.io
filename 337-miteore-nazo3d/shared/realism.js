import * as T from 'three';
import {CCDIKSolver} from 'three/addons/animation/CCDIKSolver.js';

// Detailed meshes, weights and clips are authored/exported in Blender, not generated here.
export function installCharacter(ch,gltf,kind){
 for(const child of ch.g.children)child.visible=false;
 const model=gltf.scene;ch.g.add(model);if(kind==='brute')ch.g.scale.setScalar(1);
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
 const mixer=new T.AnimationMixer(model),clips={};
 for(const clip of gltf.animations)clips[clip.name]=mixer.clipAction(clip);
 clips.Idle?.play();
 let skin;model.traverse(o=>{if(o.isSkinnedMesh&&!skin)skin=o;});
 const bones=skin?.skeleton.bones||[],index=n=>bones.findIndex(b=>b.name===n),iks=[];
 for(const side of ['L','R'])for(const part of ['Foot','Hand']){
  const names=part==='Foot'?[side+'Shin',side+'Leg']:[side+'Forearm',side+'UpperArm'];
  if([side+part,side+part+'Target',...names].every(n=>index(n)>=0))iks.push({target:index(side+part+'Target'),effector:index(side+part),links:names.map(n=>({index:index(n)})),iteration:5,maxAngle:.45});
 }
 ch.realActor={model,mixer,clips,skin,bones,iks,solver:skin?new CCDIKSolver(skin,iks):null,mode:'Idle',last:new T.Vector3(),travel:0,kind,ikError:0};
 ch.realActor.last.copy(ch.g.position);ch.glb=true;
 // Original game animation references remain safe; visual animation uses the exported rig.
 ch.armL=new T.Object3D();ch.armR=new T.Object3D();ch.legL=new T.Object3D();ch.legR=new T.Object3D();ch.arm=ch.armL;ch.arm2=ch.armR;
 return ch.realActor;
}

export function createRealism({scene,camera,renderer,sun,colliders,stage,actors,state,getAudio,bellObject,striker}){
 const stats={version:'1.0.0',stage,pbr:0,normalMaps:0,roughnessMaps:0,aoReceivers:0,hdr:false,softShadows:false,rigged:0,ikChains:0,spatialSounds:0,bellPlays:0,footsteps:0,frames:0};
 const mobile=innerWidth<900,low=(navigator.deviceMemory||8)<4;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=stage===4?1.2:1.06;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 sun.shadow.mapSize.set(low?512:1024,low?512:1024);sun.shadow.bias=-.00025;sun.shadow.normalBias=.025;sun.shadow.radius=3;stats.softShadows=true;
 const lightOffset=sun.position.clone(),sunTarget=sun.target;scene.add(sunTarget);
 const textureCache={},converted=new WeakMap(),allMaterials=new Set();
 let seed=337+stage;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 // Microstructure maps: tangent-space normal + physical surface roughness.
 function surface(kind){
  if(textureCache[kind])return textureCache[kind];
  const N=128,h=new Float32Array(N*N),normal=new Uint8Array(N*N*4),rough=new Uint8Array(N*N*4);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const weave=kind==='cloth'?(Math.sin(x*Math.PI/2)+Math.cos(y*Math.PI/2))*.15:kind==='wood'?Math.sin(x*.4+Math.sin(y*.07))*0.3:Math.sin(x*.17+Math.cos(y*.21))*.14;
   h[y*N+x]=weave+(random()-.5)*.22;
  }
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const i=y*N+x,j=i*4,dx=(h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N])*1.7,dy=(h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x])*1.7;
   const v=new T.Vector3(-dx,-dy,1).normalize();normal.set([(v.x*.5+.5)*255,(v.y*.5+.5)*255,(v.z*.5+.5)*255,255],j);
   const r=Math.max(40,Math.min(255,(kind==='metal'?.5:kind==='cloth'?.9:.78)*255+h[i]*70));rough.set([r,r,r,255],j);
  }
  const n=new T.DataTexture(normal,N,N),r=new T.DataTexture(rough,N,N);
  for(const tex of [n,r]){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.repeat.set(2,2);tex.needsUpdate=true;}
  return textureCache[kind]={normal:n,rough:r};
 }
 // A real HDR radiance map (float linear values above 1), filtered for roughness by PMREM.
 const W=128,H=64,sky=new Float32Array(W*H*4),night=stage===4;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4,u=x/W,v=y/H,up=Math.max(0,1-v*2),disk=Math.exp(-((u-.64)**2+(v-.25)**2)/.0009)*(night?2:14);
  sky.set([.12+up*.45+disk,.15+up*.65+disk*.84,.15+up*.85+disk*.6,1],i);if(night){sky[i]*=.3;sky[i+1]*=.4;sky[i+2]*=.65;}
 }
 const hdr=new T.DataTexture(sky,W,H,T.RGBAFormat,T.FloatType);hdr.mapping=T.EquirectangularReflectionMapping;hdr.needsUpdate=true;
 const pmrem=new T.PMREMGenerator(renderer),environment=pmrem.fromEquirectangular(hdr);scene.environment=environment.texture;hdr.dispose();pmrem.dispose();stats.hdr=true;
 // Static contact AO bake from solid blockers. It is an approximation, not screen-space GTAO.
 const ac=document.createElement('canvas');ac.width=ac.height=512;const ag=ac.getContext('2d');ag.fillStyle='#fff';ag.fillRect(0,0,512,512);
 const uv=(x,z)=>[(x+40)/80*512,(z+45)/80*512];
 for(const c of colliders){if(c.off)continue;const x=c.r!==undefined?c.x:(c.minx+c.maxx)/2,z=c.r!==undefined?c.z:(c.minz+c.maxz)/2;const [px,py]=uv(x,z);
  const radius=(c.r||Math.min(2.2,Math.max(c.maxx-c.minx,c.maxz-c.minz)*.25))+1.1,rr=radius*6.4;
  const gr=ag.createRadialGradient(px,py,0,px,py,rr);gr.addColorStop(0,'rgba(0,0,0,.36)');gr.addColorStop(.5,'rgba(0,0,0,.18)');gr.addColorStop(1,'rgba(0,0,0,0)');ag.fillStyle=gr;ag.fillRect(px-rr,py-rr,rr*2,rr*2);
 }
 const ao=new T.CanvasTexture(ac);ao.flipY=false;ao.colorSpace=T.NoColorSpace;
 function kindOf(m){const name=(m.name||'').toLowerCase();if(/skin|eye/.test(name))return 'skin';if(/metal/.test(name))return 'metal';if(/robe|belt|hair/.test(name))return 'cloth';if(/wood|boot/.test(name))return 'wood';
  const c=m.color||new T.Color(),h={};c.getHSL(h);return h.h>.045&&h.h<.13&&h.s>.3?'wood':h.h>.16&&h.h<.45?'cloth':'stone';}
 function enhance(material){
  if(!material||material.isSpriteMaterial||material.isShaderMaterial||material.transparent||material.isMeshBasicMaterial)return material;
  if(converted.has(material))return converted.get(material);
  const kind=kindOf(material),maps=surface(kind);let m=material;
  if(!m.isMeshStandardMaterial){m=new T.MeshStandardMaterial({color:material.color,map:material.map||null,side:material.side,emissive:material.emissive||0,emissiveIntensity:material.emissiveIntensity??1});}
  m.roughness=kind==='skin'?.6:kind==='metal'?.38:.83;m.metalness=kind==='metal'?.78:0;
  m.normalMap=maps.normal;m.normalScale=new T.Vector2(kind==='skin'?.025:.20,kind==='skin'?.025:.20);m.roughnessMap=maps.rough;m.envMapIntensity=night?.55:.65;
  const prior=material.onBeforeCompile;
  m.onBeforeCompile=shader=>{
   if(prior)prior.call(m,shader,renderer);
   shader.uniforms.realAO={value:ao};shader.uniforms.realFog={value:scene.fog?.color||new T.Color(0xc3d5d0)};
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRealWorld;').replace('#include <project_vertex>',`#include <project_vertex>
vec4 realP=vec4(transformed,1.0);
#ifdef USE_INSTANCING
realP=instanceMatrix*realP;
#endif
vRealWorld=(modelMatrix*realP).xyz;`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRealWorld;uniform sampler2D realAO;uniform vec3 realFog;').replace('#include <aomap_fragment>',`#include <aomap_fragment>
float bakedAO=texture2D(realAO,(vRealWorld.xz+vec2(40.,45.))/80.).r;
reflectedLight.indirectDiffuse*=mix(1.,bakedAO,clamp(1.-vRealWorld.y/1.8,0.,1.));`).replace('#include <fog_fragment>',`#include <fog_fragment>
float groundHaze=exp(-max(vRealWorld.y,0.)*.7)*.025;
gl_FragColor.rgb=mix(gl_FragColor.rgb,realFog,groundHaze);`);
  };
  m.customProgramCacheKey=()=>`realism-1-${kind}-${stage}-${prior?.toString()}`;m.needsUpdate=true;
  converted.set(material,m);allMaterials.add(m);stats.pbr++;stats.normalMaps++;stats.roughnessMaps++;stats.aoReceivers++;return m;
 }
 function refineObject(obj){obj.traverse(o=>{if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(enhance):enhance(o.material);}});}
 refineObject(scene);
 if(bellObject)bellObject.traverse(o=>{if(o.isMesh&&o.geometry?.type==='CylinderGeometry'&&o.material?.isMeshStandardMaterial&&o.material.color.g>o.material.color.r*1.1){o.material.metalness=.78;o.material.roughness=.38;o.material.normalMap=surface('metal').normal;o.material.roughnessMap=surface('metal').rough;}});

 // Terrain receivers for foot IK: only low walkable surfaces, never roofs or foliage.
 const receivers=[];scene.updateMatrixWorld(true);
 scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!o.material?.transparent){const b=new T.Box3().setFromObject(o);if(b.max.y<.65&&b.max.y>=-.2&&b.max.x-b.min.x>.2)receivers.push(o);}});
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),temp=new T.Vector3(),target=new T.Vector3();
 function groundHeight(x,z){ray.set(temp.set(x,1,z),down);const hits=ray.intersectObjects(receivers,false);return hits.length?Math.max(-.1,Math.min(.5,hits[0].point.y)):0;}
 // Thin animated height layers add depth to the distant haze, without hiding puzzle signs.
 const mistCanvas=document.createElement('canvas');mistCanvas.width=mistCanvas.height=64;const mg=mistCanvas.getContext('2d'),gradient=mg.createRadialGradient(32,32,3,32,32,32);gradient.addColorStop(0,'rgba(255,255,255,.7)');gradient.addColorStop(1,'rgba(255,255,255,0)');mg.fillStyle=gradient;mg.fillRect(0,0,64,64);
 const mistMap=new T.CanvasTexture(mistCanvas),mist=[];
 for(let i=0;i<12;i++){const sp=new T.Sprite(new T.SpriteMaterial({map:mistMap,color:scene.fog?.color||0xd7e6e3,transparent:true,opacity:stage===2?.15:.09,depthWrite:false}));const x=(i%2?1:-1)*(21+random()*6),z=-35+random()*60,y=stage===5?-3:1+random()*3;sp.position.set(x,y,z);sp.scale.set(12,4,1);scene.add(sp);mist.push({sp,x,y,z,phase:i});}
 let audioSystem=null,lastShadow=0,ended=false;
 function audioInit(){const a=getAudio();if(!a?.ctx||!a.master||audioSystem)return;
  T.AudioContext.setContext(a.ctx);const listener=new T.AudioListener();listener.gain.disconnect();listener.gain.connect(a.master);scene.add(listener);
  const c=a.ctx,verb=c.createConvolver(),wet=c.createGain(),impulse=c.createBuffer(2,c.sampleRate*2.8,c.sampleRate);wet.gain.value=.24;verb.connect(wet);wet.connect(a.master);
  for(let ch=0;ch<2;ch++){const d=impulse.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(random()*2-1)*Math.exp(-i/c.sampleRate*2.6);}
  verb.buffer=impulse;
  function makeSound(buffer,volume){const s=new T.PositionalAudio(listener);s.setBuffer(buffer);s.setRefDistance(8);s.setRolloffFactor(.6);s.setDistanceModel('inverse');s.setVolume(volume);s.gain.connect(verb);scene.add(s);stats.spatialSounds++;return s;}
  const stepBuffer=c.createBuffer(1,c.sampleRate*.15,c.sampleRate),sd=stepBuffer.getChannelData(0);for(let i=0;i<sd.length;i++){const t=i/c.sampleRate;sd[i]=((random()*2-1)*.55+Math.sin(t*520)*.45)*Math.exp(-t*34)*.55;}
  const bellBuffer=c.createBuffer(1,c.sampleRate*5,c.sampleRate),bd=bellBuffer.getChannelData(0);for(let i=0;i<bd.length;i++){const t=i/c.sampleRate;bd[i]=[196,392.5,523,784,1175].reduce((sum,f,k)=>sum+Math.sin(t*f*Math.PI*2)*Math.exp(-t*(.65+k*.32))*.25/(k+1),0);}
  audioSystem={listener,verb,wet,steps:[makeSound(stepBuffer,.32),makeSound(stepBuffer,.32)],bell:makeSound(bellBuffer,.7),stepIndex:0};
 }
 function ringBell(){audioInit();if(!audioSystem)return;const a=getAudio();if(a.muted)return;const s=audioSystem.bell;if(s.isPlaying)s.stop();if(bellObject)bellObject.getWorldPosition(s.position);else s.position.copy(actors.master.g.position);s.position.y+=2.5;s.play();stats.bellPlays++;}
 function updateActor(ch,dt,t,moving){
  const r=ch.realActor;if(!r)return;
  if(r.kind==='brute'&&stage===5&&state().ending){ch.g.position.lerp(new T.Vector3(3.1,0,-24.5),1-Math.exp(-dt*5));ch.g.rotation.y=Math.PI;}if(!r.refined){refineObject(r.model);r.refined=true;stats.rigged++;stats.ikChains+=r.iks.length;}
  const distance=Math.hypot(ch.g.position.x-r.last.x,ch.g.position.z-r.last.z);r.travel+=distance;r.last.copy(ch.g.position);
  const mode=r.kind==='brute'&&state().ending?'PushBell':moving?'Walk':'Idle';
  if(mode!==r.mode){r.clips[r.mode]?.fadeOut(.16);r.clips[mode]?.reset().fadeIn(.16).play();r.mode=mode;}
  r.mixer.update(dt);r.model.updateMatrixWorld(true);
  const scale=r.kind==='disciple'?.78:r.kind==='brute'?1.28:1;
  for(const side of ['L','R']){
   const foot=r.bones.find(b=>b.name===side+'Foot'),footTarget=r.bones.find(b=>b.name===side+'FootTarget');
   if(foot&&footTarget){foot.getWorldPosition(target);const lift=moving?Math.max(0,Math.sin(t*9+(side==='L'?0:Math.PI)))*.09:0;target.y=groundHeight(target.x,target.z)+.14*scale+lift;footTarget.position.copy(footTarget.parent.worldToLocal(target.clone()));}
   const hand=r.bones.find(b=>b.name===side+'HandTarget');if(hand&&mode==='PushBell'&&striker){striker.updateWorldMatrix(true,false);target.set(0,side==='L'?-.2:-.8,0);striker.localToWorld(target);hand.position.copy(hand.parent.worldToLocal(target.clone()));}
  }
  r.model.updateMatrixWorld(true);
  const active=r.iks.filter(ik=>r.bones[ik.target].name.includes('Foot')||mode==='PushBell');
  for(const ik of active)r.solver?.updateOne(ik);
  let error=0;for(const ik of active){const a=r.bones[ik.target].getWorldPosition(new T.Vector3()),b=r.bones[ik.effector].getWorldPosition(new T.Vector3());error=Math.max(error,a.distanceTo(b));}r.ikError=error;
  if(r.kind==='master'&&moving&&r.travel>.63&&audioSystem&&!getAudio().muted){r.travel=0;const snd=audioSystem.steps[audioSystem.stepIndex++%2];if(snd.isPlaying)snd.stop();snd.position.copy(ch.g.position);snd.position.y=.1;snd.play();stats.footsteps++;}
 }
 function tick(dt,t,moving,discipleMoving){
  stats.frames++;audioInit();updateActor(actors.master,dt,t,moving);updateActor(actors.deshi,dt,t,discipleMoving);
  if(actors.brute)updateActor(actors.brute,dt,t,!!actors.brute.target||stage===5&&state().gateOpen&&!state().ending);
  if(actors.merchant)updateActor(actors.merchant,dt,t,false);
  if(audioSystem){audioSystem.listener.position.copy(actors.master.g.position);audioSystem.listener.position.y+=1.5;audioSystem.listener.quaternion.copy(camera.quaternion);}
  if(t-lastShadow>.3){lastShadow=t;const p=actors.master.g.position;sun.position.set(p.x+lightOffset.x,lightOffset.y,p.z+lightOffset.z);sunTarget.position.set(p.x,0,p.z);sunTarget.updateMatrixWorld();}
  for(const m of mist){m.sp.position.x=m.x+Math.sin(t*.07+m.phase)*2;m.sp.position.y=m.y+Math.sin(t*.13+m.phase)*.3;}
  if(state().ending&&!ended){ended=true;if(stage===5&&actors.brute)actors.brute.g.rotation.y=Math.PI;}
 }
 const summary={stats,groundHeight,refineObject,tick,ringBell,environment,ao,actors};return summary;
}
