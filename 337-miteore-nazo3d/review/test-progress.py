"""Fast UI/storage/lock regression, with puzzle scripts excluded deliberately.
The separate journey test earns real clears through puzzle interactions.
"""
import asyncio,functools,http.server,json,re,threading
from pathlib import Path
from playwright.async_api import async_playwright
HERE=Path(__file__).resolve().parent;ROOT=HERE.parent
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path.split('?')[0].endswith('.html'):
   p=ROOT/self.path.split('?')[0].lstrip('/');s=p.read_text();s=re.sub(r'<script\b[^>]*>[\s\S]*?</script>',lambda m:m.group() if 'shared/stage-progress.js' in m.group() else '',s);b=s.encode();self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.end_headers();self.wfile.write(b)
  else:super().do_GET()
async def main():
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=ROOT));threading.Thread(target=server.serve_forever,daemon=True).start()
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox']);page=await b.new_page(viewport={'width':844,'height':390});base=f'http://127.0.0.1:{server.server_port}/'
  await page.goto(base+'lv5.html');assert await page.locator('#startBtn').is_disabled();assert not await page.evaluate('GameProgress.canPlay(5)')
  await page.evaluate("window.starts=0;document.querySelector('#startBtn').addEventListener('click',()=>starts++);document.querySelector('#startBtn').dispatchEvent(new MouseEvent('click',{bubbles:true}))");assert await page.evaluate('starts')==0
  await page.goto(base+'index.html');assert await page.locator('#startBtn').is_enabled();assert await page.locator('.progress-levels a:not([aria-disabled])').count()==4
  for n in [3,1,4]:
   assert await page.evaluate('(n)=>GameProgress.complete(n)',n);assert not await page.evaluate('GameProgress.canPlay(5)')
  await page.reload();assert await page.evaluate('GameProgress.read()')==[1,3,4]
  await page.evaluate('GameProgress.complete(2)');assert await page.evaluate('GameProgress.canPlay(5)')
  await page.goto(base+'lv5.html');assert await page.locator('#startBtn').is_enabled();await page.evaluate('GameProgress.complete(5)');await page.reload();assert await page.evaluate('GameProgress.read()')==[1,2,3,4,5]
  await page.screenshot(path=str(HERE/'stage-select-mobile.png'));await b.close()
 server.shutdown();(HERE/'progress-results.json').write_text(json.dumps({'result':'PASS','scope':'progress API, stage selection, direct URL lock, synthetic click lock, reload persistence; puzzle earning tested separately','clear_order':[3,1,4,2,5],'physical_iPhone':'NOT_TESTED'},indent=2))
asyncio.run(main())
