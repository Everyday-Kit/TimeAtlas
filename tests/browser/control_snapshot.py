"""Comparable geometry for four views, independent of the offline dialog suite."""
import json
import bench as h
from playwright.sync_api import sync_playwright

sample = """async view=>{
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  const d=document.querySelector('dialog[open]'), body=d?.querySelector('.atlas-dialog-body');
  if(body)body.scrollTop=0;
  const out={overflow:document.documentElement.scrollWidth-innerWidth};
  for(const sel of ({
    home:['#settings','#step','.atlas-dock-head','#dock-date','.atlas-card','.atlas-time'],
    settings:['#hour-format label','#hour-format span','#offset-mode span'],
    profile:['.atlas-profile-clock','#work-start input','.atlas-time-pair .atlas-drop'],
    share:['#share-copy-times','#share-dialog .atlas-share-actions .atlas-btn']
  })[view].concat(d?['.atlas-dialog-header h2','.atlas-dialog-body','.atlas-fixed-footer .atlas-btn']:[])){
    const e=(d||document).querySelector(sel);
    if(!e)throw Error(sel)
    const s=getComputedStyle(e),r=e.getBoundingClientRect();
    out[sel]=[r.width,r.height,s.fontSize,s.fontWeight,s.gap,s.padding,s.justifyContent,s.alignItems,s.boxShadow]
    if(sel==='.atlas-profile-clock')out.top=r.top-body.getBoundingClientRect().top
  }
  return out
}"""
with sync_playwright() as pw:
    for mobile in [False, True]:
        b = h.launch(pw, mobile)
        ctx = h.context(b, mobile, 6)
        p = h.page(ctx)
        p.emulate_media(reduced_motion="reduce")
        h.load(p, h.url)
        h.ready(p)
        for lang in ["en", "zh-CN"]:
            if p.locator("html").get_attribute("lang") != lang:
                p.click("#lang")
            for view, trigger in [
                ("home", None), ("settings", "#settings"),
                ("profile", '[data-city-id=london] .atlas-city-details-trigger'), ("share", "#share")
            ]:
                if trigger:
                    p.locator(trigger).first.evaluate("e=>e.click()")
                    p.wait_for_selector("#"+view+"-dialog[open]")
                for width in [320, 360, 390, 430, 768, 1280]:
                    p.set_viewport_size(dict(width=width, height=844))
                    for theme in ["light", "dark"]:
                        p.evaluate("t=>document.documentElement.dataset.theme=t", theme)
                        data = p.evaluate(sample, view)
                        print(json.dumps([b.version, lang, view, width, theme, data]))
                        assert data["overflow"] == 0
                        if view == "home":
                            labels = ["● Live", "Fixed", "Playing"] if lang == "en" else ["● 实时", "固定", "播放中"]
                            assert p.evaluate("""labels=>{
                                const status=document.querySelector('#live-label');
                                const original=status.textContent;
                                const controls=[...document.querySelectorAll('.atlas-dock-head > :not([hidden])')];
                                const geometry=()=>JSON.stringify(controls.map(e=>{
                                    const {x,y,width,height}=e.getBoundingClientRect();
                                    return [x,y,width,height];
                                }));
                                try {
                                    status.textContent=labels[0];
                                    const baseline=geometry();
                                    return labels.every(label=>{
                                        status.textContent=label;
                                        return geometry()===baseline && status.scrollWidth<=status.clientWidth+1;
                                    });
                                } finally { status.textContent=original; }
                            }""", labels), (lang,width,theme)
                if trigger:
                    p.keyboard.press("Escape")
                    p.wait_for_selector("dialog[open]", state="detached")
        b.close()
