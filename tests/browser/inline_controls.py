"""Exercise public control contracts outside the calculator, in both engines."""
import subprocess
import bench as h

bundle = subprocess.check_output(["node", "--input-type=module", "-e", """
import {build} from 'vite';
const result=await build({configFile:false,logLevel:'silent',build:{
 write:false,lib:{entry:'src/ui/dropdown.ts',name:'controls',formats:['iife']}}});
process.stdout.write(result[0].output[0].code);
"""], cwd=h.base, text=True)

with h.sync_playwright() as pw:
    for webkit in (False, True):
        browser = h.launch(pw, webkit)
        p = h.page(h.context(browser, webkit, 6))
        p.set_content('<meta name="viewport" content="width=device-width, initial-scale=1"><dialog class="atlas-dialog"><div style="width:200px"><input aria-label="Kind"><button></button></div><button id="pure"></button></dialog>')
        for sheet in ["base", "dropdown"]:
            p.add_style_tag(path=h.base / f"src/styles/atlas/{sheet}.css")
        p.add_script_tag(content=bundle)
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
        browser.close()
