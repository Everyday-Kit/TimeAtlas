"""Exercise schedule fallback, a verified suspension and first use offline."""
import re
from playwright.sync_api import expect, sync_playwright
import bench as h

with sync_playwright() as pw:
    b = h.launch(pw, False)
    ctx = h.context(b, True, 6)
    p = h.page(ctx)
    h.load(p, h.url)
    h.ready(p)
    p.evaluate("""()=>{
      const k="dwk-time-atlas-v1", s=JSON.parse(localStorage[k]);
      Object.assign(s.groups[0].config,{home:"new-delhi",homeMode:"manual",
        showWork:true,others:["kyiv","mumbai","azores","jakarta","lisbon"]});
      s.live=false;s.instant=Date.parse("2027-01-04T05:00Z");localStorage[k]=JSON.stringify(s);
    }""")
    p.close()
    ctx.set_offline(True)
    p = h.page(ctx)
    p.set_viewport_size(dict(width=320, height=800))
    h.load(p,h.url)
    status = p.locator("[data-city-id=new-delhi] .atlas-work-status")
    expect(status).to_have_attribute("aria-label",re.compile("weekly schedule"))
    expect(status).to_have_text("Working")
    expect(p.locator("[data-city-id=new-delhi] .atlas-countdown")).to_be_hidden()
    for zh in [False,True]:
        if zh:
            p.click("#lang")
        for city, text in [("new-delhi","部分覆盖" if zh else "Partial Coverage"),
                           ("kyiv","暂停适用" if zh else "suspended"),
                           ("azores","规则已核实" if zh else "Verified Rules"),
                           ("jakarta","已核对年度公告" if zh else "Confirmed Calendar")]:
            p.click(f"[data-city-id={city}] .atlas-city-details-trigger")
            p.click("#holidays-tab")
            info=p.locator(".holiday-info")
            expect(info).to_contain_text(text)
            expect(info).to_contain_text("2027")
            assert info.locator("a").count()
            assert p.locator("#profile-dialog").evaluate("e=>e.scrollWidth<=e.clientWidth")
            if city=="jakarta":
                expect(p.locator(".holiday-list")).to_contain_text("待确认" if zh else "Tentative")
            p.click("#profile-cancel")
        assert "?" not in status.inner_text()
    p.click("#meeting-open")
    expect(p.locator("#meeting-dialog")).to_contain_text("常规排班")
    print("Offline coverage and meeting disclosure passed")
    # Fresh offline visits, January projection and new labels.
    for instant, city, en, cn in [
        ("2025-01-01T04:00Z", "guangzhou", "New Year's Day", "元旦"),
        ("2026-02-15T04:00Z", "taipei", "Day Before Lunar New Year's Eve", "除夕前一日"),
        ("2026-10-21T04:00Z", "dhaka", "Durga Puja", "杜尔迦女神节"),
    ]:
        p.evaluate("""([instant,home])=>{
          const k="dwk-time-atlas-v1", s=JSON.parse(localStorage[k]);
          Object.assign(s.groups[0].config,{home,homeMode:"manual",showWork:true,
            others:["shanghai","cairo","warsaw","krakow","london"]});
          s.live=false;s.instant=Date.parse(instant);localStorage[k]=JSON.stringify(s);
        }""", [instant,city])
        p.close()
        p = h.page(ctx)
        p.set_viewport_size(dict(width=320,height=800))
        h.load(p,h.url)
        for _ in range(2):
            chinese = p.locator("html").get_attribute("lang").startswith("zh")
            p.click(f"[data-city-id={city}] .atlas-city-details-trigger")
            p.click("#holidays-tab")
            expect(p.locator(".holiday-list")).to_contain_text(cn if chinese else en)
            if city=="guangzhou":
                expect(p.locator(".holiday-info")).to_contain_text("元旦估算" if chinese else "Jan 1 Estimate")
                expect(p.locator(".holiday-row")).to_have_count(1)
            assert p.locator("#profile-dialog").evaluate("e=>e.scrollWidth<=e.clientWidth")
            p.click("#profile-cancel")
            p.click("#lang")
    print("Earlier January projection and new calendar labels passed offline in EN/ZH")
    b.close()
