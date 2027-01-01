"""First offline use, composing text, elapsed anchors and responsive layouts."""
from playwright.sync_api import expect
import bench as h

with h.sync_playwright() as pw:
    for webkit in [False, True]:
        b = h.launch(pw, webkit)
        ctx = h.context(b, True, 6)
        p = h.page(ctx)
        errors = []
        p.on("pageerror", lambda error: errors.append(str(error)))
        p.emulate_media(reduced_motion="reduce")
        h.load(p, h.url)
        h.ready(p)
        if webkit:
            h.fail = "TimeAtlas"
        else:
            ctx.set_offline(True)
        p.reload()
        p.click("#duration-open")
        name = p.locator(".duration-name").first
        category = p.locator(".duration-category input").first
        arrow = p.locator(".duration-category button").first
        hours = p.locator(".inline-duration input[data-part=hour]").first
        minutes = p.locator(".inline-duration input[data-part=minute]").first
        def state():
            return p.evaluate("JSON.parse(localStorage.getItem('time-atlas-duration-v1'))")

        expect(hours).to_be_visible()
        assert not p.locator("#duration-dialog input:focus").count()
        for field in [name, category, hours]:
            field.focus()
            field.evaluate("""e=>{
              e.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
              e.value=e.inputMode==='numeric'?'20':'测试';
              e.dispatchEvent(new InputEvent('input',{isComposing:true,bubbles:true}));
              e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true}));
            }""")
            expect(field).to_be_focused()
            field.evaluate("e=>e.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}))")
            field.press("Escape")
        assert state() is None
        for index in (0, 1):
            p.locator(".duration-tabs button").nth(index).click()
            category.fill("pending")
            arrow.tap()
            p.locator(".drop-panel [data-value=flight]").tap()
            assert state()["drafts"][index]["blocks"][0][1]["kind"]=="flight"
            name.fill("长"*160)
            name.press("Enter")
            category.fill("X"*160)
            category.press("Enter")
            hours.fill("2000000")
            minutes.tap()
            assert "plus" not in state()["drafts"][index]["blocks"][0][1]
            minutes.fill("01")
            minutes.press("Enter")
            assert state()["drafts"][index]["blocks"][0][1]["plus"]==120000000
            expect(minutes).to_have_value("00")
            for lang in ("en", "zh-CN"):
                if p.locator("html").get_attribute("lang") != lang:
                    p.locator("#duration-dialog [data-dialog-close]").first.click()
                    p.click("#lang")
                    p.click("#duration-open")
                expect(hours).to_have_value("2000000")
                for width in (320,360,390,430,768,1280):
                    p.set_viewport_size(dict(width=width,height=844))
                    for theme in ("light","dark"):
                        problems=p.evaluate("""theme=>{
                          document.documentElement.dataset.theme=theme;
                          const body=document.querySelector('#duration-body');
                          const issues=[];
                          if(body.scrollWidth>body.clientWidth) issues.push('body');
                          for(const e of body.querySelectorAll('.duration-name,.duration-category,.inline-duration')){
                            if(e.offsetHeight!==34 || getComputedStyle(e).fontSize!=='14px') issues.push([e.className,e.offsetHeight]);
                            if(!e.matches('input') && e.scrollWidth>e.clientWidth+1)issues.push(e.className);
                            if(e.parentElement.scrollWidth>e.parentElement.clientWidth+1)issues.push('row '+e.className);
                          }
                          for(const e of body.querySelectorAll('.inline-duration input')){
                            if(e.scrollWidth>e.clientWidth+1)issues.push([e.value,e.scrollWidth,e.clientWidth]);
                          }
                          if(body.querySelector('.inline-duration').textContent!=='+HM')issues.push('units');
                          return issues;
                        }""",theme)
                        assert not problems,(b.version,index,lang,width,theme,problems)
            hours.fill("0")
            hours.press("Enter")
            assert state()["drafts"][index]["blocks"][0][1]["plus"]==0
            p.set_viewport_size(dict(width=390,height=844))

        # A negative absolute interval is unknown. A deliberate zero repairs it.
        p.evaluate("""()=>{
          const key='time-atlas-duration-v1', data=JSON.parse(localStorage.getItem(key));
          data.mode=0;
          const [a,b]=data.drafts[0].blocks[0];
          a.time='2026-03-08T01:30'; b.time='2026-03-08T01:00';
          a.city=b.city='new-york'; delete b.plus;
          data.drafts[0].blocks[0].push({...b,id:33,plus:60});
          localStorage.setItem(key,JSON.stringify(data));
        }""")
        p.reload()
        p.click("#duration-open")
        expect(hours).to_have_attribute("placeholder","—")
        hours.focus()
        hours.blur()
        assert "plus" not in state()["drafts"][0]["blocks"][0][1]
        hours.fill("0")
        hours.press("Enter")
        expect(p.locator("#duration-point-33")).to_contain_text("03:30")
        hours.fill("1")
        hours.press("Enter")
        expect(p.locator("#duration-point-33")).to_contain_text("04:30")
        assert not errors,errors
        print(b.version,"both modes, offline IME, touch, layouts, zero and DST passed")
        h.fail=""
        b.close()
