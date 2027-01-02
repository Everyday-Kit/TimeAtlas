"""Check downloaded pixels at coordinates projected from the live staging DOM."""
import base64, os
from playwright.sync_api import sync_playwright
import bench as h
from artwork import codes, points, pack

# Observe normal serialization first. On the second run put high-contrast
# test lights *inside* the existing masked layer, without changing the mask.
observe = """({ probes, paths, expanded }) => {
  const serialize=XMLSerializer.prototype.serializeToString;
  const draw=CanvasRenderingContext2D.prototype.drawImage;
  window.resetArt = enabled => {window.probing=enabled; window.records=[]};
  XMLSerializer.prototype.serializeToString=function(svg){
    if(svg.classList?.contains('atlas-outline')){
      const i=records.length;
      const live=document.querySelectorAll('.atlas-png-stage .atlas-outline')[i];
      const mask=svg.querySelector('mask');
      const layer=svg.querySelector('[mask]');
      if(!live || mask.id!==live.querySelector('mask').id ||
         layer.getAttribute('mask')!=='url(#'+mask.id+')' ||
         mask.querySelector('path[fill=black]').getAttribute('d')!==paths[i])
        throw Error('Wrong export mask '+i);
      const transform=live.getScreenCTM(), card=live.closest('article').getBoundingClientRect();
      const celestial=svg.querySelector('.atlas-celestial-layer');
      const clip=svg.querySelector('clipPath');
      const offset=transform.inverse().multiply(live.querySelector('.atlas-celestial-layer').getScreenCTM()).f;
      if(Math.abs(offset)>.01 || celestial.getAttribute('clip-path')!=='url(#'+clip.id+')' ||
         Number(clip.querySelector('rect').getAttribute('height'))!==135)throw Error('Wrong horizon or mode '+offset);
      for(const node of live.querySelectorAll('.atlas-celestial-lift')){
        const actual=transform.inverse().multiply(node.getScreenCTM()).f;
        const expected=expanded?parseFloat(node.style.getPropertyValue('--celestial-lift')):0;
        if(Math.abs(actual-expected)>.01)throw Error('Wrong exported mode lift '+actual);
      }
      const copied=[...svg.querySelectorAll('.atlas-celestial-lift')];
      if(copied.some((node,j)=>node.style.transform!==getComputedStyle(live.querySelectorAll('.atlas-celestial-lift')[j]).transform))
        throw Error('Missing serialized mode transform');
      const tests=probes[i].slice();
      if(expanded && card.height>180)tests.push([180,-12,false]);
      tests.push([180,94,true,true]);
      const samples=tests.map(([x,y,solid,horizonOnly])=>{
        if(probing){
          const c=document.createElementNS(svg.namespaceURI,'circle');
          c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',3);
          c.setAttribute('fill','#ff00ff'); (horizonOnly?celestial:layer).append(c);
        }
        const pt=new DOMPoint(x,y).matrixTransform(transform);
        return [pt.x-card.left,pt.y-card.top,solid,x,y];
      });
      records.push({id:mask.id,samples});
    }
    return serialize.call(this,svg);
  };
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
    if(image.src?.startsWith("data:image/svg+xml") && decodeURIComponent(image.src).includes("atlas-outline-buildings")){
      const record=records.at(-1);
      record.pixels=record.samples.map(([x,y,...rest])=>{
        const p=new DOMPoint(x,y).matrixTransform(this.getTransform());
        return [Math.floor(p.x),Math.floor(p.y),...rest];
      });
    }
    return draw.call(this,image,...args);
  };
}"""
decode = """async data=>{
  const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
  const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
  const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
  return records.map(r=>[r.id,r.pixels.map(([x,y,...rest])=>[...rest,...ctx.getImageData(x,y,1,1).data])]);
}"""

def export(page, ids, expanded):
    page.click("#shared-reshare")
    page.locator("#share-kind input[value=image]").check()
    mode = "expanded" if expanded else "compact"
    page.locator(f"#share-png-layout input[value={mode}]").check()
    probes = []
    for key in ids:
        solids, holes = points[key]
        # Charminar's rear minaret intersects the standard exposed-sky probe.
        # Check a clear point between its minarets and the actual open arch.
        sky = [180,22] if key == "in-hyd" else [153,12]
        probes.append([[*solids[0],True],[*sky,False]])
        if key in ("CN-TJ","CN-SX","town-Wieliczka","town-Sopot","town-Katowice","in-hyd"):
            probes[-1].append([*holes[0],False])
    page.evaluate(observe,dict(probes=probes,paths=[pack[k]["maskPath"] for k in ids],expanded=expanded))
    results=[]
    for enabled in [False, True]:
        page.evaluate("enabled=>resetArt(enabled)",enabled)
        with page.expect_download(timeout=30000) as png:
            page.eval_on_selector("#share-export-png","e=>e.click()")
        raw = png.value.path().read_bytes()
        assert raw.startswith(b"\x89PNG\r\n\x1a\n")
        pixels=page.evaluate(decode,base64.b64encode(raw).decode())
        assert len(pixels)==len({r[0] for r in pixels})==len(ids)
        results.append(pixels)
    for key,(_,before),(_,after) in zip(ids,*results):
        for a,b in zip(before,after):
            solid,x,y=a[:3]
            diff=max(abs(u-v) for u,v in zip(a[3:],b[3:]))
            assert (diff<=3 if solid else diff>=12), (key,mode,x,y,diff,a,b)

def exercise(browser, webkit, base=h.url, live=False):
    ctx=browser.new_context(service_workers="block",reduced_motion="reduce")
    page=h.page(ctx)
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    batches=[list(points)[i:i+8] for i in range(0,len(points),8)]
    sample=["town-Katowice","CN-TJ","CN-XZ","town-Wieliczka","CN-SX","town-Sopot"]
    if webkit or live:
        india=[k for k in points if k.startswith("in-")]
        batches=[sample,india,sample,india]
    for index,ids in enumerate(batches):
        width,expanded,dark=[(1280,True,False),(320,False,True),(768,True,True),(390,False,False)][index%4]
        page.set_viewport_size(dict(width=width,height=720))
        page.emulate_media(color_scheme="dark" if dark else "light")
        date=["2027-06-21T04:00Z","2027-12-21T10:40Z","2027-03-20T22:15Z","2027-09-23T16:30Z"][index%4]
        tag=page.evaluate("d=>(Date.parse(d)/60000).toString(36)",date)
        page.goto(base+"?s=1."+"-".join(codes[k] for k in ids)+":t"+tag)
        page.wait_for_function("n=>document.querySelectorAll('#cards [data-art=ready]').length===n && !!document.querySelector('#cards .atlas-day-art')",arg=len(ids))
        assert page.eval_on_selector_all("#cards mask","m=>new Set(m.map(e=>e.id)).size")==len(ids)
        export(page,ids,expanded)
        print(browser.version,width,date,"expanded" if expanded else "compact",len(ids),"PNG pairs passed",flush=True)
        assert not errors, errors
    ctx.close()

if __name__=="__main__":
    with sync_playwright() as pw:
        for webkit in ((False,) if os.getenv("TIMEATLAS_SMOKE_ONLY") else (False,True)):
            b=h.launch(pw,webkit)
            exercise(b,webkit)
            b.close()
