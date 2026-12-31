"""Exercise the shared popup through its real hosts, including first offline use."""
import re
from playwright.sync_api import expect, sync_playwright
import bench as h
from picker_helpers import choose, pick_option

with sync_playwright() as pw:
    browser = h.launch(pw, False)
    context = browser.new_context(timezone_id="Asia/Shanghai", reduced_motion="reduce",
                                  viewport={"width": 320, "height": 780})
    page = h.page(context)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(h.url)
    h.ready(page)
    context.set_offline(True)
    page.reload()
    dialog = page.locator("#date-dialog")
    body = page.locator("#date-body")
    hour = body.locator("[data-part=hour]")
    minute = body.locator("[data-part=minute]")
    apply = page.locator("#date-apply")

    def toggle(value):
        period = body.locator(".picker-period")
        if period.get_attribute("data-period") != value:
            period.click()
        expect(period).to_have_attribute("data-period", value)

    def popup(mode, twelve=False):
        expect(body.locator(".atlas-picker")).to_be_visible()
        expect(dialog).to_have_accessible_name(re.compile(r"\S"))
        expect(dialog).to_have_attribute("data-mode", mode)
        expect(page.locator(".picker-inline, .picker-quick, [data-delta]")).to_have_count(0)
        compact = mode == "time"
        for selector in [".atlas-dialog-header", ".atlas-dialog-x", "#date-reset"]:
            assert dialog.locator(selector).is_visible() != compact
        expect(body.locator(".picker-days button")).to_have_count(0 if compact else 42)
        expect(body.locator(".picker-days span")).to_have_count(0 if compact else 7)
        expect(body.locator(".picker-time")).to_have_count(int(mode != "date"))
        expect(body.locator(".picker-period")).to_have_count(1 if twelve and mode != "date" else 0)
        assert not page.evaluate("document.activeElement.matches('input,select')")
        assert dialog.evaluate("""d => [...d.querySelectorAll('.atlas-dialog-body,.atlas-fixed-footer,.picker-time,.picker-unit,button,.picker-period')]
            .every(e => e.scrollWidth <= e.clientWidth + 1)""")
        footer = dialog.locator(".atlas-fixed-footer button:visible")
        boxes = [b.bounding_box() for b in footer.all()]
        assert len(boxes) == (2 if compact else 3)
        assert len({(b["width"], b["height"], b["y"]) for b in boxes}) == 1
        assert boxes[-1]["height"] == 34
        assert dialog.locator(".picker-actions").evaluate("""e => {
            const r=e.getBoundingClientRect(), f=e.parentElement.getBoundingClientRect();
            const style=getComputedStyle(e.parentElement);
            return Math.abs(f.right-r.right-parseFloat(style.paddingRight))<1 &&
                r.width < f.width-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
        }""")
        if compact:
            if not twelve:
                assert 200 <= dialog.bounding_box()["width"] <= 240
            expect(page.locator("#date-close")).to_be_visible()
            for unit in body.locator(".picker-unit").all():
                expect(unit.locator("input")).to_have_attribute("inputmode","numeric")
        if mode != "date":
            assert body.locator(".picker-time").evaluate("""e => {
                const row=e.getBoundingClientRect(), parent=e.parentElement.getBoundingClientRect();
                const units=[...e.querySelectorAll('.picker-unit')].map(u=>u.getBoundingClientRect());
                return row.width < parent.width && Math.abs(row.left-parent.left-(parent.right-row.right))<1 &&
                    Math.abs(units[0].width-units[1].width)<1 &&
                    [...e.querySelectorAll('button')].every(b=>b.getBoundingClientRect().width>=24);
            }""")
        if not compact:
            assert boxes[1]["x"] - boxes[0]["x"] > boxes[2]["x"] - boxes[1]["x"]
            expect(body.locator(".picker-unit button:not(.picker-period)")).to_have_count(4 if mode == "datetime" else 0)

    page.click("#dock-date")
    popup("datetime")
    assert not page.locator("select,datalist,input[list]").count()
    year = year_arrow = body.locator(".picker-year")
    expect(body.locator(".picker-nav input")).to_have_count(0)
    expect(year).to_have_attribute("role", "combobox")
    pick_option(year, "2028")
    expect(page.get_by_role("listbox")).to_have_count(0)
    month = body.locator(".picker-month")
    assert month.bounding_box()["width"] == year.bounding_box()["width"]
    year_arrow.click()
    panel = page.get_by_role("listbox")
    expect(panel).to_be_visible()
    expect(panel.locator('[aria-selected="true"]')).to_be_in_viewport()
    assert panel.evaluate("e=>e.scrollTop>0 && e.offsetHeight<=visualViewport.height*.6+1")
    page.keyboard.press("ArrowDown")
    page.keyboard.press("Escape")
    expect(year_arrow).to_be_focused()
    expect(year).to_have_attribute("value", "2028")
    month.click()
    page.mouse.click(3, 3)
    expect(panel).to_have_count(0)
    expect(dialog).to_be_visible()
    month.press("ArrowDown")
    page.keyboard.press("Home")
    page.keyboard.press("ArrowDown")
    page.keyboard.press("Enter")
    expect(month).to_have_attribute("value", "02")
    body.locator('[data-day="2028-02-29"]').click()
    year_arrow.click()
    page.keyboard.press("ArrowDown")
    page.keyboard.press("Enter")
    expect(body.locator(".picker-days .primary")).to_have_attribute("data-day", "2029-02-28")
    month.click()
    page.keyboard.press("Tab")
    expect(panel).to_have_count(0)
    expect(dialog).to_be_visible()
    choose(page, "2026-12-31T23:59")
    body.locator(".picker-time button").last.click()
    expect(body.locator("[data-day='2027-01-01']")).to_have_attribute("aria-pressed", "true")
    expect(hour).to_have_value("00")
    body.locator(".picker-nav button").last.click()
    expect(body.locator(".picker-days .primary")).to_have_count(0)
    body.locator(".picker-nav button").first.click()
    expect(body.locator(".picker-days .primary")).to_have_text("1")
    body.locator(".picker-days .outside").first.click()
    expect(month).to_have_attribute("value", "12")
    outside = body.locator(".picker-days .outside:not(.primary)").last
    expect(outside).to_have_css("background-color", "rgba(0, 0, 0, 0)")
    year.click()
    expect(panel.locator('[data-value="1899"]')).to_have_count(0)
    page.keyboard.press("Escape")
    page.keyboard.press("Escape")
    expect(page.locator("#dock-date")).to_be_focused()

    # The home clock does not expose reordering; inspect a movable clock.
    page.locator(".atlas-city-details-trigger").nth(1).click()
    order = page.locator(".atlas-position")
    expect(order).to_be_visible()
    expect(order.locator("button")).to_have_count(4)
    expect(order.locator("button svg")).to_have_count(4)
    assert order.evaluate("""e => {
        const title=e.querySelector('h3'), count=e.querySelector('.atlas-position-count');
        const heading=document.querySelector('#profile-dialog .profile-section h3');
        const buttons=[...e.querySelectorAll('button')].map(b=>b.getBoundingClientRect());
        const group=e.querySelector('.atlas-position-actions').getBoundingClientRect();
        return getComputedStyle(title).fontSize===getComputedStyle(heading).fontSize &&
            getComputedStyle(count).fontSize===getComputedStyle(title).fontSize &&
            Number(getComputedStyle(count).fontWeight)===400 &&
            buttons.every(b=>Math.abs(b.width-buttons[0].width)<1 && Math.abs(b.height-buttons[0].height)<1) &&
            Math.abs(group.right-e.getBoundingClientRect().right)<1;
    }""")
    page.click("#profile-cancel")
    page.locator(".atlas-city-details-trigger").first.click()
    page.fill("#profile-note", "draft")
    for field in ["work-start", "work-end", "contact-start", "contact-end"]:
        trigger = page.locator("#" + field)
        original = trigger.get_attribute("value")
        trigger.click()
        popup("time")
        hour.fill("23")
        minute.fill("58")
        expect(trigger).to_have_attribute("value", original)
        page.mouse.click(3, 3)
        expect(trigger).to_be_focused()
        expect(trigger).to_have_attribute("value", original)
        expect(page.locator("#profile-note")).to_have_value("draft")
    page.click("#work-start")
    hour.fill("00")
    minute.fill("01")
    apply.click()
    expect(page.locator("#work-start")).to_have_attribute("value", "00:01")
    page.click("#holidays-tab")
    page.click("#holiday-add")
    page.fill("#holiday-name", "draft")
    for key in ["start", "end"]:
        trigger = page.locator("#holiday-" + key)
        original = trigger.get_attribute("value")
        trigger.click()
        popup("date")
        expect(page.locator("#date-reset")).to_have_text("Today")
        page.click("#date-reset")
        choose(page, "2028-02-29")
        if key == "start":
            page.keyboard.press("Escape")
        else:
            dialog.locator(".atlas-dialog-x").click()
        expect(trigger).to_be_focused()
        expect(trigger).to_have_attribute("value", original)
        expect(page.locator("#holiday-name")).to_have_value("draft")
    page.click("#holiday-start")
    choose(page, "2028-02-29")
    apply.click()
    expect(page.locator("#holiday-end")).to_have_attribute("value", "2028-02-29")
    page.keyboard.press("Escape")
    page.click("#profile-cancel")

    page.click("#meeting-open")
    page.fill("#meeting-name", "draft")
    meeting = page.locator("#meeting-date")
    original = meeting.text_content()
    meeting.click()
    popup("datetime")
    year_arrow.click()
    page.click("#date-apply")
    expect(panel).to_have_count(0)
    expect(dialog).to_be_visible()
    expect(meeting).to_have_text(original)
    minute.fill("65")
    expect(apply).to_be_disabled()
    page.click("#date-reset")
    expect(apply).to_be_enabled()
    page.click("#date-close")
    expect(meeting).to_be_focused()
    expect(meeting).to_have_text(original)
    expect(page.locator("#meeting-name")).to_have_value("draft")
    meeting.click()
    choose(page, "2090-04-05T09:30")
    apply.click()
    expect(meeting).not_to_have_text(original)
    expect(page.locator("#meeting-run")).to_be_enabled()
    page.keyboard.press("Escape")

    page.set_viewport_size({"width": 1280, "height": 780})
    page.click("#duration-open")
    for independent in [False, True]:
        if independent:
            page.click('.duration-tabs button[title="Independent Intervals"]')
        point = page.locator('[id^=duration-point-]').first
        point.click()
        popup("datetime")
        page.click("#date-close")
        expect(point).to_be_focused()
    page.keyboard.press("Escape")

    page.click("#settings")
    page.click('#hour-format input[value="12"] + span')
    page.click("#settings-close")
    # A skipped wall time also needs localized 12-hour alternatives.
    page.locator('[data-city-id="new-york"] .atlas-time').click()
    choose(page, "2026-03-08T02:30")
    expect(body.locator(".picker-unit:last-child > .picker-period:last-child")).to_be_visible()
    toggle("am")
    expect(apply).to_be_disabled()
    alternatives = body.locator(".picker-options button")
    expect(alternatives).to_have_count(2)
    expect(alternatives.first).to_contain_text("01:30 AM")
    expect(alternatives.last).to_contain_text("03:30 AM")
    alternatives.last.click()
    expect(apply).to_be_enabled()
    page.keyboard.press("Escape")
    page.click("#lang")
    page.click("#theme")
    page.set_viewport_size({"width": 320, "height": 780})
    card = page.locator(".atlas-time").first
    card.click()
    popup("datetime", True)
    expect(body.locator(".picker-unit:first-child > .picker-period:first-child")).to_be_visible()
    hour.fill("00")
    expect(apply).to_be_disabled()
    hour.fill("11")
    minute.fill("59")
    toggle("am")
    body.locator(".picker-time button").last.click()
    expect(hour).to_have_value("12")
    expect(minute).to_have_value("00")
    expect(body.locator(".picker-period")).to_have_attribute("data-period","pm")
    apply.click()
    card.click()
    expect(hour).to_have_value("12")
    expect(body.locator(".picker-period")).to_have_attribute("data-period","pm")
    page.keyboard.press("Escape")
    page.locator(".atlas-city-details-trigger").first.click()
    for period, canonical in [("am", "00:09"), ("pm", "12:09")]:
        page.click("#work-end")
        popup("time", True)
        hour.fill("12")
        minute.fill("09")
        toggle(period)
        apply.click()
        expect(page.locator("#work-end")).to_have_attribute("value", canonical)
    page.click("#holidays-tab")
    page.click("#holiday-add")
    page.click("#holiday-end")
    popup("date", True)
    expect(page.locator("#date-reset")).to_have_text("今天")
    assert not errors, errors
    print("Offline picker hosts, draft isolation, focus, clock formats and layouts passed")
    browser.close()
