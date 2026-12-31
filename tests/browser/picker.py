"""Focused tests of the released components and host transactions, after caching."""
from playwright.sync_api import expect, sync_playwright
import bench as h
from picker_helpers import choose

with sync_playwright() as pw:
    browser = h.launch(pw, False)
    context = h.context(browser, False, 6)
    page = h.page(context)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    h.load(page, h.url)
    h.ready(page)
    context.set_offline(True)
    page.emulate_media(reduced_motion="reduce")
    page.click("#dock-date")
    body = page.locator("#date-body")
    expect(body.locator(".picker-days button")).to_have_count(42)
    expect(body.locator(".picker-days span")).to_have_count(7)
    choose(page, "2026-12-31T23:59")
    body.locator(".picker-time button").last.click()
    expect(body.locator("[data-day='2027-01-01']")).to_have_attribute("aria-pressed","true")
    body.locator(".picker-nav button").last.click()
    expect(body.locator(".picker-days .primary")).to_have_count(0)
    body.locator(".picker-nav button").first.click()
    expect(body.locator(".picker-days .primary")).to_have_text("1")
    body.locator(".picker-days .outside").first.click()
    expect(body.locator(".picker-nav > select")).to_have_value("12")
    body.locator("[data-part=year]").fill("1899")
    expect(page.locator("#date-apply")).to_be_disabled()
    page.keyboard.press("Escape")
    expect(page.locator("#dock-date")).to_be_focused()

    # Use the actual versioned bundles to exercise combinations without dedicated host screens.
    page.evaluate(r"""async () => {
      const paths = performance.getEntriesByType('resource')
        .map(r=>r.name).filter(url=>/picker-.*\.js\?/.test(url));
      const api = Object.assign({}, ...await Promise.all(paths.map(path=>import(path))));
      const zone = api.projection({zone:'America/New_York'},true);
      const cases = [
        {mode:'date',value:'2027-01-31',today:()=> '2028-02-29'},
        {mode:'time',value:'14:30',now:()=> '03:09'},
        {mode:'datetime',value:'2026-11-01T01:30',zone,at:1793514600000}
      ];
      const form = document.createElement('form');
      document.body.prepend(form);
      const events=[], commits=[];
      form.onsubmit=e=>{e.preventDefault();events.push('submit')};
      form.onkeydown=e=>events.push(e.key);
      const inline = cases.map((source,i)=>{
        const panel=document.createElement('div'); panel.id='inline-'+i;form.append(panel);
        return api.inline(panel,source,'Test '+i,()=>events.push(i))
      });
      window.fixture={inline,form,events,commits,open(i){
        const d=document.querySelector('#date-dialog');
        document.querySelector('#date-title').textContent='';
        const dispose=api.modal(document.querySelector('#date-body'),cases[i],v=>commits.push(v));
        d.addEventListener('close',dispose,{once:true});d.showModal()
      }};
    }""")
    assert page.evaluate("fixture.inline[2].read().at") == 1793514600000
    for i, actions in enumerate([[-12,-6,-1,1,6,12],[-60,-30,-15,15,30,60],[-60,-30,-15,15,30,60]]):
        page.evaluate("i=>fixture.open(i)", i)
        assert body.locator("[data-delta]").evaluate_all("bs=>bs.map(b=>+b.dataset.delta)") == actions
        assert body.locator(".picker-calendar").count() == (i != 1)
        assert body.locator(".picker-time").count() == (i != 0)
        body.locator("[data-delta]").last.click()
        if i == 0:
            page.click("#date-close")
        elif i == 1:
            page.click("#date-dialog .atlas-dialog-x")
        else:
            page.keyboard.press("Escape")
        expect(page.locator("#date-dialog")).to_be_hidden()
        assert page.evaluate("fixture.commits.length") == 0
    page.evaluate("fixture.open(1)")
    body.locator("[data-part=minute]").press("Enter")
    assert page.evaluate("fixture.commits") == [{"mode":"time","time":"14:30"}]
    assert page.locator("form .atlas-fixed-footer,form dialog").count() == 0
    page.click('#inline-0 [data-delta="1"]')
    assert page.evaluate("fixture.inline[0].read().date") == "2027-02-28"
    page.click("#inline-0 .picker-reset")
    assert page.evaluate("fixture.inline[0].read().date") == "2028-02-29"
    page.click('#inline-1 [data-delta="30"]')
    page.click('#inline-1 [data-delta="-15"]')
    assert page.evaluate("fixture.inline[1].read().time") == "14:45"
    hour = page.locator("#inline-1 [data-part=hour]")
    hour.fill("24")
    expect(page.locator("#inline-1 [data-delta]").first).to_be_disabled()
    assert not page.evaluate("fixture.form.checkValidity()")
    hour.press("Escape")
    hour.press("Enter")
    assert page.evaluate("fixture.events.slice(-2)") == ["Escape","Enter"]
    page.click("#inline-1 .picker-reset")
    assert page.evaluate("fixture.form.checkValidity()")
    choose(page, "2026-03-08T02:30","#inline-2")
    assert not page.evaluate("fixture.form.checkValidity()")
    page.locator("#inline-2 .picker-options button").last.click()
    assert page.evaluate("fixture.form.checkValidity()")
    assert page.evaluate("fixture.inline[1].read().time") == "03:09"
    assert not page.evaluate("fixture.events.includes('submit')")
    plus = page.locator("#inline-1 .picker-time button").last
    plus.hover()
    page.mouse.down()
    h.poll(page, "fixture.inline[1].read().time !== '03:09'")
    plus.dispatch_event("pointercancel")
    stopped = page.evaluate("fixture.inline[1].read().time")
    page.wait_for_timeout(260)
    page.mouse.up()
    assert page.evaluate("fixture.inline[1].read().time") == stopped
    page.evaluate("fixture.inline.forEach(p=>p.dispose());fixture.form.remove()")

    page.locator(".atlas-city-details-trigger").first.click()
    page.click("#work-start")
    start = page.locator("#work-start-panel [data-part=hour]")
    initial = start.input_value()
    start.fill("25")
    expect(page.locator("#profile-save")).to_be_disabled()
    start.fill("23")
    expect(page.locator("#profile-save")).to_be_enabled()
    page.click("#profile-cancel")
    page.locator(".atlas-city-details-trigger").first.click()
    page.click("#work-start")
    expect(start).to_have_value(initial)
    page.click("#profile-cancel")
    page.click("#meeting-open")
    page.click("#meeting-date")
    page.fill("#meeting-date-panel [data-part=minute]","65")
    expect(page.locator("#meeting-run")).to_be_disabled()
    page.click("#meeting-date-panel .picker-reset")
    expect(page.locator("#meeting-run")).to_be_enabled()
    page.keyboard.press("Escape")
    page.click("#duration-open")
    point = page.locator('[id^=duration-point-]').first
    point.click()
    page.click("#date-close")
    expect(point).to_be_focused()
    page.keyboard.press("Escape")
    page.click("#lang")
    page.emulate_media(color_scheme="dark")
    page.click("#dock-date")
    for width in [320,390,430,1280]:
        page.set_viewport_size({"width":width,"height":780})
        assert body.locator(".picker-quick").evaluate("""row=>{
          const b=[...row.children];
          return b.length===6 && row.scrollWidth<=row.clientWidth &&
            b.every(x=>x.offsetTop===b[0].offsetTop && x.clientWidth>=x.scrollWidth)
        }""")
    assert not errors, errors
    print("Picker presentations, offline hosts, invalid input, focus, press and layout passed")
    browser.close()
