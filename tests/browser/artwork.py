"""Rendered silhouettes, structural openings and projected-band regression."""
from collections import Counter
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
import bench as h

points = json.loads(Path("tests/fixtures/artwork-points.json").read_text())
pack = json.loads((h.root / "cities/regional.json").read_text())
sweep = Path("tests/browser/artwork-geometry.js").read_text()
codes = {}
for key in ["cn", "pl", "in"]:
    shard = json.loads((h.root / f"cities/{key}.json").read_text())
    for code, area, *_ in shard["rows"]:
        iso = shard["areas"][area][0]
        art = shard["art"].get(code, shard["art"][iso])[0]
        if len(code) > 3 and art in pack:
            codes.setdefault(art, code)
assert set(codes) == set(pack)
assert len(points) == len({a["path"] for a in pack.values()}) == 53
assert {pack[k]["path"] for k in points} == {a["path"] for a in pack.values()}

def check_mode_geometry(page):
    # Default is compact. Establish and settle expanded geometry first.
    if page.locator("#cards").evaluate("e=>e.classList.contains('atlas-compact')"):
        page.click("#compact")
    return page.evaluate("""async () => {
      const card=document.querySelector('#cards .atlas-outline');
      await Promise.allSettled(card.closest("article").getAnimations({subtree:true}).filter(a=>Number.isFinite(a.effect?.getComputedTiming().endTime)).map(a=>a.finished));
      const layer=card.querySelector('.atlas-celestial-layer');
      const sun=card.querySelector('.atlas-day-art'), moon=card.querySelector('.atlas-sky-moon');
      const nodes=[sun,moon], lifts=nodes.map(node=>node.parentElement);
      const read=node=>card.getScreenCTM().inverse().multiply(node.getScreenCTM());
      const offsets=()=>lifts.map(node=>read(node).f);
      const expected=lifts.map(node=>parseFloat(node.style.getPropertyValue('--celestial-lift')));
      const initial=offsets(), x=nodes.map(node=>read(node).e);
      if(initial.some((v,i)=>Math.abs(v-expected[i])>.01))throw Error('Wrong expanded lift');
      document.getElementById('compact').click();
      const middle=offsets();
      await Promise.allSettled(card.closest('article').getAnimations({subtree:true}).filter(a=>Number.isFinite(a.effect?.getComputedTiming().endTime)).map(a=>a.finished));
      const final=offsets();
      if(final.some(v=>Math.abs(v)>.01) || nodes.some((node,i)=>Math.abs(read(node).e-x[i])>.01) || Math.abs(read(layer).f)>.01)
        throw Error('Compact mode moved horizon or horizontal coordinates');
      return [initial,middle,final];
    }""")

def geometry(browser):
    ctx = browser.new_context(viewport={"width":390,"height":844},service_workers="block",reduced_motion="no-preference")
    page = h.page(ctx)
    totals = Counter()
    for i in range(0,len(points),8):
        ids = list(points)[i:i+8]
        page.goto(h.url+"?s=1."+"-".join(codes[k] for k in ids)+":thunxc")
        page.wait_for_function("n=>document.querySelectorAll('#cards [data-art=ready]').length===n && !!document.querySelector('#cards .atlas-day-art')",arg=len(ids))
        if i==0:
            offsets=check_mode_geometry(page)
            assert all(abs(t)<.01 for t in offsets[-1]), offsets
        assert page.eval_on_selector_all("#cards .atlas-outline-buildings path:first-child","ps=>ps.map(p=>p.getAttribute('d'))")==[pack[k]["path"] for k in ids]
        # Dynamic celestial layers mount only after an article enters the
        # observer margin. Exercise every drawing, including the last row.
        for article in page.locator("#cards > article").all():
            article.scroll_into_view_if_needed()
            article.locator(".atlas-celestial-layer").wait_for(state="attached")
        totals.update(page.evaluate(sweep,dict(points={k:points[k] for k in ids},pack=pack)))
    assert totals["drawings"]==53 and totals["hidden"]>0 and totals["visible"]>0
    print(browser.version,offsets,dict(totals),flush=True)
    ctx.close()

if __name__ == "__main__":
    with sync_playwright() as pw:
        for webkit in [False,True]:
            browser=h.launch(pw,webkit)
            geometry(browser)
            browser.close()
