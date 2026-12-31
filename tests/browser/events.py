"""First visit without network, cancellation, city/year filters and modal focus."""
from playwright.sync_api import sync_playwright
from picker_helpers import pick_option
import bench as h
import time

with sync_playwright() as pw:
    b = h.launch(pw,False)
    ctx = h.context(b,False,6)
    p = h.page(ctx)
    errors=[]
    p.on("pageerror",lambda error:errors.append(str(error)))
    h.load(p,h.url)
    h.ready(p)
    ctx.set_offline(True)
    p.close()
    p=h.page(ctx)
    p.on("pageerror",lambda error:errors.append(str(error)))
    assert p.goto(h.url).from_service_worker
    workers=[]
    p.on("worker",lambda w:workers.append(w.url))
    dialog=p.locator("#events-dialog")
    for width in (320,1280):
        p.set_viewport_size(dict(width=width,height=800))
        if width==1280:
            p.click("#lang")
            p.click("#theme")
        p.click("#events-open")
        p.keyboard.press("Escape")
        dialog.wait_for(state="hidden")
        start=time.monotonic()
        p.click("#events-open")
        p.locator(".event-row").first.wait_for()
        print(width, "offline first row ms",round(1000*(time.monotonic()-start)))
        dialog.locator(".astro-tabs button").nth(1).click()
        pick_option(p.locator("#events-year"),"2024")
        pick_option(p.locator("#events-city"),"london")
        pick_option(p.locator("#events-filter"),"season")
        p.locator('.event-row[data-type=season]').first.wait_for()
        assert p.locator(".event-row").count()==4
        p.locator(".event-row").first.click()
        assert "UTC" in dialog.inner_text()
        assert p.eval_on_selector("#events-body","e=>e.scrollWidth<=e.clientWidth+1")
        pick_option(p.locator("#events-filter"),"lunar")
        canvas=dialog.locator("canvas")
        canvas.wait_for()
        canvas.focus()
        p.keyboard.press("+")
        p.keyboard.press("ArrowLeft")
        p.keyboard.press("Home")
        assert canvas.evaluate("e=>!!e.getContext('2d').getImageData(5,5,1,1).data[3]")
        pick_option(p.locator("#events-filter"),"solar")
        dialog.locator("canvas[data-drawn]").wait_for()
        pick_option(p.locator("#events-filter"),"meteor")
        assert "IMO 2027" in dialog.inner_text()
        assert not dialog.locator(".event-row").count()
        assert not dialog.locator("#events-body .atlas-btn").count()
        pick_option(p.locator("#events-filter"),"elongation")
        assert "°" in dialog.inner_text()
        p.keyboard.press("Escape")
        dialog.wait_for(state="hidden")
        assert p.evaluate('document.activeElement.id')=='events-open'
    assert any('events-worker-' in w for w in workers),workers
    assert not errors,errors
    b.close()
