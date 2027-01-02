"""Force regional-only failure, retry and a cold mixed link without a network."""
from playwright.sync_api import sync_playwright
import bench as h
from artwork import pack

url = h.url + "?s=1.CAN-CN0XC-PL24.KB-PL02.OL-PL02.WR-INHYD:thunxc"
expected = [pack[key]["maskPath"] for key in ("CN-TJ","town-Katowice","PL-02","town-Wrocław","in-hyd")]


def check(page):
    page.wait_for_function("()=>document.querySelectorAll('#cards [data-art=ready]').length===6")
    masks = page.locator("#cards mask path[fill=black]")
    assert masks.evaluate_all("paths=>paths.slice(1).map(p=>p.getAttribute('d'))") == expected
    assert page.eval_on_selector_all("#cards mask","items=>new Set(items.map(m=>m.id)).size")==6


with sync_playwright() as pw:
    for webkit in [False,True]:
        browser = h.launch(pw,webkit)
        ctx = h.context(browser,webkit,6)
        page = h.page(ctx)
        h.fail = "regional.json"
        h.load(page,url)
        page.wait_for_function("()=>document.querySelectorAll('[data-art=fallback]').length===5")
        assert page.locator("#cards .atlas-outline").count()==6
        sizes=page.locator("#cards article").evaluate_all("cards=>cards.map(c=>c.offsetHeight)")
        h.fail = ""
        page.evaluate("window.dispatchEvent(new Event('online'))")
        check(page)
        assert page.locator("#cards article").evaluate_all("cards=>cards.map(c=>c.offsetHeight)")==sizes
        h.ready(page)
        page.close()
        if webkit:
            h.fail="TimeAtlas"
        else:
            ctx.set_offline(True)
        page = h.page(ctx)
        assert page.goto(url).from_service_worker
        check(page)
        page.click("#shared-reshare")
        page.locator("#share-kind input[value=image]").check()
        with page.expect_download(timeout=30000) as png:
            page.eval_on_selector("#share-export-png","e=>e.click()")
        assert png.value.path().read_bytes().startswith(b"\x89PNG\r\n\x1a\n")
        # Settings are hidden in shared views. Reopen the same selection
        # as a local group in this disposable offline context.
        page.evaluate("""() => {
          const [home,...others]=[...document.querySelectorAll('#cards article')].map(a=>a.dataset.cityId);
          localStorage.setItem('dwk-time-atlas-v1', JSON.stringify({home,others}));
        }""")
        assert page.goto(h.url).from_service_worker
        check(page)
        page.click("#settings")
        page.eval_on_selector("#city-cards-section","e=>e.open=true")
        page.check("#minimal-cards")
        assert page.locator("#cards .atlas-sky:visible").count()==0
        page.uncheck("#minimal-cards")
        page.click("#settings-close")
        check(page)
        print(browser.version,"regional fallback, retry, offline aliases, minimal and PNG passed")
        h.fail=""
        browser.close()
