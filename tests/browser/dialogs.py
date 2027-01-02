"""Real offline hosts, bilingual chrome and nested modal lifetimes in both engines."""
import json
import re
import bench as h
from playwright.sync_api import expect, sync_playwright

GEOMETRY = """d => {
  const direct = name => d.querySelector(':scope > .atlas-dialog-'+name);
  const header = direct('header'), body = direct('body'), title = header.querySelector('h2'),
    close = header.querySelector('button'), footer = d.querySelector(':scope > .atlas-fixed-footer');
  const rect = e => e.getBoundingClientRect();
  const css = e => getComputedStyle(e);
  const errors = [];
  const check = (value,name) => {if(!value)errors.push(name)};
  const fits = e => e.scrollWidth <= e.clientWidth + 1;
  const old = document.documentElement.dataset.theme;
  for(const theme of ['light','dark']){
    document.documentElement.dataset.theme=theme;
    check(d.matches(':modal') && d.getAttribute('aria-labelledby')===title.id && title.innerText.trim(), 'name');
    check(rect(d).width>=Math.min(320,innerWidth-28)-1 && rect(d).left>=0 && rect(d).right<=innerWidth+1,'width');
    check(rect(d).top>=-1 && rect(d).bottom<=innerHeight+1,'height');
    check(rect(header).height>=45 && css(header).padding==='8px 8px 8px 14px' && css(header).gap==='8px','header');
    check(css(title).fontSize==='18px' && css(title).fontWeight==='600' && fits(title),'title');
    if(close)check(rect(close).height===28 && rect(close).width===28 && close.ariaLabel===(document.documentElement.lang==='zh-CN'?'关闭':'Close'),'close');
    check(css(body).padding==='14px' && rect(body).height>0 && fits(body),'body '+body.clientWidth+'/'+body.scrollWidth);
    check(fits(d) && fits(header),'overflow');
    // Share actions and the education footer center the icon/label as one unit.
    const centered = d.querySelectorAll(
      '.atlas-share-actions .atlas-btn, .atlas-fixed-footer .atlas-btn, ' +
      '.observation .atlas-btn, .duration-icon-button, .atlas-meeting-quick .atlas-btn');
    for(const b of centered){
      const style=css(b);
      check(style.justifyContent==='center' && style.alignItems==='center' &&
        style.textAlign==='center','centered action '+(b.id||b.textContent));
      if(rect(b).height)check(fits(b),'action overflow '+b.id);
    }
    // Measure actual visible content, not merely the shell's declared padding.
    // Ignore centered loading placeholders and empty/hidden nodes.
    const originalScroll = body.scrollTop;
    body.scrollTop = 0;
    const visible = e => rect(e).height > 0 && rect(e).width > 0 &&
      css(e).visibility !== 'hidden' && css(e).position !== 'absolute';
    const content = [...body.children].filter(visible);
    const first = content[0], last = content[content.length-1];
    const atStart = (e, label) => {
      if(e && visible(e))check(Math.abs(rect(e).top-rect(body).top-14)<1.5,
        label+' top '+(rect(e).top-rect(body).top));
    };
    if(first && !first.matches('.atlas-dialog-status')) {
      atStart(first,'first content');
      check(parseFloat(css(first).marginBlockStart)===0,'first margin');
      if(last)check(parseFloat(css(last).marginBlockEnd)===0,'last margin');
      if(d.id==='settings-dialog'){
        for(const field of body.querySelectorAll('.atlas-clock-settings-pair > fieldset')){
          check(parseFloat(css(field).marginBlockStart)===0,'paired field start');
          atStart(field,'paired field');
        }
      }
      if(d.id==='city-dialog'){
        const field=body.querySelector('#city-manual > .field');
        if(field && visible(field)){
          check(parseFloat(css(field).marginBlockStart)===0,'city search margin');
          if(first.id==='city-manual')atStart(field,'city search');
        }
      }
      if(d.id==='profile-dialog'){
        const tabs=body.querySelector(':scope > .calendar-tabs');
        check(!!tabs && first===tabs,'profile tabs belong to body');
        if(tabs){
          check(Math.abs(rect(tabs).left-rect(body).left-14)<1.5,'profile tab inset');
          for(const panel of body.querySelectorAll(':scope > [role=tabpanel]:not([hidden])')){
            const child=panel.firstElementChild;
            check(Math.abs(rect(panel).top-rect(tabs).bottom-14)<1.5,'profile tab gap');
            check(Math.abs(rect(child).top-rect(panel).top)<1.5,'profile panel first content');
          }
        }
      }
      if(d.id==='holiday-edit-dialog'){
        const fields=body.querySelector('.holiday-edit-fields');
        check(css(fields).paddingBlockStart==='0px' && css(fields).paddingBlockEnd==='0px','editor wrapper inset');
        atStart(fields.firstElementChild,'editor first field');
      }
    }
    body.scrollTop = originalScroll;
    if(footer && rect(footer).height){
      check(css(footer).padding==='8px' && css(footer).gap==='8px' && fits(footer),'footer');
      check(Math.abs(rect(d).bottom-1-rect(footer).bottom)<2,'bottom');
      for(const b of footer.querySelectorAll('button')){
        if(!rect(b).height)continue;
        check(rect(b).height>=34 && css(b).fontSize==='13px' && css(b).fontWeight==='600' &&
          css(b).padding==='4px' && fits(b),'button '+b.id);
      }
    }
    const y=rect(header).top, bottom=footer&&rect(footer).top, saved=body.scrollTop;
    const tabs=d.id==='profile-dialog' && body.querySelector(':scope > .calendar-tabs');
    const tabsY=tabs && rect(tabs).top;
    body.scrollTop=body.scrollHeight;
    check(rect(header).top===y && (!footer || rect(footer).top===bottom),'scroll');
    if(tabs && body.scrollTop!==saved)
      check(Math.abs(rect(tabs).top-tabsY+body.scrollTop-saved)<1.5,'profile tabs scroll with body');
    body.scrollTop=saved;
  }
  if(old===undefined)delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme=old;
  return [...new Set(errors)];
}"""


