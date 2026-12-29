import {$,t,type DialogId} from './dom'
export function mountDialogs(){

/* Freeze the document even when a short modal has no scrollable content.
   Keep the lock across nested dialogs and restore the original viewport. */
let modalScroll:{x:number;y:number;top:string;left:string}|null=null;
function lockModalScroll(){
 if(modalScroll)return;
 const body=document.body;
 modalScroll={x:window.scrollX,y:window.scrollY,top:body.style.top,left:body.style.left};
 body.style.top=-modalScroll.y+"px";body.style.left=-modalScroll.x+"px";
 document.documentElement.classList.add("atlas-modal-open");
}
function unlockModalScroll(){
 if(!modalScroll||document.querySelector("dialog[open]"))return;
 const saved=modalScroll;modalScroll=null;
 const body=document.body;
 body.style.top=saved.top;body.style.left=saved.left;
 document.documentElement.classList.remove("atlas-modal-open");
 window.scrollTo({left:saved.x,top:saved.y,behavior:"instant"});
}
for(const dialog of document.querySelectorAll("dialog"))dialog.addEventListener("close",unlockModalScroll);

/* Focus the static heading before any native input can receive modal autofocus. */
function openDialog(id:DialogId){
 const dialog=$(id);if(dialog.open)return;
 const heading=dialog.querySelector("h2");
 lockModalScroll();
 try{dialog.showModal();}catch(error){unlockModalScroll();throw error;}
 dialog.querySelector(".atlas-dialog-body")!.scrollTop=0;
 heading!.focus({preventScroll:true});
}

for(const b of document.querySelectorAll<HTMLElement>("[data-dialog-close]")){
 b.addEventListener("click",()=>b.closest("dialog")!.close());
 const localize=()=>{b.setAttribute("aria-label",t("Close","关闭"));b.title=t("Close","关闭");};
 localize();window.addEventListener("dwk-language",localize);
}

// Preserve the site identity for tabs when returning from the standalone view.
const favicon=$("atlas-icon"),siteIcon=favicon.href;
const appIcon=document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')!.href;
const {titleEn,titleZh}=document.documentElement.dataset;
const standaloneMode=window.matchMedia("(display-mode: standalone)");
function syncWindowLayout(){
 const standalone=new URLSearchParams(location.search).get("view")==="standalone"||
  "standalone" in navigator&&navigator.standalone===true||standaloneMode.matches;
 const title=standalone?"TimeAtlas":t(titleEn!,titleZh!);
 const icon=standalone?appIcon:siteIcon;
 if(document.title!==title)document.title=title;
 if(favicon.href!==icon)favicon.href=icon;
 document.body.classList.toggle("atlas-standalone",standalone);
 const target=standalone?$("atlas-preferences"):document.querySelector("header .navlinks");
 if($("lang").parentElement!==target)target!.append($("lang"),$("theme"));
}
syncWindowLayout();
standaloneMode.addEventListener("change",syncWindowLayout);
window.addEventListener("popstate",syncWindowLayout);
window.addEventListener("dwk-language",syncWindowLayout);

return {openDialog,syncWindowLayout}}