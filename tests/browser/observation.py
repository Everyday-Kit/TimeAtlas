"""Device fixes stay in a single visibility view and require explicit opt-in."""

from playwright.sync_api import sync_playwright
import bench as h
import os
from datetime import datetime, timezone
from picker_helpers import pick_option

with sync_playwright() as pw:
    mobile = bool(os.getenv("WEBKIT"))
    browser = h.launch(pw, mobile)
    ctx = h.context(browser, mobile, 6)
    requests = []
    ctx.on("request", lambda r: requests.append(r.url))
    errors = []
    ctx.add_init_script("""window.fixes=0;
    const permission=new EventTarget();
    permission.state="granted";
    window.revoke=()=>{permission.state="denied";permission.dispatchEvent(new Event("change"))};
    Object.defineProperty(navigator,'permissions',{value:{query:async()=>permission}});
    Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(ok,bad,opts){
      if(!opts.enableHighAccuracy || opts.maximumAge)throw Error('options');
      window.fixes++;
      if(window.failure)bad({code:failure});
      else ok({coords:{latitude:32.77678912,longitude:-96.79745678,accuracy:125},timestamp:Date.now()});
    }}});
    """)
    p = h.page(ctx)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_viewport_size(dict(width=320, height=820))
    p.clock.set_fixed_time(datetime(2027, 1, 1, 9, tzinfo=timezone.utc))
    h.load(p, h.url)
    h.ready(p)
    if p.locator("html").get_attribute("lang") == "zh-CN":
        p.click("#lang")

    def exports():
        p.click("#share")
        p.locator("#share-kind input[value=group]").check()
        link = p.input_value("#share-url")
        data = []
        for suffix in ["qr", "png"]:
            if suffix == "png":
                p.locator("#share-kind input[value=image]").check()
            with p.expect_download(timeout=30000) as result:
                p.eval_on_selector("#share-export-" + suffix, "e=>e.click()")
            data.append(result.value.path().read_bytes())
        p.click("#share-close")
        return link, data

    if not mobile:
        before = exports()
    p.click("#events-open")
    pick_option(p.locator("#events-importance"), "all")
    full = p.locator(".event-row[data-event-id*='fullMoon']").first
    full.wait_for()
    p.evaluate("""window.started=performance.now()
    window.loading=false
    new MutationObserver(()=>{if(document.querySelector('.observation .atlas-dialog-status'))window.loading=true
      if(document.querySelector('.obs-summary')&&!window.elapsed)window.elapsed=performance.now()-started
    }).observe(document.querySelector('#events-body'),{childList:true,subtree:true})""")
    full.evaluate("e=>e.click()")
    panel = p.locator(".observation")
    panel.locator(".obs-summary").wait_for()
    print(
        "WebKit" if mobile else "Chromium",
        "first full Moon ms",
        p.evaluate("Math.round(elapsed)"),
    )
    assert panel.locator(".obs-summary").is_visible()
    assert panel.locator(".obs-window .obs-rating svg path").count() == 6

    def check_action_alignment():
        assert panel.locator('.observation-heading .atlas-btn:not(.primary), .obs-location .atlas-btn:not(.primary), .obs-actions .atlas-btn:not(.primary)').evaluate_all("""buttons => buttons.length > 0 && buttons.every(b => {
          const s = getComputedStyle(b);
          return s.justifyContent === 'center' && s.alignItems === 'center' && s.textAlign === 'center';
        })""")

    def check_contrast():
        assert panel.locator(".obs-window .obs-use").evaluate(r"""e=>{
          const luminance=rgb=>rgb.match(/\d+/g).slice(0,3).reduce((sum,v,i)=>{
            const c=v/255
            return sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
          },0)
          const css=getComputedStyle(e)
          return (luminance(css.color)+.05)/(luminance(css.backgroundColor)+.05)>=4.5
        }""")

    check_contrast()
    check_action_alignment()
    assert panel.locator(".obs-actions button").first.evaluate(
        "e=>e.scrollHeight<=e.clientHeight+1 && e.scrollWidth<=e.clientWidth+1"
    )
    assert "/5" in panel.locator(".obs-window").inner_text()
    assert p.locator(".observation-heading svg.event-icon").count() == 1
    clock = p.locator("#events-city").evaluate("e=>e.value")
    about = p.locator(".observation-heading button")
    about.click()
    p.locator("#event-education-dialog svg[role=img]").wait_for()
    p.keyboard.press("Escape")
    p.locator("#event-education-dialog").wait_for(state="detached")
    assert about.evaluate("e=>document.activeElement===e")
    assert p.evaluate("fixes") == 0
    locate = panel.get_by_role("button", name="Locate", exact=True)
    for code, reason in enumerate(["denied", "unavailable", "timed out"], 1):
        p.evaluate("code=>window.failure=code", code)
        locate.click()
        assert reason in panel.inner_text()
        assert "City Estimate" in panel.inner_text()
    p.evaluate("window.failure=0")
    locate.click()
    assert "City Estimate" in panel.inner_text() and "125 m" in panel.inner_text()
    panel.get_by_text("Use Current Location").click()
    panel.locator(".obs-summary").wait_for()
    assert "Device Estimate" in panel.inner_text()
    assert p.locator("#events-city").evaluate("e=>e.value") == clock
    assert p.evaluate("fixes") == 4
    panel.get_by_text("Explore Charts").click()
    panel.locator(".event-view [role=slider]").wait_for()
    panel.locator(".event-view .view-controls button").first.click()
    assert p.locator("#events-body").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    for coordinate in ("32.77678912", "-96.79745678"):
        assert (
            coordinate
            not in str(requests)
            + p.url
            + p.evaluate("JSON.stringify([localStorage,sessionStorage])")
            + panel.inner_text()
        )
    p.evaluate("revoke()")
    panel.get_by_text("City Estimate").wait_for()
    assert "discarded" in panel.inner_text()
    assert not panel.locator(".event-view [role=slider]").count()
    p.keyboard.press("Escape")
    if not mobile:
        assert (
            exports() == before
        ), "unchanged timeline must yield identical public link, QR and PNG"
    assert all(url.startswith(h.url) for url in requests), requests
    p.click("#lang")
    p.click("#theme")
    p.click("#events-open")
    full.wait_for()
    full.evaluate("e=>{window.elapsed=0;window.started=performance.now();e.click()}")
    panel.locator(".obs-window").wait_for()
    print("cached full Moon ms", p.evaluate("Math.round(elapsed)"))
    check_contrast()
    check_action_alignment()
    assert "建议观测时段" in panel.inner_text()
    assert "授权精确地理定位" in panel.inner_text()
    assert p.locator("#events-body").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    # A failed ephemeris call must leave a retry action and never poison the cache.
    p.evaluate(
        """()=>{window.originalEquator=Astronomy.Equator;
       Astronomy.Equator=(body,...args)=>{if(['Venus','Mercury'].includes(body))throw Error('unavailable');return originalEquator(body,...args)}}"""
    )
    pick_option(p.locator("#events-filter"), "elongation")
    panel.get_by_text("计算失败 · 重试").wait_for()
    p.evaluate("()=>{Astronomy.Equator=window.originalEquator}")
    panel.get_by_text("计算失败 · 重试").click()
    panel.locator(".obs-summary").wait_for()
    assert "°" in panel.inner_text()
    pick_option(p.locator("#events-filter"), "phase")
    panel.locator(".obs-summary").wait_for()
    p.locator(".astro-tabs button").first.click()
    full.click()
    panel.locator(".obs-window .obs-use").click()
    p.locator("#events-dialog").wait_for(state="hidden")
    assert p.evaluate("fixes") == 4
    assert not errors, errors
    browser.close()
