"""Gameplay regression: real UI choices; debug hook only positions the player.

Run with Playwright installed and CHROMIUM_PATH pointing at a Chromium binary.
No puzzle state is set by the test: all seals are earned through interactions.
"""
import asyncio
import functools
import http.server
import json
import os
from pathlib import Path
import threading
from playwright.async_api import async_playwright

HERE=Path(__file__).resolve().parent
ROOT=HERE.parent.parent

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

async def main():
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=ROOT))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page=await browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,ignore_https_errors=False)
        errors=[];missing=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:missing.append(r.url) if r.status>=400 else None)
        await page.add_init_script("localStorage.setItem('miteore-stage-progress-v1',JSON.stringify({version:1,completed:[1,2,3,4]}))")
        await page.goto(f'http://127.0.0.1:{server.server_port}/337-miteore-nazo3d/lv5.html#debug',wait_until='networkidle')
        await page.wait_for_function('window.__d && __d.master.glb && __d.deshi.glb',timeout=45000)
        await page.screenshot(path=str(HERE/'lv5-title-mobile.png'))
        assert await page.locator('a[aria-current="page"]').inner_text()=='Lv.5'
        await page.locator('#startBtn').tap()
        await page.wait_for_timeout(350)
        await page.wait_for_function('__d.voiceStats && __d.voiceStats.played>0')

        async def drain():
            for _ in range(30):
                if not await page.evaluate('__d.dlgOpen'):return
                if await page.locator('#choices button').count():return
                await page.locator('#dtxt').tap()
            raise AssertionError('Dialogue did not close')

        async def approach(x,z):
            # Spatial setup only; puzzle logic and inventory are untouched.
            await page.evaluate('([x,z])=>{__d.pPos.set(x,0,z);__d.dPos.set(x+1,0,z);}',[x,z])
            await page.wait_for_timeout(140)

        async def act(x,z,name):
            await approach(x,z)
            found=await page.evaluate('__d.findNearest()?.name')
            assert name in str(found),(name,found,x,z)
            await page.locator('[data-titan-action="act"]').tap()
            await page.wait_for_timeout(220)

        async def choice(prefix):
            for _ in range(3):
                if await page.locator('#choices button').count():break
                await page.locator('#dtxt').tap()
            await page.locator('#choices button').filter(has_text=prefix).tap()
            await page.wait_for_timeout(100)
            if prefix in ['外輪','中輪','内輪']:print(prefix,await page.evaluate('__d.S.stars'),flush=True)

        await drain()
        # Gate blocks traversal before the three seals have been earned.
        await act(0,-18,'門');await drain()
        assert not await page.evaluate('__d.S.gateOpen')
        collision=await page.evaluate('()=>{const p={x:0,z:-19.8};__d.collide(p,.5);return p.z;}')
        assert collision>-19.7
        await approach(0,17)
        await page.screenshot(path=str(HERE/'lv5-entry-mobile.png'))
        # Movement and focus loss, through the actual common controller wiring.
        before=await page.evaluate('__d.pPos.x')
        await page.keyboard.down('ArrowRight');await page.wait_for_function('(x)=>__d.pPos.x>x+.1',arg=before);await page.keyboard.up('ArrowRight')
        assert await page.evaluate('__d.pPos.x')>before+.1
        await page.keyboard.down('ArrowRight');await page.evaluate("window.dispatchEvent(new Event('blur'))")
        assert await page.evaluate('__d.input.read().x')==0
        await page.keyboard.up('ArrowRight')
        # Two independent touches: releasing action must leave the movement finger active.
        cdp=await page.context.new_cdp_session(page)
        pad=await page.locator('[data-titan-pad]').bounding_box();action=await page.locator('[data-titan-action="act"]').bounding_box()
        t1={'x':pad['x']+pad['width']*.85,'y':pad['y']+pad['height']*.5,'id':1}
        t2={'x':action['x']+action['width']*.5,'y':action['y']+action['height']*.5,'id':2}
        await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[t1]})
        await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[t1,t2]})
        assert await page.evaluate('__d.input.read().x')>0
        await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[t2]})
        assert await page.evaluate('__d.input.read().x')>0
        assert not await page.evaluate('!!__d.input.read().actions.act')
        await cdp.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
        assert await page.evaluate('__d.input.read().x')==0
        await drain()
        await act(2.8,17.2,'道しるべ');await drain()
        assert await page.evaluate('__d.S.readSign')
        # Deliberately wrong element: restart must work without consuming a key.
        await act(-10,2.1,'火');await drain()
        assert await page.evaluate('__d.S.elements')==0
        for x,z,n in [(-13,5.2,'木'),(-10,2.1,'火'),(-6.5,4.2,'土'),(-7,8.2,'金'),(-11.5,9.7,'水')]:
            await act(x,z,n);await drain()
        assert await page.evaluate('__d.S.seals.wood')
        await act(12.5,8.3,'剛腕');await drain()
        assert await page.evaluate('__d.S.bruteMet')
        # Wrong submission retains weights and opens the same usable panel again.
        await choice('この配置で確かめる');await drain()
        assert not await page.evaluate('__d.S.seals.balance')
        await choice('1のおもり');await choice('3のおもり');await choice('3のおもり');await choice('9のおもり')
        await page.screenshot(path=str(HERE/'lv5-gowan-balance-mobile.png'))
        await choice('この配置で確かめる');await drain()
        assert await page.evaluate('__d.S.seals.balance')
        await act(-9,-12,'星盤');await choice('この方角で確かめる');await drain()
        assert not await page.evaluate('__d.S.seals.stars')
        for prefix,count in [('外輪',1),('中輪',2),('内輪',3)]:
            for _ in range(count):await choice(prefix)
        await choice('この方角で確かめる');await drain()
        assert await page.evaluate('__d.S.seals.stars')
        await act(0,-18,'門');await drain()
        assert await page.evaluate('__d.S.gateOpen')
        await act(0,-23,'大鐘');await drain()
        await choice('弟子と剛腕と、一緒に鳴らす')
        await page.wait_for_timeout(2600);await drain()
        await page.wait_for_function("document.getElementById('diary').style.display==='flex'")
        assert '第一の旅・完' in await page.locator('#diaryPage').inner_text()
        await page.screenshot(path=str(HERE/'lv5-ending-mobile.png'))
        await page.wait_for_function("__d.voiceStats.lastFile && __d.voiceStats.lastFile===__d.audio.dialogue.stats.lastFile")
        manifest=await page.evaluate('__d.audio.dialogue.ready.then(m=>({count:m.entries.length,diary:m.lookup.get("弟子\\n"+m.diary).file}))')
        await page.wait_for_function('(file)=>__d.voiceStats.lastFile===file',arg=manifest['diary'])
        voiceCheck=await page.evaluate('''async()=>{
          const m=await __d.audio.dialogue.ready;let checked=0,seconds=0;
          for(const e of m.entries){const b=await __d.audio.dialogue.buffer(e.file),data=b.getChannelData(0);let energy=0;for(let i=0;i<data.length;i+=100)energy+=data[i]*data[i];if(energy<.0001)throw Error('Silent voice '+e.file);checked++;seconds+=b.duration;}
          return {checked,seconds,stats:__d.voiceStats};
        }''')
        assert voiceCheck['checked']==107
        assert not voiceCheck['stats']['missing'],voiceCheck
        assert not voiceCheck['stats']['errors'],voiceCheck
        # Title and controls remain inside a short landscape viewport.
        await page.set_viewport_size({'width':844,'height':390})
        await page.reload(wait_until='networkidle')
        await page.wait_for_function('window.__d')
        await page.screenshot(path=str(HERE/'lv5-title-landscape.png'))
        assert await page.evaluate("document.getElementById('startBtn').getBoundingClientRect().bottom<=innerHeight")
        report={'result':'PASS','mobile_viewport':'390x844','landscape_viewport':'844x390','checks':['GLB characters load','title links','closed gate collision','keyboard movement','focus-loss reset','independent two-finger input and cancellation','readable entrance sign','wrong element resets','five elements solved through interactions','Lv.1 brute dialogue and portrait','wrong balance retry','1+9-3=7 awards seal','wrong star retry','east-south-west awards seal','three seals open gate','bell choice reaches ending','all 107 dialogue buffers decode and contain audio','intro and final diary playback start','no dialogue mapping gaps in tested flow'],'voice_validation':voiceCheck,'page_errors':errors,'failed_http_responses':missing,'physical_iPhone':'NOT_TESTED','new_dialogue_voice':'RECORDED_AND_BROWSER_DECODED','human_listening':'NOT_TESTED'}
        assert not errors,errors
        assert not missing,missing
        (HERE/'lv5-test-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
        print(json.dumps(report,ensure_ascii=False,indent=2))
        await browser.close()
    server.shutdown()

if __name__=='__main__':asyncio.run(main())
