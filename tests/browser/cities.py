"""Exercise real cached catalogues without granting location permission."""
import bench as h
from playwright.sync_api import sync_playwright, expect

meeting = "?s=1.CAN.TH-SHA.PD-KRK-PL12.WI:thunxc:d1o"
with sync_playwright() as pw:
    for webkit in (False, True):
        b = h.launch(pw, webkit)
        for zone, width, first in [("Asia/Shanghai",320,"SHA"),("Europe/Warsaw",430,"WAW")]:
            ctx = b.new_context(timezone_id=zone,viewport={"width":width,"height":820},has_touch=True,is_mobile=True)
            ctx.add_init_script("""navigator.geolocation.getCurrentPosition=()=>{window.asked=true}""")
            p = h.page(ctx)
            errors=[]
            p.on("pageerror", lambda error: errors.append(str(error)))
            p.goto(h.url)
            h.ready(p)
            assert not p.evaluate(r"performance.getEntriesByType('resource').some(e=>/\/cities\/|\/(qr-codec|tools)-.*[.]js/.test(e.name))")
            if webkit:
                h.fail="TimeAtlas"
            else:
                ctx.set_offline(True)
            p.click("#add")
            h.poll(p,"document.querySelector('.city-pages')?.textContent.includes('/ 87')")
            options=p.locator("#city-results .city-option")
            expect(options).to_have_count(50)
            expect(options.first).to_have_attribute("data-code",first)
            assert not p.evaluate("!!window.asked")
            for q,code in [("can.th","CAN.TH"),("广州天河","CAN.TH"),("Tianhe","CAN.TH"),("Krakow","KRK"),("Lodz","PL10.LO"),("Wroclaw","PL02.WR"),("PL12.WI","PL12.WI")]:
                p.fill("#city-search",q)
                expect(options.first).to_have_attribute("data-code",code)
                assert p.locator("#city-results").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
            options.first.click()
            p.click("#city-save")
            order=p.locator(".atlas-card").evaluate_all("cards=>cards.map(c=>c.dataset.cityId)")
            assert order[-1]=="loc-pl-PL12-WI"
            p.reload()
            expect(p.locator(".atlas-card")).to_have_count(7)
            assert order==p.locator(".atlas-card").evaluate_all("cards=>cards.map(c=>c.dataset.cityId)")
            p.click("#lang")
            p.click("#add")
            p.fill("#city-search","广东")
            expect(options).to_have_count(50)
            expect(options.first).to_contain_text("广东")
            p.click("#city-close")
            p.click("#lang")
            saved=p.evaluate("localStorage.getItem('dwk-time-atlas-v1')")
            p.goto(h.url+meeting)
            h.poll(p,'document.querySelectorAll("[data-art=ready]").length===4')
            assert p.locator(".atlas-card .atlas-time span").all_text_contents()==["16:00","16:00","09:00","09:00"]
            assert p.locator(".atlas-card .atlas-outline-buildings").count()==4
            with p.expect_download(timeout=30000) as ics:
                p.click("#shared-calendar")
            calendar = ics.value.path().read_text()
            assert "DTSTART:20270104T080000Z" in calendar
            assert "DTEND:20270104T090000Z" in calendar
            p.click("#shared-reshare")
            expect(p.locator("#share-url")).to_have_value(h.url+meeting)
            p.locator("#share-kind input[value=image]").check()
            with p.expect_download(timeout=30000) as png:
                p.eval_on_selector("#share-export-png","e=>e.click()")
            assert png.value.path().read_bytes()[:8]==b'\x89PNG\r\n\x1a\n'
            # Expanded cities use the same independent tracks as core cities.
            # Long titles may cross the centre or overlap the clock; preserve
            # full accessible names and never squeeze the opposite track.
            p.goto(h.url+"?s=1.CN440-CN43H.SJ-PL26.OI:f1")
            expect(p.locator(".atlas-card")).to_have_count(3)
            for language in ("en", "zh"):
                if language == "zh":
                    p.click("#lang")
                assert p.locator(".atlas-card").evaluate_all("""cards=>cards.every(c=>{
                    const top=c.querySelector(".atlas-card-top"), title=top.querySelector("h2")
                    const [left,right]=top.children, a=left.getBoundingClientRect(), b=right.getBoundingClientRect()
                    if (getComputedStyle(top).display!=="grid" || Math.abs(a.width-b.width)>1
                        || !title.querySelector("button").getAttribute("aria-label").includes(title.textContent)) return false
                    const original=title.style.width
                    try {
                        title.style.width="100cqi"
                        const t=title.getBoundingClientRect()
                        return t.left<b.left-1 && Math.abs(t.right-b.right)<=1
                          && Math.abs(right.getBoundingClientRect().width-b.width)<=1
                          && Math.abs(left.getBoundingClientRect().width-a.width)<=1
                    } finally { title.style.width=original }
                })""")
            p.click("#lang")
            p.goto(h.url+"?s=1.CAN.ZZ")
            expect(p.locator("#shared-notice")).to_contain_text("unsupported")
            assert saved==p.evaluate("localStorage.getItem('dwk-time-atlas-v1')")
            assert not errors,errors
            print(b.version,zone,width,"offline picker, order, meeting, art and PNG passed")
            h.fail=""
            ctx.close()
        b.close()
