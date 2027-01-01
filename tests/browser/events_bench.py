"""Measure offline worker request-to-response times and completed year reuse."""

import bench as h
from picker_helpers import pick_option
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = h.launch(pw, False)
    c = h.context(b, False, 6)
    p = h.page(c)
    h.load(p, h.url)
    h.ready(p)
    p.close()
    c.set_offline(True)
    p = h.page(c)
    assert p.goto(h.url).from_service_worker
    p.evaluate("""() => {
        const Original = window.Worker
        window.jobs = []
        window.Worker = class extends Original {
            constructor(url) {
                super(url)
                this.addEventListener('message', () => jobs.push([
                    url.split('/').pop(), Math.round(performance.now() - this.start)
                ]))
            }
            postMessage(...args) {
                this.start = performance.now()
                super.postMessage(...args)
            }
        }
    }""")

    def load_year(year):
        pick_option(p.locator("#events-year"), str(year))
        p.locator(".event-row").first.wait_for()

    p.click("#events-open")
    p.locator(".event-row").first.wait_for()
    home_year = int(p.locator("#events-year").evaluate("e=>e.value"))
    pick_option(p.locator("#events-range"), "all")
    load_year(2024)
    p.locator(".astro-tabs button").nth(1).click()
    pick_option(p.locator("#events-filter"), "solar")
    canvas = p.locator("#events-dialog canvas[data-drawn]")
    canvas.wait_for()
    for i in range(6):
        revision = canvas.get_attribute("data-drawn")
        canvas.press("+" if i < 2 else "ArrowLeft")
        h.poll(
            p,
            f'document.querySelector("#events-dialog canvas").dataset.drawn!=="{revision}"',
        )
    print("Worker responses (ms)", p.evaluate("jobs"))
    p.keyboard.press("Escape")

    def count():
        return p.evaluate(
            "jobs.filter(([name]) => name.startsWith('events-worker-')).length"
        )

    before = count()
    p.click("#events-open")
    p.locator(".event-row").first.wait_for()
    assert count() == before
    pick_option(p.locator("#events-range"), "all")
    for year in [y for y in range(1990, 1998) if y != home_year][:6]:
        load_year(year)
    assert count() == before + 6
    load_year(home_year)
    assert count() == before + 7
    p.keyboard.press("Escape")
    print("Reopen hit, eviction after six other years, workers left", len(p.workers))
    assert not p.workers
    b.close()
