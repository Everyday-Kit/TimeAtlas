"""Exercise first use offline, clock synchronization and the closed lifetime."""
import os
from urllib.parse import quote
import json
from playwright.sync_api import sync_playwright
import bench as h
from picker_helpers import dock_time, pick_option

with sync_playwright() as pw:
    browser = h.launch(pw, False)
    ctx = h.context(browser, False, 6)
    page = h.page(ctx)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    def click(sel):
        page.locator(sel).first.evaluate("el=>el.click()")
    h.load(page, h.url)
    h.ready(page)
    assert not page.evaluate("performance.getEntriesByType('resource').some(e=>e.name.includes('/daylight-')||e.name.includes('/share-export-'))")
    ctx.set_offline(True)
    click("#daylight-toggle")
    h.poll(page, "document.querySelectorAll('.day-pins button').length===6")
    assert page.locator("#daylight .day-info .map-city").get_attribute("value") == 'shanghai'
    assert page.evaluate("""()=>{
      const sizes=[...document.querySelectorAll('.map-tools button')].map(b=>b.getBoundingClientRect());
      return sizes.length===3 && sizes.every(r=>r.width===sizes[0].width && r.height===sizes[0].height);
    }""")
    click('[data-city=london]')
    assert page.locator("#daylight .day-info .map-city").get_attribute("value") == 'london'
    dock_time(page, "2026-06-21T20:00")
    h.poll(page,"document.querySelector('#daylight time').textContent.includes('12:00 UTC')")
    assert '13:00' in page.inner_text('.day-local')
    assert '23.4°N' in page.inner_text('.day-sub')
    assert page.locator('.day-sub').get_attribute('aria-label').startswith('Subsolar Point ')
    assert page.locator('.day-alt svg').is_visible()
    assert page.inner_text('.day-alt-value').startswith('+')
    assert page.evaluate("""()=>{
      const c=document.querySelector('#daylight canvas'), g=c.getContext('2d')
      return g.getImageData(c.width/2,c.height/2,1,1).data[1] > g.getImageData(2,c.height/2,1,1).data[1]+55
    }""")
    def capture(label):
        if os.getenv('MAP_CAPTURE'):
            page.wait_for_timeout(300)
            page.screenshot(path='../map-'+label+'.png')
    assert page.evaluate("document.querySelector('.day-world').getBoundingClientRect().bottom<=document.querySelector('.atlas-dock').getBoundingClientRect().top")
    def check_map_controls(width):
        assert page.evaluate("""()=>{
          const field=getComputedStyle(document.querySelector('.day-info .map-city'));
          const close=document.querySelector('.day-close').getBoundingClientRect();
          const icon=document.querySelector('.day-close svg').getBoundingClientRect();
          return field.fontSize==='14px' && field.fontWeight==='400' && field.lineHeight==='17.5px' &&
            close.width===28 && close.height===28 && icon.width===16 && icon.height===16;
        }"""),width

    def check_band_widths(cn=False):
        trigger = page.locator(".day-band")
        widths = {}
        for value in ("", "blue", "nautical", "civil", "astronomical", "golden", ""):
            if trigger.get_attribute("value") != value:
                pick_option(trigger, value)
            widths[value] = trigger.bounding_box()["width"]
            assert page.evaluate("""()=>{
              const trigger=document.querySelector('.day-band'), caption=trigger.querySelector('.drop-caption');
              const range=document.createRange(); range.selectNodeContents(caption);
              const text=range.getBoundingClientRect().width, arrow=trigger.querySelector('.drop-end').getBoundingClientRect().width;
              const cap=6*parseFloat(getComputedStyle(trigger).fontSize);
              return Math.abs(trigger.getBoundingClientRect().width-Math.min(text+arrow,cap))<1.5 &&
                document.documentElement.scrollWidth<=innerWidth;
            }"""), value
        if not cn:
            assert widths["blue"] < widths["nautical"]
    check_map_controls(1280)
    check_band_widths()
    capture('desktop')
    click('#share')
    page.locator('#share-kind input[value=image]').check()
    with page.expect_download(timeout=30000) as png:
        click('#share-export-png')
    assert png.value.path().read_bytes()[:8] == bytes([137,80,78,71,13,10,26,10])
    click('#share-close')
    click('.day-more')
    assert page.locator('#sky-dialog').is_visible()
    click('#sky-dialog [data-dialog-close]')
    click('#lang');click('#theme')
    for width in (320,360,390,430,768):
        page.set_viewport_size({'width':width,'height':840})
        h.poll(page,"document.querySelector('.day-sub').textContent.includes('直射')")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        assert page.evaluate("""()=>{
          const select=document.querySelector('.day-info .map-city').getBoundingClientRect();
          const alt=document.querySelector('.day-alt').getBoundingClientRect();
          const more=document.querySelector('.day-more').getBoundingClientRect();
          const local=document.querySelector('.day-local').getBoundingClientRect();
          return select.right<=alt.left && alt.right<=more.left &&
            Math.abs(select.top+select.height/2-alt.top-alt.height/2)<1 &&
            Math.abs(select.top-more.top)<1 && local.top>=select.bottom;
        }"""),width
        check_map_controls(width)
        if width in (320, 390):
            check_band_widths(cn=True)
        assert page.locator('.day-sub-coordinates').is_visible()
        assert page.locator('.day-sub').get_attribute('aria-label').startswith('太阳直射点 ')
        if width == 320:
            assert not page.locator('.day-sub-full').is_visible()
            assert not page.locator('.day-sub-short').is_visible()
        assert page.evaluate("""()=>{
          const tabs=document.querySelector('.map-bar .astro-tabs').getBoundingClientRect();
          const tools=document.querySelector('.map-tools').getBoundingClientRect();
          // At 320px a 28px toolbar is centered alongside 34px tabs.
          return Math.abs(tabs.top+tabs.height/2-tools.top-tools.height/2)<1 &&
            tools.left>=tabs.right && tools.right<=innerWidth;
        }"""),width
        assert page.evaluate("""()=>{
          const a=document.querySelector('.day-info .map-city').getBoundingClientRect();
          const b=document.querySelector('.day-more').getBoundingClientRect();
          return Math.abs(a.height-b.height)<1 && Math.abs(a.height-34)<1;
        }"""),width
        capture(str(width))
    click('#play-time')
    h.poll(page,"!document.querySelector('#daylight time').textContent.includes('12:00 UTC')")
    click('.day-close')
    assert not page.locator('#daylight canvas').count()
    assert page.get_attribute('#play-time','aria-pressed')=='true'
    click('#play-time');click('#now')
    click('#daylight-toggle')
    h.poll(page,"document.querySelector('#daylight time')?.textContent.includes(new Date().toISOString().slice(0,10))")
    click('#groups-toggle')
    click('#group-manage')
    page.fill('#group-name','Map group')
    click('#group-new')
    click('#group-close')
    h.poll(page,"document.querySelectorAll('.day-pins button').length===1")
    click('#group-tabs button')
    h.poll(page,"document.querySelectorAll('.day-pins button').length===6")
    saved=page.evaluate('JSON.stringify(localStorage)')
    args=dict(home='zone-et',others=['fixed-utc-p0'],format=24,dst=True,instant=1793511000000)
    h.load(page,h.url+'?atlas='+quote(json.dumps(args)))
    click('#daylight-toggle')
    h.poll(page,"document.querySelector('.day-empty')?.offsetHeight>0")
    assert not page.locator('.day-pins button').count()
    assert page.evaluate('JSON.stringify(localStorage)')==saved
    assert not errors, errors
    print(browser.version,'offline map, cities, time, playback, layout and locked zone-only link passed')
    browser.close()
