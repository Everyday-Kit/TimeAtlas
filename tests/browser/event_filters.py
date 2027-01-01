"""Focused astronomy calendar filter, layout, and icon regression."""
from datetime import datetime, timezone
import json
from urllib.parse import quote
from playwright.sync_api import sync_playwright
from picker_helpers import pick_option
import bench as h

reference = int(datetime(2027, 11, 15, 12, tzinfo=timezone.utc).timestamp() * 1000)
link = h.url + "?atlas=" + quote(json.dumps(dict(
    home="london", others=["fixed-utc-p330"], format=24, dst=True, instant=reference
)))

with sync_playwright() as pw:
    browser = h.launch(pw, False)
    ctx = h.context(browser, False, 6)
    p = h.page(ctx)
    errors = []
    p.on("pageerror", lambda error: errors.append(str(error)))
    p.set_viewport_size(dict(width=320, height=820))
    h.load(p, link)
    if p.locator("html").get_attribute("lang") == "zh-CN":
        p.click("#lang")
    for attempt in range(2):
        if attempt:
            p.click("#lang")
            p.click("#theme")
        p.click("#events-open")
        dialog = p.locator("#events-dialog")
        rows = dialog.locator(".event-row")
        year = p.locator("#events-year")
        scope = p.locator("#events-range")
        rows.first.wait_for(timeout=30000)
        assert dialog.locator(".astro-tabs button").count() == 2
        assert dialog.locator("#events-body").evaluate("""e=>{
            const s=getComputedStyle(e);
            return ['Top','Right','Bottom','Left'].every(side=>s['padding'+side]==='14px');
        }""")
        ratings = dialog.locator("#events-rating")
        importance = dialog.locator("#events-importance")
        assert ratings.evaluate("e=>e.value") == "0"
        assert importance.evaluate("e=>e.value") == "notable"
        assert not dialog.locator(".event-row[data-type=phase], .event-row[data-type=season]").count()
        assert rows.count() == dialog.locator(".event-importance").count()
        assert rows.evaluate_all("""els=>els.every(e=>{
            const line=e.querySelector('.event-rating-line'), score=line.querySelector('.event-rating');
            const tag=line.querySelector('.event-importance'), a=score.getBoundingClientRect(),
                b=tag.getBoundingClientRect(), c=line.getBoundingClientRect();
            return Number(tag.dataset.level)>=2 && b.left>=a.right &&
                Math.abs(b.right-c.right)<1 &&
                Math.abs((a.top+a.bottom)-(b.top+b.bottom))<2 &&
                (score.dataset.status!=='pending'||getComputedStyle(score).visibility==='hidden');
        })""")
        pick_option(p.locator("#events-filter"), "phase")
        assert not rows.count()
        assert dialog.locator(".event-empty button").is_visible()
        dialog.locator(".event-empty button").click()
        assert importance.evaluate("e=>e.value") == "all"
        assert p.evaluate("localStorage.getItem('timeatlas-event-importance')") == "all"
        rows.first.wait_for()
        assert rows.count() == dialog.locator(".event-rating").count()
        pick_option(importance, "major")
        assert not rows.count()
        pick_option(importance, "all")
        p.wait_for_function("""()=>[...document.querySelectorAll('.event-rating')].some(e=>e.dataset.stars)""", timeout=30000)
        pick_option(ratings, "5")
        assert dialog.locator(".event-entry:visible .event-rating").evaluate_all("""els=>els.every(e=>
            e.dataset.status==='pending'||Number(e.dataset.stars)>=5)""")
        p.wait_for_function("()=>!document.querySelector('.event-rating-status').textContent", timeout=60000)
        assert dialog.locator(".event-entry:visible .event-rating").evaluate_all("""els=>els.every(e=>Number(e.dataset.stars)>=5)""")
        assert p.evaluate("localStorage.getItem('timeatlas-event-minimum-rating')") == "5"
        pick_option(ratings, "0")
        pick_option(p.locator("#events-filter"), "all")
        assert scope.evaluate("e=>e.value") == "next3"
        assert year.is_disabled()
        assert year.evaluate("e=>e.value") == "2027"
        captions = dialog.locator("#events-body h3").all_text_contents()
        assert any("2027" in s for s in captions), captions
        assert any("2028" in s for s in captions), captions
        ids = rows.evaluate_all("els=>els.map(e=>e.dataset.eventId)")
        assert len(ids) == len(set(ids))
        mode = dialog.locator(".event-group-mode")
        assert mode.locator("input:checked").input_value() == "0"
        assert mode.locator("label").evaluate_all("els=>els.every(e=>e.getBoundingClientRect().height===34)")
        mode.locator("label").nth(1).click()
        groups = dialog.locator(".event-type-group")
        assert groups.count() > 0
        assert sorted(rows.evaluate_all("els=>els.map(e=>e.dataset.eventId)")) == sorted(ids)
        phases = groups.locator("xpath=self::*[@data-group='4']")
        assert phases.count() == 1 and not phases.evaluate("e=>e.open")
        phases.locator("summary").click()
        assert phases.evaluate("e=>e.open")
        mode.locator("label").first.click()
        assert rows.evaluate_all("els=>els.map(e=>e.dataset.eventId)") == ids
        mode.locator("label").nth(1).click()
        assert phases.evaluate("e=>e.open")
        phases.locator("summary").click()
        mode.locator("label").first.click()
        assert rows.count() == dialog.locator(".event-row svg.event-icon").count()
        assert rows.count() == dialog.locator(".event-about").count()
        assert rows.first.evaluate("""e=>{
            const name=e.querySelector('.event-name').getBoundingClientRect();
            const time=e.querySelector('time').getBoundingClientRect();
            return time.top >= name.bottom && Math.abs(time.left-name.left)<1 &&
                getComputedStyle(e.querySelector('time')).textAlign==='start'
        }""")
        about = dialog.locator(".event-about").first
        about.click()
        education = p.locator("#event-education-dialog")
        education.wait_for()
        education.locator("svg[role=img]").wait_for()
        assert education.locator(".atlas-fixed-footer").evaluate("""footer=>{
            const [a,b]=[...footer.children].map(e=>e.getBoundingClientRect())
            const box=footer.getBoundingClientRect()
            return b.left-a.right>=9 && a.left-box.left<16 && box.right-b.right<16 &&
                a.height===34 && b.height===34 && footer.querySelectorAll(".primary svg").length===1 &&
                [...footer.children].every(e=>getComputedStyle(e).fontSize==="13px" &&
                    getComputedStyle(e).fontWeight==="600")
        }""")
        assert education.locator("svg[role=img]").count() == 1
        assert education.locator(".atlas-dialog-body h3").count() == 4
        p.keyboard.press("Escape")
        education.wait_for(state="detached")
        assert about.evaluate("e=>document.activeElement===e")
        assert scope.evaluate("e=>e.value") == "next3"
        assert dialog.is_visible()
        assert p.evaluate("""() => {
            const box = id => document.querySelector('#events-'+id).getBoundingClientRect();
            return Math.abs(box('city').width-box('filter').width)<1 &&
                Math.abs(box('year').width-box('range').width)<1 &&
                Math.abs(box('city').width-box('importance').width)<1 &&
                Math.abs(box('year').width-box('rating').width)<1 &&
                ['year','range','filter','importance','rating'].every(id=>Math.abs(box(id).height-box('city').height)<1) &&
                document.querySelector('#events-body').scrollWidth<=document.querySelector('#events-body').clientWidth+1
        }""")
        pick_option(scope, "all")
        assert year.is_enabled()
        pick_option(year, "2026")
        rows.first.wait_for(timeout=30000)
        pick_option(scope, "upcoming")
        assert year.evaluate("e=>e.value") == "2027"
        rows.first.wait_for(timeout=30000)
        year.click()
        assert p.locator('.drop-panel [data-value="2026"]').get_attribute("aria-disabled") == "true"
        p.keyboard.press("Escape")
        pick_option(scope, "next3")
        rows.first.wait_for(timeout=30000)
        assert year.is_disabled()
        rows.first.click()
        assert dialog.locator(".astro-tabs button").nth(1).get_attribute("aria-pressed") == "true"
        assert importance.is_visible() and not ratings.is_visible()
        p.keyboard.press("Escape")
        dialog.wait_for(state="hidden")
        p.click("#events-open")
        rows.first.wait_for(timeout=30000)
        assert importance.evaluate("e=>e.value") == "all"
        pick_option(importance, "notable")
        p.keyboard.press("Escape")
        dialog.wait_for(state="hidden")
    assert not errors, errors
    ctx.close()
    browser.close()
