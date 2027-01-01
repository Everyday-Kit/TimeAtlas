"""Run against a built release. Measure visible revision changes separately from RAF."""

import json
import os
import bench as h
from picker_helpers import pick_option
from playwright.sync_api import sync_playwright

gesture = """async (canvas, level) => {
 const tick=()=>new Promise(requestAnimationFrame)
 const key=key=>canvas.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}))
 const {x,y,width,height}=canvas.getBoundingClientRect()
 const pointer=(type,dx,id=1)=>canvas.dispatchEvent(new PointerEvent('pointer'+type,
    {pointerId:id,bubbles:true,clientX:x+width/2+dx,clientY:y+height/2}))
 const stamps=[], seen=[], data=canvas.dataset
 let old=data.drawn
 jobs.length=0
 if(level>1){ key('+');await new Promise(r=>setTimeout(r,600)) }
 pointer('down',0)
 for(let i=0;i<36;i++){
    const dx=i<16?i*6: i<32?(32-i)*6:0
    if(i===32)pointer('down',-60,2)
    if(i<32)pointer('move',dx)
    else pointer('move',-60-(i%2?0:(level===8?-10:12)),2)
    if(i===10||i===12)canvas.dispatchEvent(new WheelEvent('wheel',
      {clientX:x+width/2,clientY:y+height/2,bubbles:true,deltaY:(i===10?1:-1)*(level===8?32:-32)}))
    stamps.push(await tick())
    seen.push(data.preview||data.drawn)
 }
 pointer('cancel',0,2);pointer('up',0)
 const stop=performance.now()
 await new Promise(r=>setTimeout(r,900))
 const intervals=stamps.slice(1).map((s,i)=>s-stamps[i]).sort((a,b)=>a-b)

 if(data.preview || data.drawn===old || !canvas.getContext('2d').getImageData(1,1,1,1).data[3])throw Error('stale')
 return {level,frames:new Set(seen).size,p50:intervals[17],p95:intervals[33],
   slow:intervals.filter(v=>v>25).length,settle:Math.max(0,finished-stop),
   submitted:jobs.length,discarded:jobs.filter(j=>!j.used).length,
   intervals,requests:jobs.map(j=>j.d),
   worker:jobs.map(j=>j.ms),calls:jobs.reduce((n,j)=>n+(j.calls||0),0),
   bytes:+data.bytes||canvas.width*canvas.height*8}
}"""

with sync_playwright() as pw:
    b = h.launch(pw, False)
    for width, dpr in [(390, 3), (1280, 1)]:
        ctx = b.new_context(
            viewport=dict(width=width, height=844),
            device_scale_factor=dpr,
            timezone_id="Asia/Shanghai",
            has_touch=width < 500,
        )
        p = h.page(ctx)
        p.goto(h.url)
        h.ready(p)
        ctx.set_offline(True)
        p.reload()
        p.evaluate("""()=>{
          window.jobs=[];window.finished=0
          new MutationObserver(changes=>{for(const m of changes)if(m.attributeName==='data-drawn')finished=performance.now()})
            .observe(document,{attributes:true,subtree:true})
          window.Worker=class extends Worker {
            constructor(url){super(url);this.path=String(url).includes('events-path')
              if(this.path){window.opened=performance.now();this.addEventListener('message',({data:d})=>{
                const j=this.job
                if(!j||d.init)return
                j.ms=Math.round(performance.now()-j.start)
                j.calls=d.calls
                requestAnimationFrame(()=>j.used=!!d.tile||document.querySelector('.event-map canvas')?.dataset.drawn==d.revision && !d.cancelled)
              })}}
            postMessage(d,...rest){if(this.path&&!d.cancel){this.job={d,start:performance.now()};jobs.push(this.job)}
              super.postMessage(d,...rest)}
          }
        }""")
        p.click("#events-open")
        p.locator(".event-row").first.wait_for()
        pick_option(p.locator("#events-range"), "all")
        pick_option(p.locator("#events-year"), "2024")
        p.locator(".astro-tabs button").nth(1).click()
        pick_option(p.locator("#events-filter"), "solar")
        for year, kind in [
            (2024, "total"),
            (2024, "annular"),
            (2023, "hybrid"),
            (2025, "partial"),
        ]:
            if year != 2024:
                pick_option(p.locator("#events-year"), str(year))
            trigger = p.locator("#events-body").locator('button[value^="solar/"]')
            trigger.first.wait_for()
            if kind == "annular":
                trigger.first.click()
                p.locator('.drop-panel [data-value^="solar/"]').nth(1).click()
            canvas = p.locator(".event-map canvas[data-drawn]")
            canvas.wait_for()
            p.wait_for_timeout(250)
            print(
                b.version,
                width,
                dpr,
                trigger.first.evaluate("e=>e.value"),
                p.evaluate(
                    "({cold:finished-opened,worker:jobs.find(j=>j.start>=opened)?.ms})"
                ),
            )
            for level in (1, 2, 4, 8):
                result = canvas.evaluate(gesture, level)
                # Raw synthetic viewports support deterministic replay on the
                # old worker, which had no per-job observer call counter.
                if not os.getenv("PATH_TRACE"):
                    del result["requests"], result["intervals"]
                print(json.dumps(result), flush=True)
        ctx.close()
    b.close()
