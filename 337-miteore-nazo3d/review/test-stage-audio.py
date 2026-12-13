"""Check all five page/music connections and render measurable original scores."""
import asyncio,functools,http.server,json,os,threading
from pathlib import Path
from playwright.async_api import async_playwright
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent.parent
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

async def main():
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=ROOT))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pages=[]
        for stage,name in enumerate(['index.html','lv2.html','lv3.html','lv4.html','lv5.html'],1):
            page=await browser.new_page(viewport={'width':844,'height':390})
            errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            # Earlier pages retain CDN imports. Serve exactly the same r160 library
            # from its vendored copy for this isolated headless browser environment.
            async def cdn(route):
                tail=route.request.url.split('@0.160.0/')[1]
                tail='three.module.min.js' if tail.startswith('build/') else tail.removeprefix('examples/jsm/')
                await route.fulfill(path=str(ROOT/'337-miteore-nazo3d/vendor/three-r160'/tail),content_type='application/javascript')
            await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',cdn)
            await page.add_init_script("localStorage.setItem('miteore-stage-progress-v1',JSON.stringify({version:1,completed:[1,2,3,4]}))")
            await page.goto(f'http://127.0.0.1:{server.server_port}/337-miteore-nazo3d/{name}',wait_until='networkidle')
            await page.locator('#startBtn').click()
            await page.wait_for_function('(n)=>window.StageMusic?.current?.stage===n',arg=stage)
            info=await page.evaluate('StageMusic.current')
            assert not errors,errors
            if stage==4:assert await page.locator('ruby rt').inner_text()=='ようかいいち'
            pages.append({'page':name,**info,'page_errors':errors})
            await page.close()
        page=await browser.new_page()
        await page.add_init_script("localStorage.setItem('miteore-stage-progress-v1',JSON.stringify({version:1,completed:[1,2,3,4]}))")
        await page.goto(f'http://127.0.0.1:{server.server_port}/337-miteore-nazo3d/lv5.html',wait_until='networkidle')
        sound=await page.evaluate('''async()=>{
          const report=[];
          for(let n=1;n<=5;n++){
            const c=new OfflineAudioContext(2,Math.ceil(32*4*60/StageMusic.scores[n].bpm*16000),16000),song=StageMusic.start(c,c.destination,n);
            const b=await c.startRendering();song.stop();const a=b.getChannelData(0);let energy=0,peak=0,signature=0;
            for(let i=0;i<a.length;i++){energy+=a[i]*a[i];peak=Math.max(peak,Math.abs(a[i]));if(i%101===0)signature+=a[i]*(i%31);}
            report.push({stage:n,rms:Math.sqrt(energy/a.length),peak,signature,seconds:b.duration,bars:song.bars,form:song.form});
          }
          return report;
        }''')
        assert all(x['rms']>.00001 for x in sound),sound
        assert len(set(round(x['signature'],6) for x in sound))==5,sound
        assert all(x['peak']<1 for x in sound),sound
        report={'result':'PASS','pages':pages,'offline_audio':sound,'checks':['each page starts its own stage score','five non-silent distinct rendered waveforms','rendered peaks below clipping','Lv4 furigana is ようかいいち'],'human_listening':'NOT_TESTED','physical_iPhone':'NOT_TESTED','earlier_levels_cdn':'replayed from identical r160 local dependency in test'}
        (HERE/'stage-audio-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps(report,ensure_ascii=False,indent=2))
        await browser.close()
    server.shutdown()
if __name__=='__main__':asyncio.run(main())
