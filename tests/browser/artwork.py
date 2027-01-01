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
for key in ["cn", "pl"]:
    shard = json.loads((h.root / f"cities/{key}.json").read_text())
    for code, area, *_ in shard["rows"]:
        iso = shard["areas"][area][0]
        art = shard["art"].get(code, shard["art"][iso])[0]
        if len(code) > 3 and art in pack:
            codes.setdefault(art, code)
assert set(codes) == set(pack)
assert len(points) == len({a["path"] for a in pack.values()}) == 47
assert {pack[k]["path"] for k in points} == {a["path"] for a in pack.values()}

def measured_offsets(page):
    return page.evaluate("""async () => {
      const grid=document.querySelector('#cards'), o=grid.querySelector('.atlas-celestial-offset');
      const read=()=>o.ownerSVGElement.getScreenCTM().inverse().multiply(o.getScreenCTM()).f;
      const initial=read();
      document.getElementById('compact').click();
      read(); // Flush style so even a slow runner samples the real transition.
      const animation=o.getAnimations().find(a=>a.transitionProperty==="transform");
      animation.pause();
      animation.currentTime=animation.effect.getTiming().duration/2;
      const middle=read();
      animation.finish();
      return [initial,middle,read()]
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
            offsets=measured_offsets(page)
            assert -21 < offsets[1] < 0 and sorted(round(t) for t in offsets[::2])==[-21,0], offsets
        assert page.eval_on_selector_all("#cards .atlas-outline-buildings path:first-child","ps=>ps.map(p=>p.getAttribute('d'))")==[pack[k]["path"] for k in ids]
        totals.update(page.evaluate(sweep,dict(points={k:points[k] for k in ids},pack=pack,offsets=offsets)))
    assert totals["drawings"]==47 and totals["hidden"]>0 and totals["visible"]>0
    print(browser.version,offsets,dict(totals),flush=True)
    ctx.close()

if __name__ == "__main__":
    with sync_playwright() as pw:
        for webkit in [False,True]:
            browser=h.launch(pw,webkit)
            geometry(browser)
            browser.close()
