"""Focused offline duration and clock-change checks. Run with the project root as argv[1]."""
import bench as h
from picker_helpers import pick_option, choose
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    browser = h.launch(pw, False)
    context = h.context(browser, True, 6)
    page = h.page(context)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    h.load(page, h.url)
    h.ready(page)
    context.set_offline(True)
    page.reload()
    page.emulate_media(reduced_motion="reduce")

    def click(selector):
        page.locator(selector).first.click()

    def action(title):
        page.locator(f'dialog[open] button[title="{title}"]').last.click()

    click(".atlas-time")
    choose(page, "2026-12-30T23:43")
    click("#date-apply")
    pick_option(page.locator("#step"), "120")
    click("#next-step")
    click(".atlas-time")
    expect(page.locator("#date-body .picker-days .primary")).to_have_attribute("data-day","2026-12-31")
    expect(page.locator("#date-body [data-part=hour]")).to_have_value("01")
    expect(page.locator("#date-body [data-part=minute]")).to_have_value("43")
    click("#date-close")
    # Observe the synchronous first frame, before lazy tool modules resolve.
    initial = page.evaluate("""()=>{
      document.querySelector('#duration-open').click();
      const dialog=document.querySelector('#duration-dialog');
      const status=dialog.querySelector('.atlas-dialog-status');
      const body=dialog.querySelector('.atlas-dialog-body');
      if(!status)return null;
      const a=status.getBoundingClientRect(),b=body.getBoundingClientRect();
      return {open:dialog.open,text:status.textContent,width:dialog.getBoundingClientRect().width,
        centered:Math.abs((a.top+a.bottom-b.top-b.bottom)/2)<1 &&
          Math.abs((a.left+a.right-b.left-b.right)/2)<1};
    }""")
    assert initial and initial["open"] and initial["text"] == "Loading…" and initial["centered"]
    assert initial["width"] >= min(320, page.viewport_size["width"]-28)-1
    expect(page.locator(".duration-tabs")).to_have_class("astro-tabs duration-tabs")
    expect(page.locator(".duration-city-trigger svg")).to_have_count(2)
    def saved_drafts():
        return page.evaluate("JSON.parse(localStorage.getItem('time-atlas-duration-v1'))")

    def endpoint():
        state = saved_drafts()
        return state["drafts"][state["mode"]]["blocks"][0][1]

    field = page.locator(".duration-category input").first
    arrow = page.locator(".duration-category .drop-toggle").first
    name = page.locator(".duration-name").first
    h_input = page.locator(".inline-duration input[data-part=hour]").first
    m_input = page.locator(".inline-duration input[data-part=minute]").first
    page.evaluate("""()=>{
      window.writes=0;
      const original=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k==='time-atlas-duration-v1')writes++;
        original.call(this,k,v)
      };
    }""")
    field.click()
    assert field.evaluate("e=>e.selectionEnd===e.value.length && e.selectionStart===0")
    field.fill("Not committed")
    arrow.click()
    options = page.locator(".drop-panel [role=option]")
    expect(options).to_have_count(6)
    expect(options.locator("svg")).to_have_count(6)
    expect(options.first).to_have_attribute("aria-selected", "true")
    assert page.evaluate("writes")==0
    options.nth(1).click()
    assert page.evaluate("writes")==1 and endpoint()["kind"]=="flight"
    expect(field).to_have_value("Flight")
    field.fill("Private")
    field.press("Escape")
    expect(field).to_have_value("Flight")
    field.fill("Private")
    field.press("Enter")
    assert endpoint()["kind"]=="custom" and endpoint()["custom"]=="Private"
    arrow.click()
    expect(page.locator(".drop-panel [aria-selected=true]")).to_have_count(0)
    page.keyboard.press("Escape")
    field.fill(" 航班 ")
    field.press("Enter")
    assert endpoint()["kind"]=="flight" and endpoint()["custom"]==""
    field.fill("  ")
    name.click()
    assert endpoint()["kind"]=="general"
    field.fill("fLiGhT")
    field.press("Enter")
    expect(field).to_have_value("Flight")
    name.fill("a"*170)
    name.press("Enter")
    assert len(saved_drafts()["drafts"][0]["blocks"][0][0]["name"])==160
    name.fill("undo")
    name.press("Escape")
    expect(name).to_have_value("a"*160)
    name.fill("")
    h_input.click()
    h_input.fill("01")
    h_input.press("Tab")
    m_input.press("Enter")
    assert "plus" not in endpoint()
    h_input.fill("3")
    m_input.click()
    assert "plus" not in endpoint()
    m_input.press("Enter")
    assert endpoint()["plus"]==180
    expect(page.locator(".duration-panel")).to_have_count(0)
    expect(page.locator(".duration-total")).to_contain_text("3H00M")
    action("Independent Intervals")
    action("Add Interval")
    click(".duration-city-trigger")
    page.fill("#city-search", "Hong Kong")
    click("#city-results button")
    click("#city-save")
    action("Export")
    text = page.locator("#duration-export-dialog textarea")
    expect(text).not_to_have_value("")
    export = text.input_value()
    assert "Checksum: " in export
    assert __import__("re").search(r"\d{2}-[A-Z][a-z]{2}-\d{4} \d{2}:\d{2}", export)
    expect(page.locator("#duration-dialog")).to_have_attribute("open", "")
    assert "(v1)" in export and "1h00m" in export and "1H00M" not in export
    with page.expect_download() as download:
        action("Download .txt")
    contents = download.value.path().read_bytes()
    assert contents.decode("utf-8") == export
    cipher = page.locator("#duration-export-cipher")
    expect(cipher).not_to_be_checked()
    cancel = page.locator("#duration-export-dialog button[title=Cancel]")
    copy = page.locator("#duration-export-dialog button[title=Copy]")
    assert cancel.bounding_box()["x"] < cipher.bounding_box()["x"] < copy.bounding_box()["x"]
    cipher.check()
    expect(text).to_have_value(__import__("re").compile(r"TAE1\."))
    encrypted = text.input_value()
    assert "Independent Intervals" not in encrypted and "Checksum:" not in encrypted
    with page.expect_download() as encrypted_download:
        action("Download .txt")
    encrypted_bytes = encrypted_download.value.path().read_bytes()
    assert encrypted_bytes.decode("utf-8") == encrypted
    cipher.uncheck()
    expect(text).to_have_value(export)
    action("Cancel")
    action("Import")
    text = page.locator("#duration-import-dialog textarea")
    text.fill(encrypted + "!")
    action("Preview")
    expect(page.locator("#duration-import-dialog [role=status]")).to_contain_text("Cannot decrypt itinerary")
    expect(page.locator("#duration-import-dialog button[title='Replace This Mode']")).to_be_hidden()
    page.locator("#duration-import-dialog input").set_input_files(
        dict(name="encrypted.txt", mimeType="text/plain", buffer=encrypted_bytes)
    )
    expect(text).to_have_value(encrypted)
    action("Preview")
    expect(page.locator("#duration-import-dialog [role=status]")).to_have_text("Checksum Valid")
    action("Replace This Mode")
    expect(page.locator("#duration-import-dialog")).to_have_count(0)
    action("Import")
    text = page.locator("#duration-import-dialog textarea")
    text.fill("malformed")
    action("Preview")
    expect(page.locator("#duration-import-dialog [role=status]")).to_contain_text("Line 1")
    page.locator("#duration-import-dialog input").set_input_files(
        dict(name="trip.txt", mimeType="text/plain", buffer=contents)
    )
    expect(text).to_have_value(export)
    action("Preview")
    integrity = page.locator("#duration-import-dialog .duration-integrity")
    summary = page.locator("#duration-import-dialog .duration-transfer-summary")
    expect(integrity).to_contain_text("Checksum Valid")
    expect(integrity).to_have_attribute("data-integrity", "valid")
    expect(integrity.locator("svg")).to_have_count(1)
    expect(summary).to_contain_text("Independent Intervals")
    expect(summary).not_to_contain_text("Checksum")
    assert summary.bounding_box()["y"] < integrity.bounding_box()["y"]
    valid_color = integrity.evaluate("e=>getComputedStyle(e).color")
    action("Cancel")
    expect(page.locator("#duration-import-dialog")).to_have_count(0)
    for damaged, state, message in (
        (export[:-8], "missing", "No Checksum Provided"),
        (export[:-9].rstrip(": "), "missing", "No Checksum Provided"),
        (export[:-2], "invalid", "Invalid checksum format. Cannot determine whether the text was modified."),
        (export + "AB", "invalid", "Invalid checksum format. Cannot determine whether the text was modified."),
    ):
        action("Import")
        text.fill(damaged)
        action("Preview")
        expect(integrity).to_have_text(message)
        expect(integrity).to_have_attribute("data-integrity", state)
        expect(integrity.locator("svg")).to_have_count(1)
        expect(page.locator("#duration-import-dialog button[title='Replace This Mode']")).to_be_enabled()
        action("Cancel")
    action("Import")
    text.fill(export[:-1] + ("1" if export[-1] == "0" else "0"))
    action("Preview")
    expect(integrity).to_have_text("Text Modified")
    expect(integrity).to_have_attribute("data-integrity", "mismatch")
    expect(integrity.locator("svg")).to_have_count(1)
    assert integrity.evaluate("e=>getComputedStyle(e).color") != valid_color
    expect(summary).to_be_visible()
    action("Replace This Mode")
    expect(page.locator("#duration-import-dialog")).to_have_count(0)
    page.reload()
    click("#duration-open")
    expect(page.locator(".duration-block")).to_have_count(2)
    action("Continuous Timeline")
    expect(page.locator(".duration-total")).to_contain_text("3H00M")
    action("Independent Intervals")
    expect(page.locator(".duration-block")).to_have_count(2)
    reset_dialog = page.locator("#duration-reset-dialog")
    action("Reset")
    expect(reset_dialog).to_be_visible()
    expect(reset_dialog.get_by_role("heading")).to_have_text("Reset Independent Intervals?")
    expect(reset_dialog.locator(".atlas-dialog-body")).to_have_text(
        "This clears the current calculation data without affecting Continuous Timeline."
    )
    expect(page.locator("#duration-dialog")).to_have_attribute("open", "")
    expect(page.locator("#duration-body .duration-panel")).to_have_count(0)
    expect(reset_dialog.locator(".atlas-fixed-footer button")).to_have_count(2)
    page.keyboard.press("Escape")
    expect(reset_dialog).to_have_count(0)
    expect(page.locator("#duration-reset")).to_be_focused()
    expect(page.locator(".duration-block")).to_have_count(2)
    action("Reset")
    reset_dialog.get_by_role("button", name="Cancel", exact=True).click()
    expect(reset_dialog).to_have_count(0)
    expect(page.locator(".duration-block")).to_have_count(2)
    action("Continuous Timeline")
    expect(page.locator(".duration-total")).to_contain_text("3H00M")
    action("Independent Intervals")
    before = saved_drafts()
    action("Reset")
    reset_dialog.get_by_role("button", name="Reset", exact=True).click()
    expect(reset_dialog).to_have_count(0)
    expect(page.locator(".duration-block")).to_have_count(1)
    expect(page.locator(".duration-total")).to_contain_text("1H00M")
    after = saved_drafts()
    assert after["mode"] == 1 and after["drafts"][0] == before["drafts"][0]
    action("Add Interval")
    expect(page.locator(".duration-block")).to_have_count(2)
    action("Continuous Timeline")
    expect(page.locator(".duration-total")).to_contain_text("3H00M")
    before = saved_drafts()
    action("Reset")
    expect(reset_dialog.get_by_role("heading")).to_have_text("Reset Continuous Timeline?")
    expect(reset_dialog.locator(".atlas-dialog-body")).to_have_text(
        "This clears the current calculation data without affecting Independent Intervals."
    )
    reset_dialog.get_by_role("button", name="Reset", exact=True).click()
    expect(reset_dialog).to_have_count(0)
    expect(page.locator(".duration-track")).to_have_count(1)
    expect(page.locator(".duration-total")).to_contain_text("1H00M")
    after = saved_drafts()
    assert after["mode"] == 0 and after["drafts"][1] == before["drafts"][1]
    page.reload()
    click("#duration-open")
    expect(page.locator(".duration-track")).to_have_count(1)
    expect(page.locator(".duration-total")).to_contain_text("1H00M")
    action("Independent Intervals")
    expect(page.locator(".duration-block")).to_have_count(2)
    action("Continuous Timeline")
    page.keyboard.press("Escape")
    click("#daylight-toggle")
    click(".map-changes")
    pick_option(page.locator(".region-picker"), "Europe/London")
    expect(page.locator(".region-info")).to_contain_text("London")
    click(".clock-tools > details:first-child > summary")
    pick_option(page.locator('[aria-label="Region"]'), "group")
    with page.expect_download() as calendar:
        click('button[title="Export .ics"]')
    assert "DTSTART:20260308T070000Z" in calendar.value.path().read_text()
    click(".clock-tools > details:nth-child(2) > summary")
    expect(page.locator(".forecast-strip")).to_have_count(5)
    click(".day-close")
    click(".atlas-city-details-trigger")
    click("#changes-tab")
    expect(page.locator(".forecast-strip")).to_have_count(1)
    page.keyboard.press("Escape")
    click("#lang")
    click("#duration-open")
    action("导出")
    text = page.locator("#duration-export-dialog textarea")
    expect(text).to_have_value(__import__("re").compile("连续时间轴"))
    assert "校验码：" in text.input_value()
    assert __import__("re").search(r"\d{4}年\d{2}月\d{2}日 \d{2}:\d{2}", text.input_value())
    action("取消")
    action("重置")
    expect(reset_dialog.get_by_role("heading")).to_have_text("重置连续时间轴？")
    expect(reset_dialog.locator(".atlas-dialog-body")).to_have_text(
        "将清除当前模式的计算数据，不影响独立时段。"
    )
    reset_dialog.get_by_role("button", name="取消", exact=True).click()
    expect(reset_dialog).to_have_count(0)
    action("独立时段")
    action("重置")
    expect(reset_dialog.get_by_role("heading")).to_have_text("重置独立时段？")
    expect(reset_dialog.locator(".atlas-dialog-body")).to_have_text(
        "将清除当前模式的计算数据，不影响连续时间轴。"
    )
    reset_dialog.get_by_role("button", name="取消", exact=True).click()
    expect(reset_dialog).to_have_count(0)
    expect(page.locator(".duration-block")).to_have_count(2)
    assert not errors, errors
    print("Offline calculator, rollover, map, calendar, group and city forecasts passed")
    browser.close()
