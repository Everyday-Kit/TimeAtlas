"""Exercise the typed component independently of any feature or test-only production hook."""
import os
import subprocess
from playwright.sync_api import sync_playwright

bundle = subprocess.check_output(
    ["node_modules/.bin/esbuild", "--bundle", "--global-name=api", "--loader=ts"],
    input=b'export * from "./src/ui/atlas-dialog";export * from "./src/ui/dialog-manager";',
).decode()
with sync_playwright() as pw:
    for browser in [pw.chromium.launch(executable_path=os.getenv("CHROMIUM")), pw.webkit.launch()]:
        page = browser.new_page()
        page.set_content('<button id="trigger">Launch</button>')
        page.add_script_tag(content=bundle)
        page.evaluate("""async () => {
          const check = (ok, what) => { if (!ok) throw Error(what) };
          const life = new AbortController(), manager = api.createDialogManager(life.signal);
          const make = (id, options = {}) => {
            const shell = api.createDialog({id, title:id, ...options});
            document.body.append(shell.element);
            return shell;
          };
          const a = make('a', {header:false, dismiss:'explicit'});
          const b = make('b', {size:'wide', left:[document.createElement('button')],
            right:[document.createElement('button'),document.createElement('button')]});
          check(!a.footer && !a.element.querySelector('button') && a.element.getAttribute('aria-labelledby')===a.heading.id,'optional');
          check(b.element.dataset.size==='wide' && b.footer.querySelectorAll('button').length===3,'slots');
          for (const state of ['loading','calculating','error']) {
            const status=api.showDialogStatus(a.body,state);
            check(status.textContent && status.role===(state==='error'?'alert':'status'),'status');
          }
          trigger.focus();
          let count=0;
          const session = manager.open(a);
          check(document.activeElement===a.heading && manager.open(a)===session,'duplicate');
          a.element.dispatchEvent(new Event('cancel',{cancelable:true}));
          check(a.element.open,'explicit');
          const button=document.createElement('button');
          a.body.append(button);
          button.focus();
          manager.open(b).addEventListener('abort',()=>count++);
          button.remove();
          b.element.remove();
          await Promise.resolve();
          check(count===1 && document.activeElement===a.heading,'removed trigger');
          document.body.append(b.element);
          for (let i=0;i<12;i++) {
            const s=manager.open(b);
            b.element.close();
            const reopened=manager.open(b);
            check(reopened!==s && s.aborted,'same-task reopen');
            api.closeDialog(b.element);
          }
          const old = document.createElement('button'), fresh = document.createElement('button');
          a.body.append(old);
          manager.open(b,()=>old.isConnected?old:fresh);
          api.closeDialog(b.element);
          old.replaceWith(fresh);
          await Promise.resolve();
          check(document.activeElement===fresh,'commit replaced trigger');
          const order=[];
          for(let i=0;i<6;i++) manager.open(make('c'+i)).addEventListener('abort',()=>order.push(i));
          api.closeDialog(a.element);
          check(order.join()==='5,4,3,2,1,0' && session.aborted && document.activeElement===trigger,'cascade');
          const end=manager.open(a);
          manager.open(b);
          await new Promise(resolve=>setTimeout(resolve,80));
          check(!end.aborted && b.element.open,'queued close');
          life.abort();
          check(end.aborted && !document.querySelector('dialog[open],.atlas-modal-open'),'teardown');
        }""")
        print(browser.version, "dialog API passed")
        browser.close()
