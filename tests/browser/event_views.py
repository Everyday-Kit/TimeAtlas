"""First offline exploration, local preview, responsive charts and teardown."""

import os
from playwright.sync_api import sync_playwright
import bench as h
from picker_helpers import pick_option

with sync_playwright() as pw:
    mobile = bool(os.getenv("WEBKIT"))
    b = h.launch(pw, mobile)
    ctx = h.context(b, mobile, 6)
    p = h.page(ctx)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    h.load(p, h.url)
    h.ready(p)
    assert not p.evaluate(
        "performance.getEntriesByType('resource').some(r=>r.initiatorType==='script'&&r.name.includes('/event-view-'))"
    )
    if mobile:
        h.fail = "TimeAtlas"
    else:
        ctx.set_offline(True)
    p.reload()
    for width in (320, 430, 1280):
        p.set_viewport_size(dict(width=width, height=820))
        if width != 320:
            p.click("#lang")
            p.click("#theme")
        p.click("#events-open")
        p.locator(".event-row").first.wait_for()
        pick_option(p.locator("#events-importance"), "all")
        pick_option(p.locator("#events-range"), "all")
        pick_option(p.locator("#events-year"), "2024")
        pick_option(p.locator("#events-city"), "new-york")
        p.locator(".astro-tabs button").nth(1).click()
        for kind in (
            "solar",
            "lunar",
            "elongation",
            "meteor",
            "opposition",
            "supermoon",
            "conjunction",
        ):
            print(width, kind, flush=True)
            if kind == "conjunction":
                pick_option(p.locator("#events-year"), "2025")
            pick_option(p.locator("#events-filter"), kind)
            view = p.locator(".event-view")
            toggle = p.locator(".observation .atlas-btn[aria-expanded]").last
            toggle.click()
            chart = view.locator("[role=slider]")
            chart.wait_for()
            old = chart.get_attribute("aria-valuenow")
            chart.press("ArrowRight")
            assert int(chart.get_attribute("aria-valuenow")) == int(old) + 60000
            view.locator(".astro-tabs button").nth(1).click()
            assert chart.get_attribute("viewBox") == "0 0 300 300"
            play = view.locator(".view-controls button").first
            play.click()
            p.wait_for_timeout(300)
            play.click()
            assert int(chart.get_attribute("aria-valuenow")) > int(old) + 60000
            assert p.eval_on_selector(
                "#events-body", "e=>e.scrollWidth<=e.clientWidth+1"
            )
            if kind in ("solar", "lunar", "supermoon", "elongation", "conjunction"):
                view.locator(".astro-tabs button").nth(2).click()
                view.locator("svg[role=img] circle").first.wait_for()
                assert view.locator(".view-output").inner_text()
                if kind in ("solar", "lunar"):
                    view.locator(".view-controls button").filter(
                        has_text="C1" if kind == "solar" else "P1"
                    ).first.click()
                    play.click()
                    p.wait_for_timeout(300)
                    play.click()
                    assert view.locator("svg[role=img] circle").count() >= 2
                assert p.eval_on_selector(
                    "#events-body", "e=>e.scrollWidth<=e.clientWidth+1"
                )
            if kind in ("elongation", "opposition", "meteor", "conjunction"):
                if kind != "meteor":
                    view.locator(".astro-tabs button").nth(-2).click()
                    assert view.locator("svg[role=img] circle").count() >= 3
                view.locator(".astro-tabs button").last.click()
                canvas = view.locator("canvas[data-drawn]")
                canvas.wait_for()
                old = canvas.get_attribute("data-drawn")
                view.locator("input[type=range]").press("ArrowLeft")
                view.locator(f'canvas[data-drawn="{int(old)-60000}"]').wait_for()
                canvas.press("+")
                canvas.press("ArrowRight")
                canvas.press("Home")
                canvas.wait_for()
            toggle.click()
            assert not chart.count()
        pick_option(p.locator("#events-filter"), "season")
        toggle.click()
        view.locator("canvas[data-drawn]").wait_for()
        view.locator(".map-tools button").first.click()
        assert p.eval_on_selector("#events-body", "e=>e.scrollWidth<=e.clientWidth+1")
        p.keyboard.press("Escape")
        p.wait_for_timeout(100)
        assert not p.workers and not errors, errors
    b.close()
