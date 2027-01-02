"""Overview faces remain local, height-stable, and mode-aware."""
import os
import bench as h
from playwright.sync_api import expect, sync_playwright

from urllib.parse import quote
import json
import re

# Preserve the full date and countdown even if the city and private name
# have to ellipsize. Check the actual boxes, including the return hit area.
layout = """a => {
  const q = s=>a.querySelector(s), box=e=>e.getBoundingClientRect();
  const panel=q('.atlas-card-back'), flip=box(q('.atlas-flip-button'));
  const names='.atlas-back-heading span,.atlas-back-ticks,.atlas-back-holiday,.atlas-back-legend,.atlas-back-metrics strong';
  const bad=[panel,...a.querySelectorAll(names)].filter(e=>e.scrollWidth>e.clientWidth+1 ||
    e.scrollHeight>e.clientHeight+1).map(e=>[e.className,e.textContent,e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]);
  for(const name of ['.atlas-back-axis','.atlas-back-ticks','.atlas-back-legend']){
    const r=box(q(name));
    if (r.right>flip.left && r.bottom>flip.top) bad.push(name);
  }
  if(Math.abs(flip.width-24)>0.5 || Math.abs(flip.height-24)>0.5 || Math.abs(box(panel).height-a.clientHeight)>1) bad.push('geometry');
  const frontStyle=getComputedStyle(a), backStyle=getComputedStyle(panel);
  if(Math.abs(box(q('.atlas-flip-button svg')).right-box(q('.atlas-back-heading span')).right)>1) bad.push('flip alignment');
  if(q('.atlas-flip-button svg rect')) bad.push('icon frame');
  const icon=box(q('.atlas-flip-button svg'));
  const home=q('.atlas-home-icon');
  const size=a.closest('.atlas-compact')?13:14;
  if(Math.abs(icon.width-size)>0.5 || Math.abs(icon.height-size)>0.5 ||
    (home && Math.abs(parseFloat(getComputedStyle(home).width)-(size+3))>0.5)) bad.push('icon size');
  if(Math.abs(parseFloat(getComputedStyle(q('.atlas-flip-button svg')).opacity)-0.8)>0.01) bad.push('icon opacity');
  const holidayName=box(q('.atlas-back-holiday strong')), holidayDate=box(q('.atlas-back-holiday span'));
  if(holidayDate.left-holidayName.right>7) bad.push('holiday gap');
  const compact=a.closest('.atlas-compact');
  const remaining=q('.atlas-back-compact-light');
  if(compact && (getComputedStyle(remaining).display==='none' ||
    remaining.querySelector('strong').textContent!==q('.atlas-back-metrics div:last-child strong').textContent ||
    Math.abs(box(remaining).right-box(q('.atlas-back-heading span')).right)>1)) bad.push('compact daylight');
  if(!compact && getComputedStyle(remaining).display!=='none') bad.push('duplicate daylight');
  for(const side of ['Top','Right','Bottom','Left']){
    if(frontStyle['padding'+side]!==backStyle['padding'+side]) bad.push('padding'+side);
  }
  return bad;
}"""


