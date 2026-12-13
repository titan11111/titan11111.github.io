"""Start → real puzzle interactions → diary in each of Lv.1–4; Lv.5 has its own test.
Only position is set via #debug. Inventory, answers, flags and ending are never set.
"""
import asyncio,functools,http.server,json,os,threading
from pathlib import Path
from playwright.async_api import async_playwright
HERE=Path(__file__).resolve().parent;ROOT=HERE.parent.parent
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
async def main():
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=ROOT));threading.Thread(target=server.serve_forever,daemon=True).start()
 reports=[]
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  context=await browser.new_context(viewport={'width':900,'height':700})
  for stage,file in [(3,'lv3.html'),(1,'index.html'),(4,'lv4.html'),(2,'lv2.html')]:
   page=await context.new_page();errors=[];shader=[]
   page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:shader.append(m.text) if m.type=='error' else None)
   await page.goto(f'http://127.0.0.1:{server.server_port}/337-miteore-nazo3d/{file}#debug',wait_until='networkidle')
   await page.wait_for_function('__d.master.realActor && __d.deshi.realActor')
   await page.locator('#startBtn').click();await page.wait_for_timeout(450)
   async def drain():
    for _ in range(40):
     if not await page.evaluate('__d.dlgOpen'):return
     if await page.locator('#choices button').count():return
     await page.keyboard.press('Space')
    raise AssertionError('Dialogue stuck')
   async def at(x,z):
    frame=await page.evaluate('__d.realism.stats.frames')
    await page.evaluate('([x,z])=>{__d.pPos.set(x,0,z);__d.dPos.set(x+1,0,z);}',[x,z])
    await page.wait_for_function('(f)=>__d.realism.stats.frames>f',arg=frame)
   async def interact(name,contains=False):
    items=await page.evaluate('__d.interactables().map(i=>({name:i.name,x:i.p.x,z:i.p.z,r:i.r}))')
    item=next(i for i in items if (name in i['name'] if contains else i['name']==name))
    # Look for a nearby point whose actual nearest interaction is the requested object.
    for dx,dz in [(0,1),(0,-1),(1,0),(-1,0),(0,0)]:
     await at(item['x']+dx*min(.9,item['r']*.5),item['z']+dz*min(.9,item['r']*.5))
     n=await page.evaluate('__d.findNearest()?.name')
     if n==item['name']:break
    assert n==item['name'],(name,n)
    print('ACT',name,await page.evaluate('({p:__d.pPos.toArray(),nearest:__d.findNearest()?.name,dlg:__d.dlgOpen})'),flush=True)
    await page.keyboard.press('Space');await page.wait_for_timeout(220);await drain()
    print('AFTER',name,await page.evaluate('({yo:__d.S.yo,dlg:__d.dlgOpen})'),flush=True)
   async def choose(text):
    for _ in range(3):
     if await page.locator('#choices button').count():break
     await page.keyboard.press('Space')
    await page.locator('#choices button').filter(has_text=text).click();await page.wait_for_timeout(140);await drain()
   async def wait_dialog(ms):await page.wait_for_timeout(ms);await drain()
   await drain()
   if stage==1:
    await interact('試練の小鐘');await interact('石碑')
    for name in ['龍','鳥','虎','亀']:await interact(name,True)
    await wait_dialog(850);assert await page.evaluate('__d.S.lanternDone');await interact('陽の勾玉')
    await interact('剛腕')
    answers=['フライパン','お風呂','水','未来','ザル','石けん']
    for _ in range(3):
     options=await page.locator('#choices button').all_text_contents();answer=next(a for a in answers if a in options);await choose(answer)
    assert await page.evaluate('__d.S.bruteDone')
    for i in range(3):
     pos=await page.evaluate('(i)=>({x:__d.mirrors[i].g.position.x,z:__d.mirrors[i].g.position.z})',i);await at(pos['x'],pos['z']+1);await page.keyboard.press('Space');await page.wait_for_timeout(220);await drain()
    await wait_dialog(700);assert await page.evaluate('__d.S.mirrorDone');await interact('月の祭壇');await interact('試練の小鐘');await wait_dialog(2900)
   elif stage==2:
    await interact('立て札');await interact('音の石');await wait_dialog(3700)
    for note in ['ド','ミ','ソ','ラ','ソ']:
     pos=await page.evaluate('(n)=>{let k=__d.narikos.find(k=>k.n===n);return{x:k.pos.x,z:k.pos.z}}',note);await at(pos['x'],pos['z']+.25);await page.keyboard.press('Space')
    await wait_dialog(1200);assert await page.evaluate('__d.S.windDone');await interact('風の札')
    for j,i in enumerate([1,0,0,1,2,2]):await at(11.1+i*1.9,-7.2-j*1.9)
    await at(14.9,-18.5);await page.wait_for_function('__d.S.crossed');await interact('狐');await interact('狐の札')
    await at(-3.6,-11.6);await page.keyboard.press('Space');await page.wait_for_timeout(220);await drain()
    for i in [2,0,3,1,4]:
     pos=await page.evaluate('(i)=>({x:__d.wallBamboo[i].pos.x,z:__d.wallBamboo[i].pos.z})',i);await at(pos['x'],pos['z']+.3);await page.keyboard.press('Space')
    await wait_dialog(1000);assert await page.evaluate('__d.S.wallDone');await interact('竹林の祠');await wait_dialog(2500)
   elif stage==3:
    await interact('立て札');await interact('桶')
    for text in ['五升桶に汲む','五升→三升に移す','三升桶を空ける','五升→三升に移す','五升桶に汲む','五升→三升に移す','五升桶を升へ注ぐ']:await choose(text)
    await wait_dialog(1000);assert await page.evaluate('__d.S.millDone')
    # Wait for each genuine landing opportunity; do not change the enemy's phase.
    for part in ['氵','竜']:
     for _ in range(60):
      k=await page.evaluate('(p)=>{const k=__d.kyonshis.find(k=>k.part===p);return{x:k.pos.x,z:k.pos.z,air:k.air,caught:k.caught}}',part)
      if k['caught']:break
      await at(k['x']+.8,k['z']);await page.keyboard.press('Space');await page.wait_for_timeout(220);await drain();await page.wait_for_timeout(100)
     assert await page.evaluate('(p)=>__d.kyonshis.find(k=>k.part===p).caught',part)
    await interact('札合わせの台');await choose('「氵」');await choose('「竜」');await wait_dialog(3600)
   else:
    await interact('立て札')
    for oni in ['赤鬼','青鬼','黄鬼']:await interact(oni)
    await interact('狸の親分');await choose('黄鬼');await interact('品物')
    for i,count in enumerate([4,3,1,0,2]):
     for _ in range(count):
      pos=await page.evaluate('(i)=>({x:__d.paperLanterns[i].pos.x,z:__d.paperLanterns[i].pos.z})',i);await at(pos['x'],pos['z']+.1);await page.keyboard.press('Space')
    await wait_dialog(900);assert await page.evaluate('__d.S.ougiDone');await interact('品物')
    await interact('一つ目小僧');await choose('275文');await interact('品物');await interact('百鬼の門');await wait_dialog(2500)
   for _ in range(8):
    await drain()
    if await page.locator('#diary').is_visible():break
    await page.wait_for_timeout(700)
   assert await page.locator('#diary').is_visible(),(stage,await page.evaluate('JSON.stringify(__d.S)'))
   cleared=await page.evaluate('GameProgress.read()');assert stage in cleared
   assert await page.evaluate('GameProgress.canPlay(5)')==(len(reports)==3)
   stats=await page.evaluate('JSON.parse(JSON.stringify(__d.realism.stats))');assert stats['hdr'] and stats['pbr']>0 and stats['rigged']>=2 and stats['ikChains']>=8
   assert not errors,errors;assert not shader,shader
   await page.screenshot(path=str(HERE/f'realism-lv{stage}-ending.png'))
   reports.append({'stage':stage,'result':'PASS','diary':await page.locator('#diaryPage h3').inner_text(),'realism':stats,'page_errors':errors,'shader_errors':shader})
   print(json.dumps(reports[-1],ensure_ascii=False),flush=True);await page.close()
  page=await context.new_page();await page.goto(f'http://127.0.0.1:{server.server_port}/337-miteore-nazo3d/lv5.html',wait_until='domcontentloaded');await page.wait_for_function('window.GameProgress?.canPlay(5)');assert await page.locator('#startBtn').is_enabled();await page.close()
  await browser.close()
 server.shutdown();(HERE/'journey-results.json').write_text(json.dumps({'result':'PASS','stages':reports,'spatial_setup':'debug position only; answers/inventory/ending not forced','order':[3,1,4,2],'unlock_after_four':True,'physical_iPhone':'NOT_TESTED'},ensure_ascii=False,indent=2))
if __name__=='__main__':asyncio.run(main())
