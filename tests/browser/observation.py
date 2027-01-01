"""Device fixes stay in a single visibility view and require explicit opt-in."""
from playwright.sync_api import sync_playwright
import bench as h
import os

with sync_playwright() as pw:
    mobile = bool(os.getenv("WEBKIT"))
    browser = h.launch(pw, mobile)
    ctx = h.context(browser, mobile, 6)
    p = h.page(ctx)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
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
    p.close()
    p = h.page(ctx)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_viewport_size(dict(width=320,height=820))
    h.load(p,h.url)
    h.ready(p)
    if p.locator("html").get_attribute("lang")=="zh-CN":
        p.click("#lang")
    p.click("#events-open")
    p.locator(".event-row[data-event-id*='fullMoon']").first.click()
    panel=p.locator(".observation")
    panel.locator(".obs-summary").wait_for()
    clock=p.locator("#events-city").evaluate("e=>e.value")
    about=p.locator(".observation-heading button")
    about.click()
    p.locator("#event-education-dialog svg[role=img]").wait_for()
    p.keyboard.press("Escape")
    p.locator("#event-education-dialog").wait_for(state="detached")
    assert about.evaluate("e=>document.activeElement===e")
    assert p.evaluate("fixes")==0
    locate=panel.get_by_role("button",name="Locate",exact=True)
    for code,reason in enumerate(["denied","unavailable","timed out"],1):
        p.evaluate("code=>window.failure=code",code)
        locate.click()
        assert reason in panel.inner_text()
        assert "City Estimate" in panel.inner_text()
    p.evaluate("window.failure=0")
    locate.click()
    assert "City Estimate" in panel.inner_text() and "125 m" in panel.inner_text()
    panel.get_by_text("Use Current Location").click()
    panel.locator(".obs-summary").wait_for()
    assert "Device Estimate" in panel.inner_text()
    assert p.locator("#events-city").evaluate("e=>e.value")==clock
    assert p.evaluate("fixes")==4
    assert p.locator("#events-body").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    p.evaluate("revoke()")
    panel.get_by_text("City Estimate").wait_for()
    assert "discarded" in panel.inner_text()
    assert not errors,errors
    browser.close()