def fixed_matrix(page):
    page.evaluate("""()=>{
      const key='dwk-time-atlas-v1', s=JSON.parse(localStorage[key]);
      Object.assign(s.groups[0].config,{home:'new-york', homeMode:'manual',
        format:12,compact:false,others:[],showWork:true});
      s.live=false;s.instant=Date.parse('2027-03-14T16:00Z');
      s.calendars={'new-york':{holidays:false,adjustments:false,entries:[
        {id:'trip',name:'Private '.repeat(14),type:'off',start:'2027-03-16',end:'2027-03-18'}]}};
      s.calendarVersion=1;
      localStorage[key]=JSON.stringify(s);
    }""")
    h.load(page, h.url)
    card = page.locator("#cards > .atlas-card")
    expect(card).to_have_count(1)
    flip = card.locator(".atlas-flip-button")
    flip.click()
    expect(card.locator(".atlas-back-heading span")).to_contain_text("14 Mar")
    expect(card.locator(".atlas-back-heading span")).to_contain_text("12:00 PM")
    expect(card.locator(".atlas-back-holiday strong")).to_contain_text("Private")
    expect(card.locator(".atlas-back-holiday span")).to_contain_text("2D")
    expect(card.locator(".atlas-back-axis")).to_have_attribute("aria-label", re.compile("23H"))
    expect(card.locator(".atlas-back-ticks span").nth(1)).to_have_text("12:30 PM")
    expect(card.locator(".atlas-back-daylight .day").first).to_be_attached()
    original = card.evaluate("""a=>{
      window.firstRun=a.querySelector('.atlas-back-availability span');
      return parseFloat(a.querySelector('.atlas-back-axis i').style.left);
    }""")
    assert abs(original - 1100 / 23) < .01
    page.click("#next-step")
    page.wait_for_function("x=>parseFloat(document.querySelector('.atlas-back-axis i').style.left)>x",arg=original)
    for language in ("en", "zh-CN"):
        if page.locator("html").get_attribute("lang") != language:
            page.click("#lang")
        for theme in ("light","dark"):
            page.emulate_media(color_scheme=theme, reduced_motion="reduce")
            for compact in (False, True):
                if page.locator("#cards").evaluate("e=>e.classList.contains('atlas-compact')") != compact:
                    page.click("#compact")
                for width in (320, 360, 390, 430, 1280):
                    page.set_viewport_size(dict(width=width, height=844))
                    bad = card.evaluate(layout)
                    assert not bad, (width, language, theme, compact, bad)
    assert page.evaluate("firstRun.isConnected")
    page.click("#lang")
    page.click("#share")
    page.check('#share-kind input[value=time]')
    link=page.input_value("#share-url")
    assert "Private" not in link
    page.check('#share-kind input[value=image]')
    page.evaluate("""()=>{
      const text=CanvasRenderingContext2D.prototype.fillText;
      window.exported=[];
      CanvasRenderingContext2D.prototype.fillText=function(value,...args){
        exported.push(value); return text.call(this,value,...args);
      };
    }""")
    with page.expect_download() as result:
        page.click("#share-export-png")
    assert result.value.path().read_bytes().startswith(b"\x89PNG")
    painted=page.evaluate("exported.join(' ')")
    assert "New York" in painted and "Private" not in painted and "Contact Hours" not in painted, painted
    page.click("#share-close")
    h.load(page, link)
    expect(card.locator(".atlas-card-back")).to_have_count(0)
    flip.click()
    expect(card.locator(".atlas-back-legend")).to_contain_text("Local Work")
    expect(card.locator(".atlas-card-back")).not_to_contain_text("Private")
    expect(card.locator(".atlas-time")).to_be_disabled()
    data = dict(home="fixed-utc-p330",others=[],format=24,dst=True,instant=1805040000000)
    h.load(page,h.url+"?atlas="+quote(json.dumps(data)))
    flip.click()
    expect(card.locator(".atlas-back-legend")).to_contain_text("No Solar Data")
    expect(card.locator(".atlas-back-holiday")).to_contain_text("Calendar Unavailable")


def retry(browser):
    ctx = h.context(browser,False,6)
    page = h.page(ctx)
    # Intercept demand requests before a worker controls this document.
    for part in ("backup-*.js", "card-back-*.js", "card-back-*.css"):
        page.route("**/assets/"+part+"?*",lambda r:r.abort(),times=1)
    page.add_init_script("Object.defineProperty(navigator,'serviceWorker',{value:undefined})")
    h.load(page,h.url)
    page.click("#settings")
    expect(page.locator("#backup-status")).to_contain_text("retry")
    expect(page.locator("#backup-export")).to_be_disabled()
    page.click("#settings-close")
    page.click("#settings")
    expect(page.locator("#backup-export")).to_be_enabled()
    expect(page.locator("#backup-import")).to_be_enabled()
    page.click("#settings-close")
    flip=page.locator(".atlas-flip-button").first
    for _ in range(2):
        flip.evaluate("b=>{b.title=''; b.click()}")
        expect(flip).to_have_attribute("title",re.compile("Retry"))
        expect(page.locator(".atlas-card-back")).to_have_count(0)
    flip.click()
    expect(page.locator(".atlas-card-back")).to_be_visible()
    ctx.close()


