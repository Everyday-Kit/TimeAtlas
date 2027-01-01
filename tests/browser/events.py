"""First visit without network, cancellation, city/year filters and modal focus."""

from playwright.sync_api import sync_playwright
from picker_helpers import pick_option
import bench as h
import time, json
from urllib.parse import quote

with sync_playwright() as pw:
    b = h.launch(pw, False)
    ctx = h.context(b, False, 6)
    p = h.page(ctx)
    external = []
    ctx.on(
        "request",
        lambda request: (
            external.append(request.url) if not request.url.startswith(h.url) else None
        ),
    )
    errors = []
    p.on("pageerror", lambda error: errors.append(str(error)))
    h.load(p, h.url)
    h.ready(p)
    ctx.set_offline(True)
    p.close()
    p = h.page(ctx)
    p.on("pageerror", lambda error: errors.append(str(error)))
    assert p.goto(h.url).from_service_worker
    workers = []
    p.on("worker", lambda w: workers.append(w.url))
    dialog = p.locator("#events-dialog")

    def check_map_tools():
        tools = dialog.locator(".map-tools button")
        assert tools.count() == 3
        assert tools.evaluate_all("""buttons => buttons.every(b => {
            const r=b.getBoundingClientRect(), icon=b.querySelector('svg');
            return icon && !b.textContent.trim() && b.getAttribute('aria-label') &&
                Math.abs(r.width-r.height)<1 && r.width>=24 &&
                ['grid','inline-grid'].includes(getComputedStyle(b).display) && getComputedStyle(b).placeItems==='center';
        })""")
        assert tools.nth(1).is_disabled()
        tools.nth(0).click()
        assert tools.nth(1).is_enabled()
        tools.nth(2).click()
        assert tools.nth(1).is_disabled()

    for width in (320, 1280):
        p.set_viewport_size(dict(width=width, height=800))
        if width == 1280:
            p.click("#lang")
            p.click("#theme")
        p.click("#events-open")
        p.keyboard.press("Escape")
        dialog.wait_for(state="hidden")
        start = time.monotonic()
        p.click("#events-open")
        p.locator(".event-row").first.wait_for()
        print(width, "offline first row ms", round(1000 * (time.monotonic() - start)))
        assert dialog.locator(".astro-tabs button").count() == 2
        assert p.locator("#events-year").is_disabled()
        assert p.locator("#events-range").evaluate("e=>e.value") == "next3"
        assert dialog.locator(".event-row .event-icon").count() == dialog.locator(".event-row").count()
        # The educational chunk must be usable on the first offline visit.
        about = dialog.locator(".event-about").first
        about.click()
        education = p.locator("#event-education-dialog")
        education.locator("svg[role=img]").wait_for()
        p.keyboard.press("Escape")
        education.wait_for(state="detached")
        assert about.evaluate("e=>document.activeElement===e")
        pick_option(p.locator("#events-range"), "all")
        pick_option(p.locator("#events-year"), "2024")
        pick_option(p.locator("#events-city"), "london")
        pick_option(p.locator("#events-importance"), "all")
        pick_option(p.locator("#events-filter"), "season")
        p.locator(".event-row[data-type=season]").first.wait_for()
        assert p.locator(".event-row").count() == 4
        p.locator(".event-row").first.click()
        assert "UTC" in dialog.inner_text()
        assert p.eval_on_selector("#events-body", "e=>e.scrollWidth<=e.clientWidth+1")
        pick_option(p.locator("#events-filter"), "lunar")
        canvas = dialog.locator("canvas")
        canvas.wait_for()
        check_map_tools()
        canvas.focus()
        p.keyboard.press("+")
        p.keyboard.press("ArrowLeft")
        p.keyboard.press("Home")
        assert canvas.evaluate("e=>!!e.getContext('2d').getImageData(5,5,1,1).data[3]")
        pick_option(p.locator("#events-filter"), "solar")
        dialog.locator("canvas[data-drawn]").wait_for()
        # Real canvas pixels must move on the very next animation tick even
        # before a full worker result, then reset exactly to the original.
        assert canvas.evaluate("""async c=>{
          const paint=()=>new Promise(requestAnimationFrame)
          const key=key=>c.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}))
          const pixels=()=>c.toDataURL()
          const before=pixels()
          key('ArrowLeft');await paint()
          if(!c.dataset.preview||pixels()===before)return false
          key('Home');await paint()
          if(c.dataset.preview||pixels()!==before)return false
          key('+');await new Promise(r=>setTimeout(r,98))
          key('Home');await paint();await new Promise(r=>setTimeout(r,300))
          return pixels()===before&&!c.dataset.preview
        }""")
        check_map_tools()
        # Rapid keyboard zoom and pan must be coalesced without discarding the final frame.
        version = canvas.get_attribute("data-drawn")
        canvas.evaluate("""e=>{for(const key of ["+","+", "ArrowLeft","Home"])
            e.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true}))}""")
        h.poll(
            p,
            f'document.querySelector(".event-map canvas").dataset.drawn!=="{version}"',
        )
        pick_option(p.locator("#events-filter"), "meteor")
        dialog.locator(".obs-summary").wait_for()
        dialog.locator(".observation summary").click()
        assert "IMO 2027" in dialog.inner_text()
        assert not dialog.locator(".event-row").count()
        assert not dialog.get_by_text("Use Event Time",exact=True).count()
        assert not dialog.get_by_text("使用天象时间",exact=True).count()
        pick_option(p.locator("#events-filter"), "elongation")
        dialog.locator(".obs-summary").wait_for()
        assert "°" in dialog.inner_text()
        p.keyboard.press("Escape")
        dialog.wait_for(state="hidden")
        assert p.evaluate("document.activeElement.id") == "events-open"
    assert any("events-worker-" in w for w in workers), workers
    assert any("events-path-" in w for w in workers)
    assert not p.workers
    # The calendar can be opened via a locked legacy link, including an offset-only clock.
    link = (
        h.url
        + "?atlas="
        + quote(
            json.dumps(
                dict(
                    home="london",
                    others=["fixed-utc-p330"],
                    format=12,
                    dst=False,
                    instant=1712600243000,
                )
            )
        )
    )
    saved = p.evaluate("JSON.stringify(localStorage)")
    assert p.goto(link).from_service_worker
    p.set_viewport_size(dict(width=390, height=820))
    if p.locator("html").get_attribute("lang") == "zh-CN":
        p.click("#lang")
    p.click("#events-open")
    dialog.locator(".event-row").first.wait_for()
    assert "PM" in dialog.inner_text()
    assert "UTC+01:00" in dialog.inner_text()
    pick_option(p.locator("#events-range"), "all")
    pick_option(p.locator("#events-city"), "fixed-utc-p330")
    pick_option(p.locator("#events-filter"), "solar")
    dialog.locator(".astro-tabs button").nth(1).click()
    dialog.get_by_text("Unable to Assess", exact=False).wait_for()
    assert not dialog.locator(".obs-use, .obs-rating svg path.obs-empty").count()
    dialog.locator(".observation summary").click()
    dialog.get_by_text("No Geographic Coordinates", exact=True).wait_for()
    assert not dialog.get_by_text("Use Global Maximum").count()
    assert not dialog.get_by_text("Explore Charts").count()
    pick_option(p.locator("#events-city"), "london")
    dialog.get_by_text("Explore Charts").click()
    dialog.locator(".event-view [role=slider]").wait_for()
    assert not dialog.get_by_text("Use Time", exact=True).count()
    pick_option(p.locator("#events-city"), "fixed-utc-p330")
    pick_option(p.locator("#events-year"), "2029")
    dialog.locator(".observation summary").click()
    dialog.get_by_text("Verified paths cover 2023–2028 only.").wait_for()
    assert not dialog.locator("canvas").count()
    p.keyboard.press("Escape")
    assert p.evaluate("JSON.stringify(localStorage)") == saved
    # Worker startup failure must fall back to interruptible slices.
    p.set_viewport_size(dict(width=430, height=820))
    p.goto(h.url)
    p.evaluate(
        "() => { window.Worker=class {constructor(){throw Error('Unavailable')}} }"
    )
    p.click("#events-open")
    p.locator(".event-row").first.wait_for()
    pick_option(p.locator("#events-range"), "all")
    year = p.locator("#events-year")
    year.evaluate("""e=>{for(const y of [1900,2000,2100,2024]){
        e.value=String(y);e.dispatchEvent(new Event("change"))}}""")
    dialog.locator(".event-row").first.wait_for()
    assert "2024" in dialog.locator(".event-row").first.inner_text()
    p.keyboard.press("Escape")
    # Distinguish a failed calculation from a valid year with no matching rows.
    p.goto(h.url)
    if p.locator("html").get_attribute("lang") == "zh-CN":
        p.click("#lang")
    p.evaluate("""() => {
        window.Worker=class {
            postMessage({id}) {
                const data = window.retried ? {id, rows:[]} : {id,error:'test failure'}
                window.retried=true
                queueMicrotask(()=>this.onmessage({data}))
            }
            terminate(){}
        }
    }""")
    p.click("#events-open")
    dialog.get_by_text("Calculation Failed · Retry").click()
    pick_option(p.locator("#events-filter"), "conjunction")
    dialog.get_by_text("No matching events in this range.").wait_for()
    p.keyboard.press("Escape")
    assert not external, external
    assert not errors, errors
    b.close()
