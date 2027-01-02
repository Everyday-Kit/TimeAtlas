"""Overview faces remain local, height-stable, and mode-aware."""
import os
import bench as h
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    for webkit in ((False,) if os.getenv("TIMEATLAS_SMOKE_ONLY") else (False, True)):
        browser = h.launch(pw, webkit)
        ctx = h.context(browser, webkit, 6)
        page = h.page(ctx)
        page.emulate_media(reduced_motion="reduce")
        page.set_viewport_size({"width":390,"height":844})
        h.load(page, h.url)
        h.ready(page)
        card = page.locator("#cards > .atlas-card").first
        flip = card.locator(".atlas-flip-button")
        expect(flip).to_be_visible()
        # Select detailed mode regardless of the user's configured default.
        if page.locator("#cards").evaluate("e=>e.classList.contains('atlas-compact')"):
            page.locator("#compact").click()
        height = card.bounding_box()["height"]
        flip.click()
        expect(card.locator(".atlas-card-back")).to_be_visible()
        expect(card.locator(".atlas-back-metrics")).to_be_visible()
        assert abs(card.bounding_box()["height"]-height)<1
        assert card.locator(".atlas-card-top").evaluate("e=>e.inert")
        page.locator("#compact").click()
        expect(card.locator(".atlas-back-metrics")).to_be_hidden()
        expect(card.locator(".atlas-back-holiday")).to_be_visible()
        expect(card.locator(".atlas-back-timeline")).to_be_visible()
        flip.click()
        expect(card.locator(".atlas-card-back")).to_be_hidden()
        assert not card.locator(".atlas-card-top").evaluate("e=>e.inert")
        flip.click()
        page.locator("#settings").click()
        page.locator("#city-cards-section").evaluate("e=>e.open=true")
        page.locator("#minimal-cards").check()
        expect(card.locator(".atlas-flip-button")).to_have_count(0)
        expect(card.locator(".atlas-card-back")).to_have_count(0)
        assert not card.locator(".atlas-card-top").evaluate("e=>e.inert")
        page.locator("#minimal-cards").uncheck()
        page.locator("#settings-close").click()
        expect(flip).to_be_visible()
        ctx.close()
        browser.close()
