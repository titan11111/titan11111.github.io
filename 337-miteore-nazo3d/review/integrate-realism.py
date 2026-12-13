from pathlib import Path
import re
ROOT=Path(__file__).resolve().parent.parent
for stage,file in enumerate(['index.html','lv2.html','lv3.html','lv4.html','lv5.html'],1):
 p=ROOT/file;s=p.read_text()
 if "import {createRealism,installCharacter}" in s:
  print(file,"already integrated; use version control to restore a baseline before rebuilding")
  continue
 s=s.replace('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js','./vendor/three-r160/three.module.min.js').replace('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/','./vendor/three-r160/')
 s=s.replace("import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';","import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';\nimport {createRealism,installCharacter} from './shared/realism.js';")
 for old,new in [('SHISHO','master'),('DESHI','disciple')]:s=re.sub("const GLB_"+old+"='[^']+';","const GLB_"+old+"='models/realism/"+new+".glb';",s)
 a=s.index('function swapModel(');b=s.index('swapModel(master,',a)
 s=s[:a]+'''function swapModel(ch,url,map){
 new GLTFLoader().load(url,gl=>{installCharacter(ch,gl,ch===master?'master':'disciple');},undefined,e=>console.error('Character GLB failed',url,e));
}
'''+s[b:]
 a=s.index('// ================= メインループ')
 brute='brute' if stage in [1,5] else 'null';bell='bell.g' if stage==1 else 'bell' if stage==5 else 'null';striker='striker' if stage==5 else 'null'
 code=f'''const realism=createRealism({{scene,camera,renderer,sun,colliders,stage:{stage},actors:{{master,deshi,brute:{brute}}},state:()=>S,getAudio:()=>audio,bellObject:{bell},striker:{striker}}});
sfx.bell=()=>realism.ringBell();
'''
 if stage in [1,5]:code+="new GLTFLoader().load('models/realism/brute.glb',gl=>installCharacter(brute,gl,'brute'),undefined,e=>console.error('Brute GLB failed',e));\n"
 s=s[:a]+code+'\n'+s[a:]
 s=s.replace('  renderer.render(scene,camera);','  realism.tick(dt,t,moving,dm);\n  renderer.render(scene,camera);')
 s=s.replace('antialias:false','antialias:true').replace('h*Math.min(devicePixelRatio,2)','h*Math.min(devicePixelRatio,1.5)')
 s=s.replace('function pressA(){ if(!S.started||S.ending)return; initAudio(); if(dlgOpen){ if(!dch.children.length) nextLine(); return; } if(nearest)', 'function pressA(){ if(!S.started)return; initAudio(); if(dlgOpen){ if(!dch.children.length) nextLine(); return; } if(S.ending)return; nearest=findNearest(); if(nearest)')
 # A single test interface exposes spatial setup and observations, never a solve shortcut.
 debug={1:'lanterns,yoGem,inGem,brute,mirrors,bell,stele',2:'narikos,soundStone,windFuda,foxFuda,wallBamboo,shrine,fox,entSign',3:'kyonshis,entSign,altar',4:'onis,paperLanterns,tanuki,entSign,cheat,omenSign,gate,itemSuzu,itemOugi,itemMen',5:'altars,bell,striker'}[stage]
 s=re.sub(r"if\(location.hash==='#debug'\)window.__d=.*?;\n</script>",f"if(location.hash==='#debug')window.__d={{S,pPos,dPos,pressA,pressHint,nextLine,findNearest,interactables,master,deshi,{debug},get dlgOpen(){{return dlgOpen}},renderer,scene,realism,audio,get voiceStats(){{return audio.dialogue?.stats}}}};\n</script>",s)
 p.write_text(s)
 print(file,len(s.encode()))
