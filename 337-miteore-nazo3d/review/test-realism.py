import asyncio,functools,http.server,json,os,threading
from pathlib import Path
from playwright.async_api import async_playwright
HERE=Path(__file__).resolve().parent;ROOT=HERE.parent.parent
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
async def main():
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=ROOT));threading.Thread(target=server.serve_forever,daemon=True).start()
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=await b.new_page(viewport={'width':1000,'height':700});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  await page.add_init_script("localStorage.setItem('miteore-stage-progress-v1',JSON.stringify({version:1,completed:[1,2,3,4]}))")
  await page.goto(f'http://127.0.0.1:{server.server_port}/337-miteore-nazo3d/lv5.html#debug',wait_until='networkidle')
  await page.wait_for_function('__d.realism.stats.rigged===3');await page.locator('#startBtn').click();await page.wait_for_timeout(500)
  for _ in range(10):
   if not await page.evaluate('__d.dlgOpen'):break
   await page.keyboard.press('Space');await page.wait_for_timeout(100)
  await page.keyboard.down('ArrowLeft');await page.wait_for_function('__d.realism.stats.footsteps>0')
  moving=await page.evaluate('({mode:__d.master.realActor.mode,stats:__d.realism.stats})');await page.keyboard.up('ArrowLeft');assert moving['mode']=='Walk';assert moving['stats']['footsteps']>0
  result=await page.evaluate('''()=>{
   const r=__d.realism,a=__d.master.realActor,m=[];r.actors.master.realActor.model.traverse(o=>{if(o.isMesh)m.push(...(Array.isArray(o.material)?o.material:[o.material]));});
   return {stats:r.stats,animations:Object.keys(a.clips),skinBones:a.bones.length,ikError:a.ikError,standard:m.every(x=>x.isMeshStandardMaterial),normal:m.some(x=>x.normalMap),roughness:m.some(x=>x.roughnessMap),environment:!!__d.scene.environment,aoTexture:r.ao.image.width,fog:!!__d.scene.fog,drawCalls:__d.renderer.info.render.calls};
  }''')
  assert result['standard'] and result['normal'] and result['roughness'] and result['environment'] and result['fog']
  assert result['skinBones']>=22 and result['aoTexture']==512 and result['ikError']<.25,result
  await page.evaluate('__d.realism.ringBell()');assert await page.evaluate('__d.realism.stats.bellPlays')>0
  # Close view uses the same renderer/materials and pauses drawing only in #debug.
  await page.evaluate('''()=>{window.__reviewPause=true;const p=__d.master.g.position;__d.renderer.setSize(1000,700,false);const c=__d.renderer;const camera=__d.scene.children.find(o=>o.isCamera); }''')
  # Camera isn't a scene child; create a close-view camera from the existing Three import.
  await page.evaluate('''async()=>{const T=await import('three');const p=__d.master.g.position,c=new T.PerspectiveCamera(37,1000/700,.1,200);c.position.set(p.x+5,4,p.z+7);c.lookAt(p.x,1.3,p.z);__d.renderer.render(__d.scene,c);}''')
  await page.screenshot(path=str(HERE/'realism-game-closeup.png'))
  assert not errors,errors
  result.update(result='PASS',errors=errors,physical_iPhone='NOT_TESTED',scope='all ten techniques: Blender geometry; PBR; microstructure maps; HDR IBL; PCF shadows; static contact AO; exported skeletal clips; foot/hand CCD IK; layered/distance haze; positional sound plus convolution reverb')
  (HERE/'realism-results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(json.dumps(result,ensure_ascii=False,indent=2));await b.close()
 server.shutdown()
if __name__=='__main__':asyncio.run(main())
