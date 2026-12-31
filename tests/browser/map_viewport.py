"""First offline map, actual canvas output, gestures and high-DPI lifecycle."""
from playwright.sync_api import sync_playwright, expect
import bench as h
from picker_helpers import pick_option, dock_time

with sync_playwright() as pw:
    b = h.launch(pw, False)
    c = b.new_context(viewport={"width":1280,"height":844}, device_scale_factor=2,
                      has_touch=True, timezone_id="Asia/Shanghai")
    p = h.page(c)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.goto(h.url)
    h.ready(p)
    assert not p.evaluate("performance.getEntriesByType('resource').some(r=>/coast.bin|daylight-.*js/.test(r.name))")
    c.set_offline(True)

    def click(sel):
        p.locator(sel).first.evaluate("b=>b.click()")

    def frames():
        p.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))")

    click("#daylight-toggle")
    canvas = p.locator(".day-world canvas")
    canvas.wait_for()
    dock_time(p, "2026-06-21T20:00")
    h.poll(p, "document.querySelector('.day-sub').title.includes('23.4°N')")
    reset = p.locator(".map-tools button").last
    pin = p.locator('.day-pins [data-city=london]')
    pin.click()
    expect(p.locator(".day-info .map-city")).to_have_attribute("value", "london")
    p.evaluate("""()=>{
      const el=document.querySelector('.day-world canvas'), g=el.getContext('2d');
      window.world=el;
      window.full=el.width;
      window.rasters=window.masks=0;
      for(const [name,key] of [['putImageData','rasters'],['fill','masks']]){
        const orig=g[name].bind(g);
        g[name]=(...args)=>{window[key]++;return orig(...args)};
      }
      window.pixels=()=>new Uint32Array(g.getImageData(0,0,el.width,el.height).data.buffer);
      window.base=pixels();
    }""")
    # Each optional band must affect a distinct subset, including both
    # halves of the map. No time or palette update should rebuild the mask.
    counts = []
    for mode in ["civil","nautical","astronomical","blue","golden",""]:
        pick_option(p.locator(".day-band"), mode)
        frames()
        n = p.evaluate("pixels().reduce((n,v,i)=>n+(v!==base[i]),0)")
        if mode:
            assert 0 < n < p.evaluate("base.length/3"), (mode,n)
            counts.append(n)
        else:
            assert not n
    assert len(set(counts)) == 5 and p.evaluate("masks===0")
    anchor = pin.bounding_box()
    pin.evaluate("""b=>{
      const r=b.getBoundingClientRect();
      b.dispatchEvent(new WheelEvent('wheel',{deltaY:-240,clientX:r.left+r.width/2,
        clientY:r.top+r.height/2,bubbles:true,cancelable:true}));
    }""")
    frames()
    expect(reset).to_have_attribute("title", "Reset View · 2×")
    for key,v in pin.bounding_box().items():
        assert abs(anchor[key]-v)<1, key
    click("#play-time")
    canvas.evaluate("""el=>{
      const r=el.getBoundingClientRect();
      const send=(type,id,x)=>el.dispatchEvent(new PointerEvent('pointer'+type,{
        pointerId:id,pointerType:'touch',clientX:r.left+x,clientY:r.top+r.height/2,bubbles:true}));
      const mid=r.width/2;
      send('down',1,mid-40);send('down',2,mid+40);
      send('move',1,mid-80);send('move',2,mid+80);
      send('up',2,mid+80);send('move',1,mid-100);send('up',1,mid-100);
    }""")
    expect(reset).to_have_attribute("title", "Reset View · 4×")
    frames()
    canvas.press("+")
    expect(reset).to_have_attribute("title", "Reset View · 8×")
    expect(p.locator("#play-time")).to_have_attribute("aria-pressed", "true")
    click("#play-time")
    h.poll(p, "world.width===full")
    frames()
    assert p.evaluate("world.width===full && pixels().every(v=>(v>>>24)===255)")
    click(".map-zones")
    p.locator(".region-picker").wait_for()
    click(".map-day")
    frames()
    assert p.evaluate("world.width===full")
    canvas.press("Home")
    frames()
    # Emulate a display transfer with the same map CSS dimensions. CDP alone
    # can change DPR silently, so also change the window height by 1px.
    cd = c.new_cdp_session(p)
    cd.send("Emulation.setDeviceMetricsOverride",dict(width=1280,height=845,deviceScaleFactor=1,mobile=False))
    h.poll(p, "world.width===world.clientWidth && world.width*2===full")
    p.set_viewport_size({"width":390,"height":844})
    h.poll(p, "world.width===world.clientWidth*devicePixelRatio && world.clientWidth<390")
    p.set_viewport_size({"width":320,"height":844})
    frames()
    assert p.locator(".map-bar .astro-tabs button").evaluate_all(
        "buttons=>buttons.every(b=>b.scrollWidth<=b.clientWidth+1)")
    click("#lang")
    click("#theme")
    p.locator(".day-band").click()
    expect(p.locator('.drop-panel [data-value="civil"]')).to_contain_text("民用")
    p.keyboard.press("Escape")
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    p.evaluate("world.parentElement.style.display='none'")
    frames()
    p.evaluate("window.prior=rasters")
    canvas.evaluate("el=>el.dispatchEvent(new KeyboardEvent('keydown',{key:'+'}))")
    frames()
    assert p.evaluate("rasters===prior")
    p.evaluate("world.parentElement.style.display=''")
    h.poll(p,"rasters>prior")
    click(".day-close")
    p.evaluate("window.prior=rasters")
    click("#daylight-toggle")
    h.poll(p,"document.querySelector('.day-sub')?.title")
    assert p.evaluate("!world.width && prior===rasters")
    expect(reset).to_have_attribute("title","重置视图 · 1×")
    assert not errors,errors
    print(b.version, "offline viewport, bands, DPR, pointer anchoring, pinch and lifecycle passed")
    b.close()
