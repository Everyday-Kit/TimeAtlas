import bench as h
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    for mobile in [False, True]:
        b = h.launch(pw, mobile)
        c = h.context(b, mobile, 6)
        p = h.page(c)
        h.load(p, h.url)
        h.ready(p)
        assert not p.workers
        p.close()
        if mobile:
            h.fail = "TimeAtlas"
        else:
            c.set_offline(True)
        p = h.page(c)
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        workers = []
        p.on("worker", lambda w: workers.append(w.url))
        h.load(p, h.url)

        def click(sel):
            p.locator(sel).first.evaluate("b=>b.click()")

        h.poll(p, 'document.querySelector("[data-solar]")')
        click(".atlas-sky-details")
        p.locator("#tab-annual").wait_for()

        def done():
            p.locator("#astro-panel [data-complete=true]").wait_for(
                state="attached", timeout=35000
            )

        def start():
            p.evaluate("window.start=performance.now()")

        def end():
            return round(p.evaluate("performance.now()-window.start"))

        assert p.evaluate("document.querySelector('#tab-altitude').parentElement.nextElementSibling.id==='sky-date'")
        start()
        click("#tab-annual")
        done()
        print(b.version, "cold year", end(), workers)
        assert workers and all("?v=" in w for w in workers)
        year = p.locator("#annual-year")
        original = year.input_value()
        assert p.evaluate("""()=>{
          const row=document.querySelector('.annual-options').getBoundingClientRect();
          const year=document.querySelector('#annual-year').getBoundingClientRect();
          const label=document.querySelector('.annual-options label').getBoundingClientRect();
          return year.width<=105 && label.left>=year.right && Math.abs((year.top+year.bottom-label.top-label.bottom)/2)<1 &&
            label.right<=row.right+1 && [...document.querySelectorAll('.annual-actions button:not([hidden])')].every(b=>Math.abs(b.getBoundingClientRect().height-34)<1);
        }""")
        assert p.locator(".annual-key-items > span:not([hidden])").count() == 3
        assert p.locator(".annual-seasons > span").count()==4
        assert p.locator(".annual-key-items svg path[d='M1 9H10V3H19']").count()==1
        assert p.locator(".annual-status").evaluate("e=>getComputedStyle(e).position==='absolute'")
        assert p.evaluate("""()=>{
          const chart=document.querySelector('.annual-plot');
          const before=chart.getBoundingClientRect();
          const year=document.querySelector('#annual-year');
          year.value='2025';year.dispatchEvent(new Event('change'));
          const after=chart.getBoundingClientRect();
          return Math.abs(before.top-after.top)<1 && Math.abs(before.height-after.height)<1;
        }""")
        start()
        year.select_option("2024")
        print("cancel and switch", end())
        done()
        chart = p.locator(".annual")
        expect(chart).to_have_attribute("aria-valuemax", "366")
        chart.press("Home")
        chart.press("ArrowRight")
        assert "2024-01-02" in p.inner_text(".astro-values")
        count = len(workers)
        start()
        year.select_option(original)
        done()
        print("cache", end())
        assert len(workers) == count
        p.locator("#compare-city").select_option("sydney")
        done()
        assert p.locator(".annual-legend button").count() == 1
        click(".annual-legend button")
        p.locator("#sky-dialog .atlas-dialog-body").evaluate("e=>e.scrollTop=e.scrollHeight")
        click("#astro-panel .astro-controls:last-child button")
        p.locator("#sky-altitude-chart").wait_for()
        assert p.locator("#sky-dialog .atlas-dialog-body").evaluate("e=>e.scrollTop===0")
        click("#tab-annual")
        year.select_option("1990")
        click("#sky-dialog [data-dialog-close]")
        h.poll(p, "!document.querySelector('#sky-dialog').open")
        p.wait_for_timeout(400)
        assert not p.workers and not errors, (p.workers, errors)
        print("offline annual, cancellation, leap day, comparisons, cache passed")
        h.fail = ""
        b.close()