with sync_playwright() as pw:
    for webkit in ((False,) if os.getenv("TIMEATLAS_SMOKE_ONLY") else (False, True)):
        browser = h.launch(pw, webkit)
        ctx = h.context(browser, webkit, 6)
        page = h.page(ctx)
        page.emulate_media(reduced_motion="reduce")
        page.set_viewport_size({"width":390,"height":844})
        h.load(page, h.url)
        h.ready(page)
        assert not page.evaluate("""performance.getEntriesByType('resource').some(
          e=>/card-back-|listed-holiday-|backup-/.test(e.name))""")
        errors=[]
        page.on("pageerror", lambda error: errors.append(str(error)))
        # Chromium may independently check sw.js during cross-page navigations.
        # Refuse every server request on both engines, including those checks.
        h.fail="TimeAtlas"
        if not webkit:
            ctx.set_offline(True)
        h.logs.clear()
        card = page.locator("#cards > .atlas-card").first
        flip = card.locator(".atlas-flip-button")
        expect(flip).to_be_visible()
        assert card.locator('.atlas-card-actions > .atlas-clock-change').count() == 1
        assert card.locator('.atlas-clock-change').evaluate("e=>getComputedStyle(e).fontWeight") == "400"
        assert flip.locator('svg rect').count() == 0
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
        expect(card.locator(".atlas-back-compact-light")).to_be_visible()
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
        # Only the independent trigger can turn a face. Check an externally
        # cancelled WAAPI turn as well as an uninterrupted two-half rotation.
        page.emulate_media(reduced_motion="no-preference")
        flip.focus()
        page.keyboard.press("Enter")
        expect(flip).to_have_attribute("aria-pressed", "true")
        page.wait_for_selector(".atlas-flipping", state="detached")
        assert card.evaluate("""a=>{
            const top=a.querySelector('.atlas-card-top');
            top.querySelector('button').focus();
            return top.inert && !top.contains(document.activeElement)
              && getComputedStyle(top).visibility==='hidden';
        }""")
        assert flip.evaluate("""b=>{
            b.click();b.click();
            const a=b.closest('article');
            const turn=a.getAnimations().find(x=>x.effect.getKeyframes()[0].rotate);
            if (!turn || turn.effect.getTiming().duration!==210) return false;
            turn.cancel();
            return true;
        }""")
        page.wait_for_selector(".atlas-flipping", state="detached")
        expect(flip).to_have_attribute("aria-pressed", "true")
        (flip.tap if webkit else flip.click)()
        expect(flip).to_have_attribute("aria-pressed", "false")
        page.wait_for_selector(".atlas-flipping", state="detached")
        assert not card.locator(".atlas-card-top").evaluate("e=>e.inert")
        page.emulate_media(reduced_motion="reduce")
        flip.click()
        page.click("#settings")
        page.locator("#city-cards-section").evaluate("e=>e.open=true")
        page.click("#reorder-cities")
        expect(flip).to_be_disabled()
        expect(card.locator(".atlas-card-back")).to_be_hidden()
        page.click("#sort")
        expect(flip).to_be_enabled()
        print(browser.version, "flip, interrupt, focus, minimal and sort passed")
        if not os.getenv("TIMEATLAS_SMOKE_ONLY"):
            fixed_matrix(page)
        assert not errors, errors
        assert not h.logs, h.logs
        h.fail=""
        ctx.close()
        if not webkit and not os.getenv("TIMEATLAS_SMOKE_ONLY"):
            retry(browser)
        browser.close()
