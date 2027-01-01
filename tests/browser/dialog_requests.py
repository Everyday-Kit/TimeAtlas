"""Control the resource boundary, including stale failures after dismissal."""
import re
import bench as h
from playwright.sync_api import expect, sync_playwright


def check(browser, action):
    ctx = browser.new_context(service_workers="block", viewport=dict(width=390, height=844))
    p = h.page(ctx)
    css = action in ("retry", "stale-error")
    held = []
    pattern = re.compile(r"/assets/tools-.*\.css" if css else r"/assets/meeting-.*\.js")
    p.route(pattern, lambda route: held.append(route), times=1)
    p.goto(h.url)
    p.wait_for_selector(".atlas-card")
    p.click("#meeting-open")
    p.wait_for_selector("link[href*=tools-]", state="attached")
    for _ in range(100):
        if held:
            break
        p.wait_for_timeout(20)
    assert len(held) == 1
    status = p.locator("#storage-status")
    before = status.text_content()
    if action == "repeat":
        p.click("#meeting-open")
    elif action == "switch":
        p.click("#share")
        p.wait_for_selector("#share-dialog[open]")
    elif action != "retry":
        p.click("#settings")
        if action != "keep":
            p.keyboard.press("Escape")
            expect(p.locator("#settings-dialog")).to_be_hidden()
    if css:
        held[0].abort()
    else:
        held[0].continue_()
    if action == "retry":
        expect(status).not_to_have_text(before)
        p.click("#meeting-open")
    if action in ("repeat", "retry"):
        expect(p.locator("#meeting-dialog")).to_be_visible()
    else:
        # Let the released request settle before asserting absence.
        p.wait_for_load_state("networkidle")
        p.wait_for_timeout(500)
        print(browser.version, action, p.locator("dialog[open]").evaluate_all("ds=>ds.map(d=>d.id)"), status.text_content())
        assert p.locator("dialog[open]").count() == int(action in ("keep", "switch"))
        expect(status).to_have_text(before)
        if action in ("close", "stale-error"):
            expect(p.locator("#settings")).to_be_focused()
    ctx.close()


with sync_playwright() as pw:
    failures = []
    for mobile in (False, True):
        b = h.launch(pw, mobile)
        for action in ("close", "keep", "switch", "repeat", "retry", "stale-error"):
            try:
                check(b, action)
            except Exception as e:
                print(b.version, action, e)
                failures.append(e)
        b.close()
    if failures:
        raise ExceptionGroup("Deferred requests", failures)
