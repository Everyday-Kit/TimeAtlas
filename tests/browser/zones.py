import bench as h
from picker_helpers import pick_option
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    for mobile in [False, True]:
        b = h.launch(pw, mobile)
        c = h.context(b, mobile, 6)
        p = h.page(c)
        h.load(p, h.url)
        h.ready(p)
        p.close()
        if mobile:
            h.fail = "TimeAtlas"
        else:
            c.set_offline(True)
        p = h.page(c)
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        h.load(p, h.url)

        def click(sel):
            p.locator(sel).first.evaluate("b=>b.click()")

        if mobile:
            click("#lang")
            click("#theme")
        click("#daylight-toggle")
        p.locator(".map-zones").wait_for()
        h.poll(p, "document.querySelector('.day-pins button')")
        click("[data-city=london]")
        click("#play-time")
        click(".map-zones")
        pick = p.locator(".region-picker")
        pick.wait_for()
        notes = p.locator(".region-notes")
        prompt = p.locator(".region-prompt")
        expect(prompt).to_have_text("点按陆地或选择 IANA 区域。" if mobile else "Select land or an IANA region.")
        expect(notes).to_be_visible()
        expect(notes.locator("a")).to_have_count(2)
        assert not notes.locator("a").first.is_visible()
        assert p.evaluate("""()=>{const a=document.querySelector('.region-picker').getBoundingClientRect(),b=document.querySelector('.region-prompt').getBoundingClientRect(),n=document.querySelector('.region-notes').getBoundingClientRect();return a.right<=b.left && Math.abs(a.top+a.height/2-b.top-b.height/2)<1 && n.top>=Math.max(a.bottom,b.bottom)}""")
        notes.locator("summary").click()
        expect(notes.locator("a").first).to_be_visible()
        notes.locator("summary").click()
        click(".map-changes")
        expect(p.locator(".clock-key")).to_be_visible()
        expect(notes.locator("small")).to_contain_text("IANA")
        assert not notes.locator("a").first.is_visible()
        notes.locator("summary").click()
        expect(notes.locator("small")).to_be_visible()
        expect(notes.locator("a").first).to_be_visible()
        notes.locator("summary").click()
        click(".map-zones")
        expect(p.locator(".clock-key")).to_have_count(0)
        pick.click()
        expect(p.locator(".drop-panel [role=option]")).to_have_count(420)
        if mobile:
            expect(p.locator('.drop-panel [data-value="Africa/Abidjan"]')).to_have_text("非洲 · 阿比让")
            expect(p.locator('.drop-panel [data-value="Asia/Kathmandu"]')).to_have_text("亚洲 · 加德满都")
        else:
            expect(p.locator('.drop-panel [data-value="Africa/Abidjan"]')).to_have_text("Africa/Abidjan")
        p.keyboard.press("Escape")
        assert p.get_attribute("#play-time", "aria-pressed") == "true"
        click("#play-time")
        canvas = p.locator("#daylight canvas")
        canvas.evaluate(
            """el=>{const b=el.getBoundingClientRect(),o={clientX:b.left+(180+85.32)*b.width/360,clientY:b.top+(90-27.72)*b.height/180};el.setPointerCapture=()=>{};for(const type of ['pointerdown','pointerup'])el.dispatchEvent(new PointerEvent(type,{...o,pointerId:23,isPrimary:true}))}"""
        )
        expect(pick).to_have_attribute("value", "Asia/Kathmandu")
        expect(prompt).to_be_hidden()
        expect(p.locator(".region-info")).to_contain_text("+05:45")
        click(".region-info button")
        h.poll(p, 'document.querySelector("[data-city-id=kathmandu]")')
        pick_option(pick, "Africa/Maseru")
        expect(p.locator(".region-info")).to_contain_text("+02:00")
        canvas.press("+")
        canvas.press("ArrowLeft")
        click(".map-day")
        click(".map-zones")
        assert (
            pick.get_attribute("value") == "Africa/Maseru"
            and p.get_attribute(".day-info .map-city","value") == "london"
        )
        reset = p.locator(".map-tools button").nth(2)
        expect(reset).to_have_attribute("title", ("重置视图" if mobile else "Reset View") + " · 2×")
        canvas.press("Home")
        expect(reset).to_have_attribute("title", ("重置视图" if mobile else "Reset View") + " · 1×")
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        click(".day-close")
        assert not p.locator(".region-picker").count()
        assert not errors, errors
        print(
            b.version,
            "offline geometry, playback, region hit, add, zoom and switches passed",
        )
        h.fail = ""
        b.close()
