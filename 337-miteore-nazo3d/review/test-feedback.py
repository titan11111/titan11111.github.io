"""Actual-page regression for speaker clipping, disciple label and NPC rendering."""
import asyncio,functools,http.server,json,os,threading
from pathlib import Path
from playwright.async_api import async_playwright
HERE=Path(__file__).resolve().parent;ROOT=HERE.parent
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
async def main():
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=ROOT));threading.Thread(target=server.serve_forever,daemon=True).start();report=[]
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for stage,name in enumerate(['index.html','lv2.html','lv3.html','lv4.html','lv5.html'],1):
   page=await browser.new_page(viewport={'width':844,'height':390},has_touch=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   if stage==5:await page.add_init_script("localStorage.setItem('miteore-stage-progress-v1',JSON.stringify({version:1,completed:[1,2,3,4]}))")
   await page.goto(f'http://127.0.0.1:{server.server_port}/{name}#debug',wait_until='domcontentloaded');await page.wait_for_function('window.__d?.master.realActor && __d.deshi.realActor',timeout=90000)
   assert await page.locator('[data-titan-action="hint"]').text_content()=='弟子'
   if stage==1:await page.wait_for_function('__d.realism.actors.merchant.realActor && __d.realism.stats.rigged===4',timeout=60000)
   await page.locator('#startBtn').click();await page.wait_for_function("getComputedStyle(document.querySelector('#dlg')).display!=='none'")
   for width,height in [(844,390),(390,844),(1366,768)]:
    await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(100)
    metrics=await page.evaluate('''()=>{const d=document.querySelector('#dlg'),s=d.querySelector('.who'),t=document.querySelector('#dtxt'),a=d.getBoundingClientRect(),b=s.getBoundingClientRect(),c=t.getBoundingClientRect();return {inside:b.top>=a.top && b.bottom<=a.bottom && b.left>=a.left && b.right<=a.right,textBelow:c.top>=b.bottom,viewport:a.top>=0&&a.bottom<=innerHeight,speaker:s.textContent}}''')
    assert all(metrics[k] for k in ['inside','textBelow','viewport']),(name,width,height,metrics)
    report.append(dict(stage=stage,size=[width,height],**metrics))
   async def drain():
    for _ in range(20):
     if not await page.evaluate('__d.dlgOpen'):return
     await page.keyboard.press('Space');await page.wait_for_timeout(50)
    raise AssertionError('Dialogue did not close')
   await drain();hints=[]
   for _ in range(3):
    await page.keyboard.press('h');await page.wait_for_function('__d.dlgOpen')
    hints.append(await page.locator('#dtxt').get_attribute('data-full'));await drain()
   assert len(set(hints))==3,(name,hints)
   report.append({'stage':stage,'three_entry_hints':hints})
   if stage==1:
    await page.set_viewport_size({'width':844,'height':390});await page.screenshot(path=str(HERE/'dialogue-fixed-mobile.png'))
    for _ in range(8):
     if not await page.evaluate('__d.dlgOpen'):break
     await page.keyboard.press('Space');await page.wait_for_timeout(100)
    await page.evaluate('__d.pPos.set(13,0,7.8); __d.dPos.set(12,0,8.6);__d.master.g.position.copy(__d.pPos);__d.deshi.g.position.copy(__d.dPos)');await page.wait_for_timeout(700)
    await page.keyboard.press('Space');await page.wait_for_function("document.querySelector('#dwho').textContent==='商人'")
    assert await page.locator('#dtxt').get_attribute('data-full')=='おや仙人さま！\n東の空から龍が昇り、夜は亀が眠る…\nこの村の言い伝えでございますよ。'
    await page.screenshot(path=str(HERE/'merchant-fixed-mobile.png'))
   assert not errors,errors
   await page.close();print(name,'PASS',flush=True)
  await browser.close()
 server.shutdown();(HERE/'feedback-results.json').write_text(json.dumps({'result':'PASS','layout':report,'merchant':'visible rig and unchanged hint interaction','physical_iPhone':'NOT_TESTED'},ensure_ascii=False,indent=2))
asyncio.run(main())
