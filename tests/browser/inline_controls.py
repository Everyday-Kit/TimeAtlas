"""Exercise public control contracts outside the calculator, in both engines."""
import subprocess
import bench as h

def bundle(entry, name):
    return subprocess.check_output(["node", "--input-type=module", "-e", """
import {build} from 'vite';
const result=await build({configFile:false,logLevel:'silent',build:{
 write:false,lib:{entry:process.argv[1],name:process.argv[2],formats:['iife']}}});
process.stdout.write(result[0].output[0].code);
""", entry, name], cwd=h.base, text=True)

dropdown = bundle("src/ui/dropdown.ts", "controls")
duration = bundle("src/ui/inline-duration.ts", "elapsed")

with h.sync_playwright() as pw:
    for webkit in (False, True):
        browser = h.launch(pw, webkit)
        p = h.page(h.context(browser, webkit, 6))
        p.set_content('<style>:root{--line:grey}</style><meta name="viewport" content="width=device-width, initial-scale=1"><dialog class="atlas-dialog"><div style="width:200px"><input aria-label="Kind"><button></button></div><button id="pure"></button></dialog>')
        for sheet in ["base", "dropdown", "inline-duration"]:
            p.add_style_tag(path=h.base / f"src/styles/atlas/{sheet}.css")
        p.add_script_tag(content=dropdown)
        p.evaluate("""()=>{
          document.querySelector('dialog').showModal();
          const icon=()=>document.createElementNS('http://www.w3.org/2000/svg','svg');
          const items=[{value:'a',label:'Alpha',icon},{value:'b',label:'Beta',icon}];
          const input=document.querySelector('input'), arrow=document.querySelector('button');
          window.write=controls.dropdown(arrow,items,'a',{input});
          window.changes=[];
          arrow.onchange=()=>changes.push(arrow.value);
          controls.dropdown(document.querySelector('#pure'),items,'b',{compact:true,icon});
        }""")
        field, arrow = p.locator("input"), p.locator(".drop-toggle")
        field.fill("Beta")
        arrow.click()
        selected = p.locator('[aria-selected=true]')
        assert selected.get_attribute("data-value") == "a"
        assert p.locator(".drop-icon[aria-hidden=true]").count() == 4
        assert selected.evaluate("e=>getComputedStyle(e,'::after').content") != "none"
        p.locator('[data-value=b]').click()
        assert field.input_value() == "Beta" and p.evaluate("changes") == ["b"]
        p.evaluate("write('custom','Alpha')")
        arrow.click()
        assert selected.count() == 0
        p.keyboard.press("Escape")
        assert p.locator(".drop-panel").count() == 0
        field.evaluate("e=>e.disabled=true")
        arrow.click()
        assert p.locator(".drop-panel").count() == 0
        p.locator("#pure").click()
        assert selected.get_attribute("data-value") == "b"
        assert selected.locator("svg").evaluate("e=>getComputedStyle(e).width") == "16px"
        p.keyboard.press("ArrowUp")
        p.keyboard.press("Enter")
        assert p.eval_on_selector("#pure","e=>e.value==='a'")
        print(browser.version, "shared dropdown passed")

        p.add_script_tag(content=duration)
        p.evaluate("""()=>{
          window.calls=[];
          for(const align of ['left','center','right']){
            for(const compact of [false,true]){
              const api=elapsed.inlineDuration(align,{compact,maxMinutes:120000000,
                change:n=>calls.push(n)});
              api.setMinutes(7230);
              document.querySelector('dialog').append(api.root);
              if(!compact)window.editor=api;
            }
          }
        }""")
        for align in ("left","center","right"):
            roots = p.locator(f'[data-duration-align="{align}"]')
            assert roots.first.bounding_box()["width"] > roots.last.bounding_box()["width"]
            for root in (roots.first,roots.last):
                assert root.evaluate("""e=>e.clientHeight===32 && e.textContent==='HM' &&
                  [...e.querySelectorAll('label')].every(l=>l.offsetWidth>=24) &&
                  [...e.querySelectorAll('input')].every(i=>i.inputMode==='numeric' &&
                    getComputedStyle(i).fontSize==='14px' && getComputedStyle(i).borderWidth==='0px')""")
                for index in (0,1):
                    part = root.locator("label").nth(index)
                    part.locator("span").last.click()
                    assert part.evaluate("e=>e.contains(document.activeElement) && document.activeElement.selectionStart===0 && document.activeElement.selectionEnd===document.activeElement.value.length")
            for edge in (0,1):
                x = 4 if not edge else roots.first.bounding_box()["width"]-4
                roots.first.click(position={"x": x, "y": 12})
                assert roots.first.locator("input").nth(edge).evaluate("e=>e===document.activeElement")
        hours = p.locator('[data-duration-align=right] input').first
        minutes = p.locator('[data-duration-align=right] input').nth(1)
        hours.fill("0004")
        hours.press("Tab")
        assert hours.input_value()=="0004" and p.evaluate("calls")==[]
        minutes.fill("77")
        minutes.press("Enter")
        assert p.evaluate("calls")==[299] and hours.input_value()=="4"
        hours.fill("")
        hours.press("Escape")
        assert hours.input_value()=="4" and p.evaluate("calls")==[299]
        hours.fill("2000000")
        minutes.click()
        assert p.evaluate("calls")==[299]
        minutes.fill("01")
        minutes.press("Tab")
        assert p.evaluate("calls")==[299,120000000] and minutes.input_value()=="00"
        hours.fill("abc")
        hours.press("Enter")
        assert p.evaluate("calls")==[299,120000000,0]
        p.evaluate("editor.setMinutes()")
        hours.focus()
        hours.blur()
        assert p.evaluate("editor.minutes()===undefined")
        hours.fill("0")
        hours.press("Enter")
        assert p.evaluate("calls")==[299,120000000,0,0]
        # Number("1e0") equals 1, but exponent notation is invalid input.
        p.evaluate("editor.setMinutes(60)")
        hours.fill("1e0")
        hours.press("Enter")
        assert p.evaluate("editor.minutes()===0 && calls.length===5")
        p.evaluate("editor.setDisabled(true)")
        assert hours.is_disabled() and minutes.is_disabled()
        print(browser.version, "inline duration passed")
        browser.close()