def exercise(browser, mobile):
    context = h.context(browser, mobile, 6)
    p = h.page(context)
    problems = []
    p.on("pageerror", lambda error: problems.append(str(error)))
    p.emulate_media(reduced_motion="reduce")
    h.load(p, h.url)
    h.ready(p)
    # WebKit automation can fail a navigation before dispatching it to the
    # worker in offline mode. Reject all origin resources as in bench.py.
    if mobile:
        h.fail = "TimeAtlas"
    else:
        context.set_offline(True)
    p.reload()
    p.wait_for_selector(".atlas-card")
    assert not p.locator("#profile-dialog").count()
    results = set()

    def click(selector):
        p.locator(selector).first.evaluate("e=>e.click()")

    def check(name, trigger=None, ready=None):
        if trigger:
            click(trigger)
        d = p.locator("#" + name + "-dialog")
        d.wait_for()
        if ready:
            p.locator(ready).first.wait_for(timeout=30000)
        expect(d).to_have_accessible_name(re.compile(r"\S"))
        for width in [320, 360, 390, 430, 768, 1280]:
            p.set_viewport_size(dict(width=width, height=390 if width == 360 else 810))
            failures = d.evaluate(GEOMETRY)
            if failures:
                print(name, width, failures)
                problems.append((name, lang, width, failures))
            results.add((name, lang, width))
        return d

    def escape(name):
        p.keyboard.press("Escape")
        p.locator("#" + name + "-dialog").wait_for(state="hidden")

    for lang in ["en", "zh-CN"]:
        if p.locator("html").get_attribute("lang") != lang:
            click("#lang")
        date = check("date", "#dock-date", ".atlas-picker")
        p.set_viewport_size(dict(width=320, height=490))
        # Stress unbroken translations without changing real copy.
        date.evaluate("""d=>{
            d.querySelector('h2').textContent='Astronomy'.repeat(6);
            d.querySelector('#date-reset').textContent='Today'.repeat(10);
        }""")
        assert not date.evaluate(GEOMETRY)
        escape("date")
        check("settings", "#settings")
        check("reset", "#reset-cities")
        p.mouse.click(3, 3)
        assert p.locator("#reset-dialog").is_visible()
        escape("reset")
        data = p.evaluate("""() => {
          const {groups,activeGroup}=JSON.parse(localStorage['dwk-time-atlas-v1']);
          return {app:'TimeAtlas',schemaVersion:2,groups,activeGroup};
        }""")
        expect(p.locator("#backup-file")).to_be_enabled()
        p.set_input_files("#backup-file", dict(name="sample.json",mimeType="application/json",
                                               buffer=json.dumps(data).encode()))
        check("backup")
        escape("backup")
        escape("settings")
        for name, trigger, ready in [
            ("group", "#group-manage", None), ("city", "#add", "#city-results .city-option"),
            ("duration", "#duration-open", ".duration-tabs"),
            ("meeting", "#meeting-open", None), ("share", "#share", None),
            ("sky", ".atlas-sky-details", "#tab-path"),
        ]:
            check(name, trigger, ready)
            escape(name)
        check("events", "#events-open", ".event-about")
        check("event-education", ".event-about", ".event-education-figure")
        escape("event-education")
        escape("events")
        check("profile", "[data-city-id=london] .atlas-city-details-trigger")
        p.fill("#profile-note", "keep draft")
        click("#profile-change")
        p.locator("#city-dialog").wait_for()
        escape("city")
        expect(p.locator("#profile-change")).to_be_focused()
        click("#profile-delete")
        check("remove")
        escape("remove")
        expect(p.locator("#profile-delete")).to_be_focused()
        expect(p.locator("#profile-note")).to_have_value("keep draft")
        click("#changes-tab")
        assert not p.locator("#profile-dialog").evaluate(GEOMETRY)
        click("#holidays-tab")
        assert not p.locator("#profile-dialog").evaluate(GEOMETRY)
        check("holiday-edit", "#holiday-add")
        p.set_viewport_size(dict(width=320, height=360))
        p.click("#holiday-apply")
        alert = p.locator("#holiday-edit-dialog [role=alert]")
        expect(alert).to_have_text(re.compile(r"\S"))
        theme = p.locator("html").get_attribute("data-theme")
        for mode, color in [("light", "rgb(188, 40, 54)"), ("dark", "rgb(255, 146, 157)")]:
            p.evaluate("t=>document.documentElement.dataset.theme=t", mode)
            expect(alert).to_have_css("color", color)
        p.evaluate("t=>t ? document.documentElement.dataset.theme=t : delete document.documentElement.dataset.theme", theme)
        p.fill("#holiday-name", "keep draft")
        start = p.locator("#holiday-start")
        start.click()
        p.wait_for_selector("#date-dialog .atlas-picker")
        assert p.locator("dialog[open]").count() == 3
        assert p.evaluate("document.activeElement.id==='date-title'")
        # An inside press dragged onto the backdrop is not a dismissal.
        p.locator("#date-title").hover()
        p.mouse.down()
        p.mouse.move(3, 3)
        p.mouse.up()
        assert p.locator("#date-dialog").is_visible()
        p.mouse.click(3, 3)
        p.locator("#date-dialog").wait_for(state="hidden")
        expect(start).to_be_focused()
        expect(p.locator("#holiday-name")).to_have_value("keep draft")
        assert p.locator("html.atlas-modal-open").count()
        scroll = p.locator("#holiday-edit-dialog .atlas-dialog-body")
        # Take the measurement and open atomically. Force scroll drift while
        # inert so a passing test requires actual restoration on both engines.
        offset = scroll.evaluate("""e=>{
          e.scrollTop=18;
          const offset=e.scrollTop;
          e.querySelector('#holiday-start').click();
          e.scrollTop=0;
          return offset;
        }""")
        assert offset == 18
        escape("date")
        restored = scroll.evaluate("e=>e.scrollTop")
        assert restored == offset, (offset, restored)
        escape("holiday-edit")
        expect(p.locator("#holiday-add")).to_be_focused()
        click("#holiday-add")
        click("#holiday-start")
        p.locator("#profile-dialog").evaluate("d=>d.close()")
        expect(p.locator("dialog[open],html.atlas-modal-open,#holiday-edit-dialog")).to_have_count(0)
        # Simulate an already granted location change without actual device access.
        p.evaluate("""() => {
          const key='dwk-time-atlas-v1', state=JSON.parse(localStorage[key]);
          state.homeMode=state.groups.find(g=>g.id===state.activeGroup).config.homeMode='location';
          localStorage[key]=JSON.stringify(state);
          localStorage.removeItem(key+'-location-anchor-'+state.activeGroup);
        }""")
        p.add_init_script("""Object.defineProperty(navigator,'permissions',{configurable:true,
          value:{query:async()=>({state:'granted'})}});
          Object.defineProperty(navigator,'geolocation',{configurable:true,
          value:{getCurrentPosition:ok=>ok({coords:{latitude:0,longitude:0}})}});""")
        p.reload()
        check("location-review")
        p.mouse.click(3, 3)
        assert p.locator("#location-review-dialog").is_visible()
        escape("location-review")
        print(browser.version, lang, "checked", len(results)*2, problems[:5], flush=True)
    assert len(results) == 16*2*6
    assert not problems, problems


failures = []
with sync_playwright() as pw:
    for mobile in [False, True]:
        engine = "WebKit" if mobile else "Chromium"
        try:
            browser = h.launch(pw, mobile)
            try:
                exercise(browser, mobile)
            finally:
                browser.close()
        except Exception as error:
            print("FAIL", engine, error)
            failures.append(error)
        else:
            print("PASS", engine)
        finally:
            h.fail = ""
if failures:
    raise ExceptionGroup("Dialog regression", failures)
