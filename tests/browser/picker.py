"""Exercise the shared popup through its real hosts, including first offline use."""
import re
from playwright.sync_api import expect, sync_playwright
import bench as h
from picker_helpers import choose, pick_option

with sync_playwright() as pw:
    browser = h.launch(pw, False)
    context = browser.new_context(timezone_id="Asia/Shanghai", has_touch=True, reduced_motion="reduce",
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

    def check_time(fields, count):
        assert fields.evaluate_all("""(fields,count)=>fields.length===count && fields.every(e=>{
            const r=e.getBoundingClientRect(), colon=e.querySelector('strong').getBoundingClientRect();
            const inputs=[...e.querySelectorAll('input')], period=e.querySelector('button');
            const controls=[...e.querySelectorAll('input,button')].map(n=>n.getBoundingClientRect());
            const mode=e.dataset.timeMode;
            let left=r.left, right=r.right;
            if(period){
                const zh=document.documentElement.lang==='zh-CN';
                const range=document.createRange();
                range.selectNodeContents(period);
                const text=range.getBoundingClientRect(), p=period.getBoundingClientRect();
                const style=getComputedStyle(period);
                if(Math.abs(text.left+text.width/2-p.left-p.width/2)>1 ||
                    style.paddingLeft!==style.paddingRight ||
                    style.paddingLeft!==(mode==='12-full-center'?'6px':'8px') ||
                    style.borderTopWidth!=='0px') return false;
                const edgeMode=mode==='12-time-center'||mode==='12-full-center'||mode==='12-space-between'||
                    (zh?mode==='12-left':mode==='12-right');
                if(edgeMode && Math.abs((zh?p.left-r.left:r.right-p.right)-1)>1) return false;
                if(mode==='12-time-center'){
                    if(zh) left=p.right-1;
                    else right=p.left+1;
                }
            }
            const centered=mode==='24-center'||mode==='12-time-center'||mode==='12-full-center';
            return (!centered || Math.abs(colon.left+colon.width/2-(left+right)/2)<0.6) &&
                inputs.every((n,i)=>n.inputMode==='numeric' && getComputedStyle(n).textAlign===(i?'left':'right')
                    && getComputedStyle(n).borderTopWidth==='0px' && n.scrollWidth<=n.clientWidth+1) &&
                controls.every((b,i)=>b.width>=24 && b.height>=24 && b.left>=r.left && b.right<=r.right &&
                    (!i || controls[i-1].right<=b.left) && (b.right<=colon.left || b.left>=colon.right));
        })""", count), (page.viewport_size, fields.evaluate_all("""es=>es.map(e=>[...e.querySelectorAll('input,button,strong')].map(n=>[n.outerHTML,n.offsetWidth,n.scrollWidth]))"""))

    def single_red_border(controls, count):
        assert controls.evaluate_all(r"""(fields,count)=>fields.length===count && fields.every(e=>{
            const outer=getComputedStyle(e);
            const rgb=outer.borderTopColor.match(/\d+/g).map(Number);
            return rgb[0]>rgb[1] && rgb[0]>rgb[2] && outer.borderWidth==='1px' &&
                outer.outlineStyle==='none' && outer.boxShadow==='none' &&
                [...e.querySelectorAll('button,input,.inline-half')].every(n=>{
                    const style=getComputedStyle(n);
                    return style.borderWidth==='0px' && style.outlineStyle==='none' && style.boxShadow==='none';
                });
        })""", count)

    def check_date_pair():
        pair = page.locator(".holiday-date-pair")
        expect(pair).to_be_visible()
        assert pair.evaluate("""e=>{
            const a=e.querySelector("#holiday-start"), b=e.querySelector("#holiday-end");
            const x=a.getBoundingClientRect(), y=b.getBoundingClientRect();
            return Math.abs(x.top-y.top)<1 && Math.abs(x.width-y.width)<1 &&
                Math.abs(x.height-y.height)<1 && x.right<=y.left &&
                [a,b,e].every(n=>n.scrollWidth<=n.clientWidth+1);
        }""")

    def popup(mode, twelve=False):
        expect(body.locator(".atlas-picker")).to_be_visible()
        expect(dialog).to_have_accessible_name(re.compile(r"\S"))
        expect(dialog).to_have_attribute("data-mode", mode)
        expect(page.locator(".picker-inline, .picker-quick, [data-delta]")).to_have_count(0)
        for selector in [".atlas-dialog-header", ".atlas-dialog-x", "#date-reset"]:
            expect(dialog.locator(selector)).to_be_visible()
        expect(body.locator(".picker-days button")).to_have_count(42)
        expect(body.locator(".picker-days span")).to_have_count(7)
        year_trigger = body.locator(".picker-year")
        year_suffix = "年" if page.locator("html").get_attribute("lang") == "zh-CN" else ""
        expect(year_trigger.locator(".drop-caption")).to_have_text(year_trigger.get_attribute("value") + year_suffix)
        assert body.locator(".picker-days").evaluate("""e=>{
            const outside=e.querySelector("button.outside:not(.primary)");
            const inside=e.querySelector("button:not(.outside):not(.primary)");
            return !outside || !inside || getComputedStyle(outside).color!==getComputedStyle(inside).color;
        }""")
        expect(body.locator(".inline-time")).to_have_count(int(mode != "date"))
        expect(body.locator(".picker-period")).to_have_count(1 if twelve and mode != "date" else 0)
        assert not page.evaluate("document.activeElement.matches('input,select')")
        assert dialog.evaluate("""d => [...d.querySelectorAll('.atlas-dialog-body,.atlas-fixed-footer,.inline-time,.inline-half,button,.picker-period')]
            .every(e => e.scrollWidth <= e.clientWidth + 1)""")
        footer = dialog.locator(".atlas-fixed-footer button:visible")
        boxes = [b.bounding_box() for b in footer.all()]
        assert len(boxes) == 3
        assert len({(b["width"], b["height"], b["y"]) for b in boxes}) == 1
        assert boxes[-1]["height"] == 34
        header = dialog.locator(".atlas-dialog-header")
        for side in ("left", "right", "top", "bottom"):
            expect(body).to_have_css("padding-" + side, "14px")
        expect(header).to_have_css("padding-left", "14px")
        expect(header.locator("h2")).to_have_css("font-size", "18px")
        expect(header.locator("h2")).to_have_css("font-weight", "600")
        assert header.bounding_box()["height"] >= 45
        close_box = header.locator(".atlas-dialog-x").bounding_box()
        assert close_box["width"] == close_box["height"] == 28
        assert dialog.locator(".picker-actions").evaluate("""e => {
            const r=e.getBoundingClientRect(), f=e.parentElement.getBoundingClientRect();
            const style=getComputedStyle(e.parentElement);
            return Math.abs(f.right-r.right-parseFloat(style.paddingRight))<1 &&
                r.width < f.width-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
        }""")
        assert boxes[1]["x"] - boxes[0]["x"] > boxes[2]["x"] - boxes[1]["x"]
        check_time(body.locator(".inline-time"), int(mode == "datetime"))
        row = body.locator(".picker-time-row")
        expect(row).to_have_count(int(mode == "datetime"))
        if mode == "datetime":
            label = "时间" if page.locator("html").get_attribute("lang") == "zh-CN" else "Time"
            expect(row.locator("span")).to_have_text(label)
            expect(row.get_by_role("group", name=label)).to_be_visible()
            editor = row.locator(".inline-time")
            expect(editor).to_have_attribute("data-time-mode", "12-right" if twelve else "24-right")
            expect(editor).to_have_attribute("data-size", "compact")
            assert row.evaluate("""e => {
                const r=e.getBoundingClientRect(), l=e.firstElementChild.getBoundingClientRect(),
                    t=e.lastElementChild.getBoundingClientRect();
                const children=[...e.lastElementChild.querySelectorAll('input,strong,button')].map(n=>n.getBoundingClientRect());
                const expected=2+children.reduce((sum,n)=>sum+n.width,0);
                const digits=[...e.lastElementChild.querySelectorAll('input')];
                const period=e.lastElementChild.querySelector('.picker-period');
                return digits.every(n=>n.getBoundingClientRect().width>=27) &&
                    (!period || getComputedStyle(period).paddingLeft==='8px') &&
                    Math.abs(t.width-expected)<1 && Math.abs(t.right-r.right)<1 &&
                    Math.abs(t.left-l.right-8)<1 &&
                    Math.abs(l.top+l.height/2-t.top-t.height/2)<1;
            }""")
            # All models share the same DOM. Give them spare space to verify real hit targets.
            editor.scroll_into_view_if_needed()
            editor.evaluate("e=>{delete e.dataset.size;e.style.width='220px'}")
            modes = ["12-time-center", "12-full-center", "12-left", "12-right", "12-space-between"] if twelve else ["24-center", "24-left", "24-right"]
            for model in modes:
                editor.evaluate("(e,model)=>e.dataset.timeMode=model", model)
                check_time(editor, 1)
                assert editor.evaluate("""e=>{
                    const r=e.getBoundingClientRect(), y=r.top+r.height/2;
                    const at=x=>document.elementFromPoint(x,y);
                    const h=e.querySelector('[data-part=hour]'), m=e.querySelector('[data-part=minute]');
                    const p=e.querySelector('.picker-period'), zh=e.dataset.periodSide==='start';
                    const mode=e.dataset.timeMode;
                    if(mode==='24-left')return at(r.right-3)===m;
                    if(mode==='24-right')return at(r.left+3)===h;
                    if(mode==='12-left')return zh?at(r.right-3)===m:at(r.right-3)===e;
                    if(mode==='12-right')return zh?at(r.left+3)===e:at(r.left+3)===h;
                    if(mode==='12-space-between'){
                        const b=p.getBoundingClientRect(), c=e.querySelector('strong').getBoundingClientRect();
                        return zh?at(b.right+2)===h&&at(c.left-2)===h:at(b.left-2)===m&&at(c.right+2)===m;
                    }
                    return true;
                }"""), model
            editor.evaluate("(e,mode)=>{e.dataset.timeMode=mode;e.dataset.size='compact';e.style.removeProperty('width')}", "12-right" if twelve else "24-right")
        expect(body.locator(".inline-time button:not(.picker-period)")).to_have_count(0)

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
    hour.focus()
    expect(hour).to_have_css("background-color", "rgba(0, 0, 0, 0)")
    hour.fill("1x")
    minute.fill("abc")
    expect(hour).to_have_value("00")
    expect(minute).to_have_value("00")
    expect(apply).to_be_enabled()
    hour.fill("29")
    minute.fill("750")
    expect(hour).to_have_value("23")
    expect(minute).to_have_value("59")
    expect(body.locator(".picker-error")).to_be_empty()
    expect(body.locator('[aria-invalid=true]')).to_have_count(0)
    expect(apply).to_be_enabled()
    choose(page, "2027-01-01T00:00")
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

    # Exercise the actual profile controls on first offline use.
    cards = page.locator(".atlas-city-details-trigger")
    order = page.locator(".atlas-position")
    count = order.locator(".atlas-position-count")
    save = page.locator("#profile-save")
    start = page.locator("#work-start-hour")
    mins = page.locator("#work-start-minute")
    contact = page.locator("#contact-start")
    until = page.locator("#contact-end")
    all_day = page.locator("#contact-all-day")
    overnight = page.locator("#contact-overnight")
    work_all = page.locator("#work-all-day")
    work_night = page.locator("#work-overnight")
    work_fields = page.locator("#details-panel .inline-time")

    def layout(twelve, chinese):
        cards.nth(1).click()
        expect(order).to_be_visible()
        assert not page.evaluate("document.activeElement.matches('input,textarea')")
        expect(order.locator("button svg")).to_have_count(4)
        expect(page.locator(".inline-time .picker-period")).to_have_count(2 if twelve else 0)
        expect(page.locator("#details-panel .inline-time[data-time-mode='" +
                            ("12-left" if twelve else "24-left") + "']")).to_have_count(2)
        if twelve:
            side = ".inline-half:first-child > button:first-child" if chinese else ".inline-half:last-child > button:last-child"
            expect(page.locator("#work-start " + side)).to_have_text("上午" if chinese else "AM")
            expect(contact).to_contain_text("上午 07:00" if chinese else "07:00 AM")
        else:
            expect(contact).to_contain_text("07:00")
        # Stress two-digit positions even in the short default group.
        count.evaluate("e => e.textContent = '22/22'")
        for width in (320, 360, 390, 430, 768, 1280):
            page.set_viewport_size({"width": width, "height": 780})
            assert order.evaluate("""e => {
                const title=e.querySelector('h3'), count=e.querySelector('.atlas-position-count');
                const heading=document.querySelector('#profile-dialog .profile-section h3');
                const buttons=[...e.querySelectorAll('button')], first=buttons[0].getBoundingClientRect();
                const group=e.querySelector('.atlas-position-actions').getBoundingClientRect();
                const c=count.getBoundingClientRect();
                return getComputedStyle(title).fontSize===getComputedStyle(heading).fontSize &&
                    getComputedStyle(title).fontWeight===getComputedStyle(heading).fontWeight &&
                    title.getBoundingClientRect().left<c.left && c.right<group.left &&
                    Math.abs(c.top+c.height/2-group.top-group.height/2)<1 &&
                    getComputedStyle(count).fontSize===getComputedStyle(title).fontSize &&
                    Number(getComputedStyle(count).fontWeight)===400 &&
                    buttons.every(b=>{
                        const r=b.getBoundingClientRect(), icon=b.firstChild.getBoundingClientRect();
                        return r.width===first.width && r.height===r.width && r.height>=24 &&
                            !b.textContent && b.title && b.title===b.getAttribute('aria-label') &&
                            icon.right<=r.right && icon.left>=r.left;
                    }) && Math.abs(group.right-e.getBoundingClientRect().right)<1;
            }"""), (width, twelve, chinese)
            check_time(page.locator("#details-panel .inline-time"), 2)
            assert page.locator("#details-panel").evaluate("""e => {
                const digits=[...e.querySelectorAll(".inline-time input,.inline-time strong")];
                const values=[...e.querySelectorAll(".atlas-time-pair .drop-caption")];
                const ref=getComputedStyle(digits[0]);
                const same=n=>{const s=getComputedStyle(n);return s.fontSize==="14px" &&
                    s.fontWeight==="400" && s.lineHeight==="17.5px" && s.fontFamily===ref.fontFamily &&
                    s.fontVariantNumeric==="tabular-nums";};
                return values.length===2 && [...digits,...values].every(same) &&
                    [...e.querySelectorAll(".inline-time,.atlas-time-pair .atlas-drop")].every(n=>n.getBoundingClientRect().height===34);
            }"""), (width, twelve, chinese)
        page.set_viewport_size({"width": 320, "height": 780})
        buttons = order.locator("button")
        names = ["置顶","上移","下移","置底"] if chinese else ["Top","Up","Down","Bottom"]
        for button, name in zip(buttons.all(),names):
            expect(button).to_have_accessible_name(name)
        assert [b.is_disabled() for b in buttons.all()] == [True, True, False, False]
        buttons.last.click()
        expect(count).to_have_text("5/5")
        assert [b.is_disabled() for b in buttons.all()] == [False, False, True, True]
        buttons.nth(1).click()
        expect(count).to_have_text("4/5")
        assert all(b.is_enabled() for b in buttons.all())
        buttons.nth(2).tap()
        expect(count).to_have_text("5/5")
        page.click("#profile-cancel")
        cards.nth(1).click()
        expect(count).to_have_text("1/5")
        page.click("#profile-cancel")

    layout(False, False)
    page.click("#lang")
    layout(False, True)
    page.click("#lang")
    cards.nth(1).click()
    original_city = page.locator("#profile-city").inner_text()
    order.locator("button").last.click()
    save.click()
    cards.last.click()
    expect(page.locator("#profile-city")).to_have_text(original_city)
    expect(count).to_have_text("5/5")
    order.locator("button").first.click()
    save.click()
    cards.first.click()
    expect(order).to_be_hidden()
    expect(start).to_have_attribute("inputmode", "numeric")
    start.click()
    assert start.evaluate("e=>e.selectionStart===0 && e.selectionEnd===2")
    expect(start).to_have_css("background-color", "rgba(0, 0, 0, 0)")
    expect(dialog).not_to_be_visible()
    # Simulate a software keyboard that resizes only the visual viewport.
    assert start.evaluate("""input => {
        const v = visualViewport;
        const height = input.getBoundingClientRect().top - 8;
        Object.defineProperty(v, 'height', {configurable:true, value:height});
        v.dispatchEvent(new Event('resize'));
        const r = input.getBoundingClientRect();
        delete v.height;
        return r.bottom <= height && r.top >= input.closest('.atlas-dialog-body').getBoundingClientRect().top;
    }""")
    for value in ["ab", "5?", "中文"]:
        start.fill(value)
        expect(start).to_have_value("00")
        expect(save).to_be_enabled()
    for value in ["", "17"]:
        start.fill(value)
        expect(save).to_be_disabled()
        expect(page.locator("#work-error")).not_to_be_empty()
    single_red_border(work_fields, 2)
    start.fill("0")
    start.press("Tab")
    expect(start).to_have_value("00")
    expect(mins).to_be_focused()
    start.tap()
    page.keyboard.type("24")
    mins.fill("60")
    expect(start).to_have_value("23")
    expect(mins).to_have_value("59")
    expect(page.locator("#work-error")).to_be_empty()
    expect(page.locator(".inline-time [aria-invalid=true]")).to_have_count(0)
    expect(save).to_be_enabled()
    mins.fill("1")
    mins.press("Tab")
    expect(mins).to_have_value("01")
    expect(save).to_be_enabled()
    expect(work_night).to_have_text("Overnight")
    expect(work_night.locator("svg")).to_be_visible()
    work_all.check()
    expect(work_night).to_be_empty()
    expect(contact).to_be_enabled()
    for control in work_fields.locator("input,button").all():
        expect(control).to_be_disabled()
    work_all.uncheck()
    expect(start).to_have_value("23")
    expect(mins).to_have_value("01")
    expect(work_night).to_have_text("Overnight")
    expect(work_fields.locator("[aria-invalid=true]")).to_have_count(0)
    # The dropdown normally disables this option. Also guard an invalid draft.
    until.evaluate("e=>{e.value='420';e.dispatchEvent(new Event('change'))}")
    expect(save).to_be_disabled()
    single_red_border(page.locator("#contact-start,#contact-end"), 2)
    until.evaluate("e=>{e.value='1320';e.dispatchEvent(new Event('change'))}")
    expect(save).to_be_enabled()
    page.fill("#profile-note", "draft")
    for trigger, other in [(contact, "1320"), (until, "420")]:
        trigger.click()
        rows = panel.locator('[role=option]')
        assert rows.evaluate_all("rs=>rs.map(r=>+r.dataset.value)") == list(range(0,1440,30))
        expect(panel.locator('[aria-disabled=true]')).to_have_attribute("data-value", other)
        expect(panel.locator('[aria-selected=true]')).to_be_in_viewport()
        page.keyboard.press("Escape")
        expect(trigger).to_be_focused()
    pick_option(contact, "1410")
    expect(until).to_have_attribute("value", "1320")
    expect(overnight).to_have_text("Overnight")
    expect(overnight.locator("svg")).to_be_visible()
    assert overnight.locator("path").get_attribute("d") == work_night.locator("path").get_attribute("d")
    until.click()
    expect(panel.locator('[aria-disabled=true]')).to_have_attribute("data-value","1410")
    page.keyboard.press("Escape")
    pick_option(until, "30")
    contact.click()
    expect(panel.locator('[aria-disabled=true]')).to_have_attribute("data-value","30")
    page.keyboard.press("Escape")
    all_day.check()
    expect(overnight).to_be_empty()
    for trigger in (contact, until):
        expect(trigger).to_be_disabled()
    all_day.uncheck()
    expect(overnight).to_have_text("Overnight")
    expect(contact).to_have_attribute("value","1410")
    expect(until).to_have_attribute("value","30")
    page.click("#profile-cancel")
    cards.first.click()
    expect(start).to_have_value("09")
    expect(contact).to_have_attribute("value","420")
    expect(page.locator("#profile-note")).to_have_value("")
    page.click("#holidays-tab")
    page.click("#holiday-add")
    page.fill("#holiday-name", "draft")
    check_date_pair()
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
    expect(minute).to_have_value("59")
    minute.fill("")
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
    layout(True, False)
    # A skipped wall time also needs localized 12-hour alternatives.
    page.locator('[data-city-id="new-york"] .atlas-time').click()
    choose(page, "2026-03-08T02:30")
    expect(body.locator(".inline-half:last-child > .picker-period:last-child")).to_be_visible()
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
    expect(body.locator(".inline-half:first-child > .picker-period:first-child")).to_be_visible()
    toggle("pm")
    hour.fill("x")
    expect(hour).to_have_value("12")
    expect(body.locator(".picker-period")).to_have_attribute("data-period", "pm")
    expect(apply).to_be_enabled()
    hour.fill("")
    expect(apply).to_be_disabled()
    single_red_border(body.locator(".inline-time"), 1)
    hour.press("0")
    expect(hour).to_have_value("0")
    hour.press("7")
    expect(hour).to_have_value("07")
    hour.fill("0")
    hour.press("Tab")
    expect(hour).to_have_value("12")
    hour.fill("00")
    expect(hour).to_have_value("12")
    expect(apply).to_be_enabled()
    hour.fill("19")
    minute.fill("00")
    toggle("am")
    body.locator(".picker-period").tap()
    expect(body.locator(".picker-error")).to_be_empty()
    expect(hour).to_have_value("12")
    expect(minute).to_have_value("00")
    expect(body.locator(".picker-period")).to_have_attribute("data-period","pm")
    apply.click()
    card.click()
    expect(hour).to_have_value("12")
    expect(body.locator(".picker-period")).to_have_attribute("data-period","pm")
    page.keyboard.press("Escape")
    layout(True, True)
    cards.first.click()
    start.fill("00")
    expect(start).to_have_value("12")
    expect(save).to_be_enabled()
    expect(page.locator("#work-error")).to_be_empty()
    start.fill("99")
    expect(start).to_have_value("12")
    mins.fill("09")
    page.fill("#work-end-hour", "12")
    page.fill("#work-end-minute", "09")
    period = page.locator("#work-end .picker-period")
    period.click()
    expect(save).to_be_disabled()
    single_red_border(work_fields, 2)
    period.click()
    expect(save).to_be_enabled()
    work_all.check()
    expect(period).to_be_disabled()
    all_day.check()
    save.click()
    saved = page.evaluate("""() => {
        const s=JSON.parse(localStorage.getItem('dwk-time-atlas-v1'));
        return s.profiles[s.home];
    }""")
    assert (saved["start"], saved["end"], saved["contactAllDay"]) == (9,729,True)
    assert saved["workAllDay"]
    page.reload()
    cards.first.click()
    expect(work_all).to_be_checked()
    expect(start).to_be_disabled()
    work_all.uncheck()
    expect(start).to_have_value("12")
    expect(mins).to_have_value("09")
    expect(period).to_have_attribute("data-period","pm")
    expect(all_day).to_be_checked()
    expect(contact).to_be_disabled()
    page.click("#holidays-tab")
    page.click("#holiday-add")
    check_date_pair()
    page.click("#holiday-end")
    popup("date", True)
    expect(page.locator("#date-reset")).to_have_text("今天")
    assert not errors, errors
    print("Offline picker hosts, draft isolation, focus, clock formats and layouts passed")
    browser.close()
