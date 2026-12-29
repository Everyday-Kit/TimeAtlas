import {mountMeeting} from "./meeting"
import {mountRuler} from "./ruler"
import * as E from '../domain/engine'
import * as G from '../domain/planner'
import * as P from '../domain/preferences'
import * as Q from '../domain/meeting'
import * as Z from '../data/zones'
import {plain,type Clock,type City,type Local,type State,type Config,type Groups,type Group,type Metadata,type Wall,type Site} from '../domain/types'
import * as C from '../domain/clock-change'
import {createSession} from '../state/session'
import {mountDialogs} from './dialogs'
import {$,t,zh,setText,svg,targetOf} from './dom'
type Change=ReturnType<typeof C.nextChange>
type DevicePoint=Site&{id:string;zone:string}
type CardDrag={card:HTMLElement;pointer:number;x:number;y:number;startX:number;startY:number;offsetX:number;offsetY:number;originalNodes:HTMLElement[];active:boolean;frame:number;lastTarget:HTMLElement|null}
type Removal={card:HTMLElement;animation:Animation|null;timer:number}
interface CardRef {c:Clock;a:HTMLElement;phase:HTMLButtonElement|null;solar:HTMLElement;time:HTMLElement;ampm:HTMLElement;date:HTMLElement;relation:HTMLElement;offset:HTMLElement;work:HTMLElement;changeLabel:HTMLElement;meetingEnd:HTMLElement;homeOffset:HTMLElement|null}
export function mount(){
const {homeDefault,browserZone,state,defaults,cities,byId,clock,home,clean,instant,validInstant,lockedShare,sharedView,shareParam,browserHomeId,canon,detected,fallback,key}=createSession()
const {openDialog,syncWindowLayout}=mountDialogs()
const M=E.MIN,name=(c:Clock)=>zh()?c.zh:c.en,nonGeo=(c:Clock)=>c.type==="zone"||c.type==="fixed"
let shareInstant=0,shareIds:readonly string[]=[],sharedDuration:number|null=null,sharedMetadata:Metadata={},selectedMeeting:{start:number;duration:number;home:string;ids:string[];meta:Metadata}|null=null,shareFixedDuration=false;
function publicURL(kind:string){
 const url=new URL("?view=standalone",location.href);url.hash="";
 if(lockedShare){url.searchParams.set("atlas",shareParam!);return url.href;}
 if(kind!=="tool")url.searchParams.set("atlas",JSON.stringify(Q.sharePayload(state,shareInstant,clock("browser-local"),kind,shareIds,Q.shareOptions(kind,sharedDuration,shareFixedDuration).duration,sharedMetadata)));
 return url.href;
}
function syncShareOptions(){
 const config=Q.shareOptions($("share-kind").value,sharedDuration,shareFixedDuration);
 $("share-duration-field").hidden=!config.choose;
 $("share-duration-summary").hidden=!config.summary;
 $("share-duration-summary").textContent=config.summary?t("Meeting Duration: ","会议时长：")+config.duration+t(" Mins"," 分钟"):"";
 $("share-calendar").hidden=!config.calendar;
 return config;
}
function refreshShare(){
 syncShareOptions();const field=$("share-url"),status=$("share-dialog-status");
 try{field.value=publicURL($("share-kind").value);status.textContent="";}catch{field.value="";status.textContent=t("Unable to create link.","无法生成链接。");}
}
function localLabel(ms:number,id:string){
 const c=clock(id),p=E.local(ms,c,state.dst);
 return dateText(p)+" "+clockLabel(p)+" (UTC"+E.offsetLabel(E.effective(ms,c,state.dst))+")";
}
function selectedCityText(ms:number,ids:readonly string[],end:number|null=null){
 return ids.map(id=>name(clock(id))+": "+localLabel(ms,id)+(end===null?"":" – "+localLabel(end,id))).join("\n");
}
function downloadCalendar(start:number,end:number,ids:readonly string[],metadata:Metadata={}){
 const meta=Q.meetingMetadata(metadata);
 const data=Q.calendar({start,end,title:meta.title||"TimeAtlas Meeting",description:[meta.description,selectedCityText(start,ids,end)].filter(Boolean).join("\n\n"),uid:(globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random())+"@timeatlas",now:Date.now()});
 const url=URL.createObjectURL(new Blob([data],{type:"text/calendar;charset=utf-8"})),a=document.createElement("a");
 a.href=url;a.download="TimeAtlas-meeting.ics";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
async function copyOrShow(value:string,status:HTMLElement){
 try{await navigator.clipboard.writeText(value);status.textContent=t("Copied","已复制");}
 catch{const field=$("share-url");field.value=value;field.focus();field.select();status.textContent=t("Select and copy the text above.","请选择并复制上方文字。");}
}
function openShare(ms:number,ids:readonly string[],kind="tool",duration:number|null=null,metadata:Metadata={}){
 finishMotion();if(lockedShare){ms=lockedShare.instant;ids=lockedShare.ids;kind="time";duration=lockedShare.duration;metadata=lockedShare;}
 shareInstant=lockedShare?ms:Math.floor(ms/M)*M;shareIds=[...ids];sharedDuration=duration;sharedMetadata=Q.meetingMetadata(metadata);
 shareFixedDuration=!!lockedShare||duration!==null;
 $("share-kind").disabled=!!lockedShare;
 $("share-duration").querySelector<HTMLInputElement>('input[value="none"]')!.checked=true;
 $("share-kind").value=kind;refreshShare();openDialog("share-dialog");
}
$("share").onclick=()=>{
 const current=instant(),selection=selectedMeeting;
 if(selection&&selection.start===current&&selection.home===state.home&&selection.ids.every(id=>id===state.home||state.others.includes(id)))openShare(current,selection.ids,"time",selection.duration,selection.meta);
 else openShare(current,[state.home,...state.others],"tool",null);
};
$("share-kind").onchange=refreshShare;
$("share-duration").onchange=()=>{if(shareFixedDuration)return;const value=$("share-duration").querySelector<HTMLInputElement>("input:checked")?.value,d=Number(value);sharedDuration=[15,30,60,120].includes(d)?d:null;refreshShare();};
$("share-send").onclick=async()=>{
 refreshShare();const url=$("share-url").value;if(!url)return;
 if(navigator.share){try{await navigator.share({title:$("share-kind").value==="time"?(sharedMetadata.title||"TimeAtlas"):"TimeAtlas",url});return;}catch(error){if(error instanceof Error&&error.name==="AbortError")return;}}
 await copyOrShow(url,$("share-dialog-status"));
};
$("share-copy-times").onclick=()=>{const d=Q.shareOptions($("share-kind").value,sharedDuration,shareFixedDuration).duration;return copyOrShow(selectedCityText(shareInstant,shareIds,d===null?null:shareInstant+d*M),$("share-dialog-status"));};
$("share-calendar").onclick=()=>{
 const duration=Q.shareOptions($("share-kind").value,sharedDuration,shareFixedDuration).duration;
 if(duration===null)return;
 downloadCalendar(shareInstant,shareInstant+duration*M,shareIds,sharedMetadata);
};
$("share-close").onclick=()=>$("share-dialog").close();
$("shared-calendar").onclick=()=>{if(lockedShare?.duration)downloadCalendar(lockedShare.instant,lockedShare.instant+lockedShare.duration*M,lockedShare.ids,lockedShare);};
$("shared-reshare").onclick=()=>{if(lockedShare)openShare(lockedShare.instant,lockedShare.ids,"time",lockedShare.duration);};

$("shared-notice").hidden=shareParam===null;
document.body.classList.toggle("atlas-locked-share",!!lockedShare);
if(shareParam!==null&&!sharedView){$("shared-notice").querySelector(".en")!.textContent="Invalid shared link."; $("shared-notice").querySelector(".zh")!.textContent="无效的分享链接。";}
$("shared-exit").onclick=()=>{const url=new URL(location.href);url.searchParams.delete("atlas");location.replace(url.href);};
let storageFailed=false;
function persist(){G.syncGroup(state);if(sharedView)return;try{localStorage.setItem(key,JSON.stringify(state));storageFailed=false}catch{storageFailed=true}showStorage();}
function showStorage(){$("storage-status").textContent=storageFailed?t("Browser storage is unavailable. Settings may be lost when you close this page.","浏览器存储不可用，关闭页面后设置可能丢失。"):"";}
const locale=()=>zh()?"zh-CN":"en-US";
const pad=(n:number)=>String(n).padStart(2,"0");
function clockText(p:Wall){return pad(state.format===12?(p.hour%12||12):p.hour)+":"+pad(p.minute);}
function meridiem(p:Wall){return p.hour<12?t("AM","上午"):t("PM","下午");}
function clockLabel(p:Wall){return P.clockLabel(clockText(p),state.format===12?meridiem(p):"",zh());}
function dateText(p:Wall,short=false){return P.dateText(p,zh(),short);}
function dayDelta(p:Wall,base:Wall){return Math.round((E.utc({year:p.year,month:p.month,day:p.day})-E.utc({year:base.year,month:base.month,day:base.day}))/E.DAY);}
function dayRelation(delta:number){return delta===-1?t("Yesterday","昨天"):delta===1?t("Tomorrow","明天"):delta>1?"+"+delta+t(" days"," 天"):delta< -1?delta+t(" days"," 天"):"";}
function period(p:Wall){return p.hour<6||p.hour>=19?"night":p.hour<8?"dawn":p.hour>=17?"dusk":"day";}
const {ruler,selectTime,finishMotion,syncPlaybackButton,syncDock,measureDock,drawRuler,renderLockedShare,reducedMotion,playing,dragging,resetTap,disposeRuler}=mountRuler({state,home,instant,lockedShare,validInstant,localLabel,clockLabel,dateText,dayDelta,locale,persist,update,openDate})
const choose=(selection:import("./ports").Selection)=>{selectedMeeting=selection}
const {disposeMeeting}=mountMeeting({state,instant,lockedShare,clock,home,name,pad,dateText,clockLabel,localLabel,selectTime,finishMotion,openDialog,openShare,downloadCalendar,choose})
let painted=true
const bundles=new Map<string,Record<string,unknown>>()
function sky(c:Clock){return svg('svg',{class:'atlas-sky'})}
function loadSelected(){}
let cardRefs:CardRef[]=[],cardDrag:CardDrag|null=null,sortMode=false;
const cardGrid=$("cards");
const clockChanges=new Map<string,{until:number;change:Change}>();
function upcomingChange(city:Clock,now:number){
 if(Number.isInteger(city.fixedOffset))return null;
 const cached=clockChanges.get(city.zone);
 if(cached&&now<cached.until&&(!cached.change||cached.change.at>now))return cached.change;
 const change=C.nextChange(now,city);clockChanges.set(city.zone,{change,until:now+60*M});return change;
}
function clockChangeLabel(change:Change,now:number){
 const count=C.countdown(change,now);if(!count||!change)return "";
 const unit=({day:t(count.value===1?"day":"days","天"),hour:t(count.value===1?"hour":"hours","小时"),minute:t(count.value===1?"min":"mins","分钟")})[count.unit];
 const magnitude=Math.abs(change.delta),h=Math.floor(magnitude/60),m=magnitude%60;
 const delta=(change.delta>0?"+":"−")+(h?h+"h":"")+(m?m+"m":"");
 return zh()?("时钟变更 · "+count.value+unit+"后 · "+delta):("Clock change in "+count.value+" "+unit+" · "+delta);
}
function syncSky(){cardGrid.classList.toggle("atlas-show-solar",state.showSolar);cardGrid.classList.toggle("atlas-show-phase",state.showPhase);cardGrid.classList.toggle("atlas-animate-sky",state.animateSky);cardGrid.classList.toggle("atlas-sky-paused",document.hidden);}
function updateClockChanges(now=Date.now()){
 for(const {c,changeLabel} of cardRefs){
  if(!state.showDst||!state.dst){changeLabel.hidden=true;continue;}
  const change=upcomingChange(c,now),label=clockChangeLabel(change,now);
  changeLabel.hidden=!label;changeLabel.textContent=label;
  if(label&&change){const p=E.local(change.at,c,true);changeLabel.title=dateText(p)+" "+clockLabel(p)+" · UTC"+E.offsetLabel(change.from)+" → UTC"+E.offsetLabel(change.to);}
 }
}

let pendingRemoval:Removal|null=null;
const reflowAnimations=new Set<Animation>();
function cancelCardReflow(){
 for(const animation of reflowAnimations)animation.cancel();
 reflowAnimations.clear();
}
function reflowCards(before:Map<HTMLElement,DOMRect>|null,duration=260){
 if(!before||reducedMotion())return;
 for(const [card,from] of before){
  if(!card.isConnected||typeof card.animate!=="function")continue;
  const to=card.getBoundingClientRect(),dx=from.left-to.left,dy=from.top-to.top;
  if(Math.abs(dx)<.5&&Math.abs(dy)<.5)continue;
  const animation=card.animate([{transform:"translate3d("+dx+"px,"+dy+"px,0)"},{transform:"none"}],{duration,easing:"cubic-bezier(.32,.1,.2,1)"});
  reflowAnimations.add(animation);
  animation.finished.then(()=>reflowAnimations.delete(animation),()=>reflowAnimations.delete(animation));
 }
}
function captureCards(exclude:HTMLElement|null=null){return new Map(Array.from(cardGrid.querySelectorAll<HTMLElement>(":scope > .atlas-card")).filter(card=>card!==exclude).map(card=>[card,card.getBoundingClientRect()]));}
function completeCardRemoval(entry:Removal,animate=false){
 if(pendingRemoval!==entry)return;
 pendingRemoval=null;
 clearTimeout(entry.timer);
 entry.animation?.cancel();
 const a=entry.card;
 const remaining=Array.from(cardGrid.querySelectorAll<HTMLElement>(":scope > .atlas-card")).filter(card=>card!==a);
 const before=animate?new Map(remaining.map(card=>[card,card.getBoundingClientRect()])):null;
 a.remove();
 if(!before)return;
 reflowCards(before);
}
function finishCardRemovals(){
 if(pendingRemoval)completeCardRemoval(pendingRemoval);
 cancelCardReflow();
}
function removeCityCard(id:string,card:HTMLElement){
 if(lockedShare||sortMode||id===state.home||!state.others.includes(id))return;
 finishCardRemovals();
 // Persist immediately; animation is only presentation, never the deletion itself.
 state.others=state.others.filter(v=>v!==id);
 cardRefs=cardRefs.filter(ref=>ref.a!==card);
 persist();
 if(card.contains(document.activeElement)){
  const next=card.nextElementSibling||card.previousElementSibling;
  (next?.querySelector<HTMLElement>(".edit")||$("add")).focus({preventScroll:true});
 }
 if(reducedMotion()||typeof card.animate!=="function"){card.remove();update();return;}
 card.classList.add("atlas-removing");card.inert=true;card.setAttribute("aria-hidden","true");
 const entry:Removal={card,animation:null,timer:0};pendingRemoval=entry;
 const finish=()=>completeCardRemoval(entry,!reducedMotion());
 try{
  entry.animation=card.animate([
   {opacity:1,transform:"scale(1) translateY(0)"},
   {opacity:0,transform:"scale(.86) translateY(-10px)"}
  ],{duration:170,easing:"cubic-bezier(.32,.1,.2,1)",fill:"forwards"});
  entry.animation.finished.then(finish,()=>{});
  entry.timer=window.setTimeout(finish,220);
 }catch{completeCardRemoval(entry,false);}
 update();
}

function syncCompactView(){
 cardGrid.classList.toggle("atlas-compact",state.compact);
 $("compact").setAttribute("aria-pressed",String(!state.compact));
 $("compact").title=state.compact?t("Expand Cards","展开卡片"):t("Compress Cards","压缩卡片");
}
$("compact").onclick=()=>{
 finishCardRemovals();if(!playing())finishMotion();
 state.compact=!state.compact;
 syncCompactView();
 persist();update();
};
function setSortMode(on:boolean){
 if(lockedShare)on=false;
 finishCardRemovals();stopCardDrag(true);sortMode=on;
 cardGrid.classList.toggle("atlas-sort-mode",on);
 $("sort-label").textContent=on?t("Done","完成"):t("Sort","排序");
 $("sort").classList.toggle("primary",on);$("sort").setAttribute("aria-pressed",String(on));
 for(const id of ["settings","compact","share","add","groups-toggle","group-select","group-manage","profiles-open","meeting-open"] as const)$(id).disabled=on;
 for(const b of $("group-tabs").querySelectorAll<HTMLButtonElement>("button"))b.disabled=on;
 for(const card of cardGrid.querySelectorAll<HTMLElement>(":scope > .atlas-card")){
  const movable=card.dataset.cityId!==state.home;
  card.classList.toggle("atlas-movable",on&&movable);
  card.tabIndex=on&&movable?0:-1;
  for(const b of card.querySelectorAll<HTMLButtonElement>("button"))b.disabled=on||!!lockedShare&&!b.matches(".atlas-phase-slot,.atlas-sky-details");
 }
}
function stopCardDrag(commit=false){
 if(!cardDrag)return;
 const d=cardDrag;cardDrag=null;
 const before=d.active&&!reducedMotion()&&!document.hidden?captureCards():null;
 cancelCardReflow();
 if(d.frame)cancelAnimationFrame(d.frame);
 if(cardGrid.hasPointerCapture(d.pointer))cardGrid.releasePointerCapture(d.pointer);
 d.card.classList.remove("atlas-dragging");
 d.card.style.transform="";d.card.style.zIndex="";
 if(!commit){for(const card of d.originalNodes)cardGrid.append(card);reflowCards(before);return;}
 const order=Array.from(cardGrid.querySelectorAll<HTMLElement>(":scope > .atlas-card")).map(el=>el.dataset.cityId!).filter(id=>id!==state.home);
 if(order.length===state.others.length&&order.every(id=>state.others.includes(id))){state.others=order;persist();}
 reflowCards(before);
}
function positionCard(d:CardDrag){
 d.card.style.transform="";
 const rect=d.card.getBoundingClientRect();
 d.card.style.transform="translate3d("+(d.x-d.offsetX-rect.left)+"px,"+(d.y-d.offsetY-rect.top)+"px,0)";
}
function moveCardFrame(){
 const d=cardDrag;if(!d||!d.active)return;
 const dockTop=$("ruler").closest<HTMLElement>(".atlas-dock")!.getBoundingClientRect().top;
 if(d.y<70)window.scrollBy(0,-Math.min(18,(70-d.y)/3));
 else if(d.y>dockTop-60)window.scrollBy(0,Math.min(18,(d.y-dockTop+60)/3));
 // Hit-test the stable grid layout, not the moving visual animation.
 const grid=cardGrid.getBoundingClientRect();
 const target=Array.from(cardGrid.querySelectorAll<HTMLElement>(":scope > .atlas-card")).find(card=>card!==d.card&&d.x>=grid.left+card.offsetLeft&&d.x<grid.left+card.offsetLeft+card.offsetWidth&&d.y>=grid.top+card.offsetTop&&d.y<grid.top+card.offsetTop+card.offsetHeight);
 if(target&&target!==d.card&&target.parentElement===cardGrid&&target.dataset.cityId!==state.home&&target!==d.lastTarget){
  const nodes=Array.from(cardGrid.querySelectorAll<HTMLElement>(":scope > .atlas-card")),from=nodes.indexOf(d.card),to=nodes.indexOf(target);
  const before=captureCards(d.card);cancelCardReflow();
  if(from<to)target.after(d.card);else target.before(d.card);
  reflowCards(before,220);d.lastTarget=target;
 }else if(!target||target===d.card)d.lastTarget=null;
 positionCard(d);d.frame=requestAnimationFrame(moveCardFrame);
}
cardGrid.addEventListener("pointerdown",e=>{
 const card=targetOf(e).closest<HTMLElement>(".atlas-card");
 if(!sortMode||!card||card.dataset.cityId===state.home||e.button!==0||e.isPrimary===false||cardDrag)return;
 e.preventDefault();cancelCardReflow();const rect=card.getBoundingClientRect();
 cardDrag={card,pointer:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,offsetX:e.clientX-rect.left,offsetY:e.clientY-rect.top,originalNodes:Array.from(cardGrid.querySelectorAll<HTMLElement>(":scope > .atlas-card")),active:false,frame:0,lastTarget:null};
 cardGrid.setPointerCapture(e.pointerId);
});
cardGrid.addEventListener("pointermove",e=>{
 const d=cardDrag;if(!d||d.pointer!==e.pointerId)return;
 d.x=e.clientX;d.y=e.clientY;
 if(!d.active&&Math.hypot(d.x-d.startX,d.y-d.startY)<5)return;
 if(!d.active){d.active=true;d.card.classList.add("atlas-dragging");d.card.style.zIndex="5";positionCard(d);d.frame=requestAnimationFrame(moveCardFrame);}
});
cardGrid.addEventListener("pointerup",e=>{if(cardDrag?.pointer===e.pointerId)stopCardDrag(true);});
for(const event of ["pointercancel","lostpointercapture"] as const)cardGrid.addEventListener(event,e=>{if(cardDrag?.pointer===e.pointerId)stopCardDrag();});
cardGrid.addEventListener("keydown",e=>{
 if(!sortMode)return;
 if(e.key==="Escape"){setSortMode(false);return;}
 const card=targetOf(e).closest<HTMLElement>(".atlas-movable");if(!card||!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key))return;
 e.preventDefault();const i=state.others.indexOf(card.dataset.cityId!),next=i+(e.key==="ArrowUp"||e.key==="ArrowLeft"?-1:1);
 if(i<0||next<0||next>=state.others.length)return;
 const target=Array.from(cardGrid.querySelectorAll<HTMLElement>(":scope > .atlas-card")).find(el=>el.dataset.cityId===state.others[next]);
 const before=captureCards();cancelCardReflow();
 if(!target)return;if(next<i)target.before(card);else target.after(card);
 reflowCards(before,220);
 [state.others[i],state.others[next]]=[state.others[next]!,state.others[i]!];persist();card.focus({preventScroll:true});
});
$("sort").onclick=()=>setSortMode(!sortMode);
const cardIcons={
 calendar:"M8 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v3M7 2v4m9-4v4M3 9h12M22 16.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0M16.5 14v2.8l1.9 1.1",
 pencil:"M4 15.5 16 3.5a2.1 2.1 0 0 1 3 0L20.5 5a2.1 2.1 0 0 1 0 3l-12 12L3 21zM14 5.5l4.5 4.5",
 remove:"M6 6l12 12M18 6 6 18"
};
function setCardIcon(button:HTMLElement,icon:keyof typeof cardIcons,label:string){
 const graphic=svg("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":1.8,
  "stroke-linejoin":"round","stroke-linecap":"round","aria-hidden":"true"});
 graphic.append(svg("path",{d:cardIcons[icon]}));
 button.append(graphic);
 button.title=label;
 button.setAttribute("aria-label",label);
}
let skyFrame=0,localPoint:DevicePoint|null=null;
const darkSky=matchMedia("(prefers-color-scheme: dark)");
let detailCity:Clock|null=null
function observeCards(){}
function queueSky(){}
function skyDetails(){}
function diskIcon(){return svg('svg')}
function openSky(c:Clock){}
function addSolarRows(slot:HTMLElement,c:Clock){}
function localizeLandmark(landmark:HTMLElement,c:Clock){
 const landmarkText=zh()?(c.landmarkZh||"当地城市景观"):c.landmark;
 const parts=landmarkText.split(/\s*[·•]\s*|\s+\.\s+/).map(v=>v.trim()).filter(Boolean);
 landmark.title=landmarkText;landmark.classList.toggle("has-parts",parts.length>1);
 if(parts.length>1){
  const children=parts.slice(0,2).map(part=>{const line=document.createElement("span");line.className="atlas-landmark-part";line.textContent=part;return line;});
  landmark.replaceChildren(...children);
 }else landmark.textContent=landmarkText;
}
function localizeCards(){
 for(const ref of cardRefs){
  const {c,a}=ref,isHome=c.id===state.home,city=name(c),q=(s:string)=>a.querySelector<HTMLElement>(s)!;
  const title=q("h2"),trigger=title.querySelector(".atlas-city-details-trigger"),host=trigger||title;
  const node=Array.from(host.childNodes).find(n=>n.nodeType===3);
  if(node)node.textContent=city;else host.append(document.createTextNode(city));
  if(trigger)trigger.setAttribute("aria-label",t("City Details: ","城市详情：")+city);
  if(title.querySelector(".atlas-location-pin"))title.title=t("Using device location","使用设备定位");
  if(isHome){const mark=q(".atlas-home span");if(mark)setText(mark,nonGeo(c)?t("HOME CLOCK","当前时钟"):t("HOME CITY","当前城市"));}
  localizeLandmark(q(".atlas-landmark"),c);
  for(const [button,label] of [[q(".edit"),t("Set Date And Time For "+city,"设置"+city+"的日期时间")],[q(".modify"),isHome?t("Change Home City","修改当前城市"):t("Remove "+city,"移除"+city)]] as const){
   button.title=label;button.setAttribute("aria-label",label);
  }

 }
}
function renderCards(){
 if(localPoint&&localPoint.id!==state.home)localPoint=null;
 finishCardRemovals();stopCardDrag();
 const frag=document.createDocumentFragment();cardRefs=[];
 for(const id of [state.home,...state.others]){
  const c=clock(id), isHome=id===state.home, a=document.createElement("article");
  a.className="atlas-card";a.dataset.cityId=id;a.dataset.clockType=c.type||"city";a.innerHTML='<div class="atlas-card-top"><div><div class="atlas-clock-line"><div class="atlas-time"><span></span><small></small></div></div><div class="atlas-home"></div><div class="atlas-work-status" hidden></div><div class="atlas-meeting-end" hidden></div></div><div class="atlas-city"><h2></h2><div class="atlas-date"><span class="atlas-date-text"></span><span class="atlas-day-relation" hidden></span></div><div class="atlas-offset"></div><div class="atlas-city-note"></div><div class="atlas-city-contacts"></div><div class="atlas-clock-change" hidden></div></div></div><div class="atlas-card-actions"><span class="atlas-landmark"></span><div class="atlas-action-group"><button type="button" class="edit"></button><button type="button" class="modify"></button></div></div>';
  a.append(sky(c));if(c.bundle&&bundles.get(c.bundle)?.[id])a.dataset.art="ready";const q=(s:string)=>a.querySelector<HTMLElement>(s)!;
  q("h2").textContent=name(c);if(isHome&&localPoint?.id===id&&!sharedView){const pin=svg("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.9","stroke-linecap":"round","stroke-linejoin":"round",class:"atlas-location-pin","aria-hidden":"true"});pin.append(svg("path",{d:"M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"}),svg("circle",{cx:"12",cy:"10",r:"2.5"}));q("h2").prepend(pin);q("h2").title=t("Using device location","使用设备定位");}if(!lockedShare){const title=q("h2"),button=document.createElement("button");button.type="button";button.className="atlas-city-details-trigger";button.setAttribute("aria-label",t("City Details: ","城市详情：")+name(c));button.append(...title.childNodes);title.append(button);button.onclick=e=>{e.stopPropagation();if(!sortMode)openProfile(id);};}const pr=G.profile(state,id);q(".atlas-city-note").textContent=pr.note;q(".atlas-city-contacts").textContent=pr.contacts.join(" · ");if(isHome){const mark=q(".atlas-home"),house=svg("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.8","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true",class:"atlas-home-icon"}),label=document.createElement("span");house.append(svg("path",{d:"M3 10.5 12 3l9 7.5M5.5 9v11h13V9M10 20v-6h4v6"}));label.textContent=nonGeo(c)?t("HOME CLOCK","当前时钟"):t("HOME CITY","当前城市");mark.append(house,label);}const homeOffset=isHome?document.createElement("span"):null;if(homeOffset){homeOffset.className="atlas-home-time-offset";homeOffset.hidden=true;const amount=document.createElement("span"),caption=document.createElement("small");amount.className="atlas-home-offset-amount";caption.className="atlas-home-offset-caption";homeOffset.append(amount,caption);q(".atlas-clock-line").append(homeOffset);}localizeLandmark(q(".atlas-landmark"),c);
  const edit=q(".edit"),modify=q(".modify"),city=name(c);
  setCardIcon(edit,"calendar",t("Set Date And Time For "+city,"设置"+city+"的日期时间"));
  setCardIcon(modify,isHome?"pencil":"remove",isHome?t("Change Home City","修改当前城市"):t("Remove "+city,"移除"+city));
  if(lockedShare)q(".atlas-action-group").hidden=true;
  edit.onclick=()=>openDate(c);
  modify.onclick=()=>{if(lockedShare)return;if(isHome)openCity("home");else removeCityCard(id,a);};
  const solar=document.createElement("div");solar.className="atlas-solar";solar.classList.toggle("atlas-solar-home",isHome);addSolarRows(solar,c);q(".atlas-card-actions").before(solar);
  const phase=isHome?document.createElement("button"):null;
  if(phase){phase.type="button";phase.onclick=()=>openSky(c);phase.setAttribute("aria-label",name(c)+t(" · Sun & Moon"," · 日月详情"));phase.className="atlas-phase-slot";phase.append(diskIcon(),document.createTextNode(""));solar.append(phase);}
  cardRefs.push({c,a,phase,solar,time:q(".atlas-time span"),ampm:q(".atlas-time small"),date:q(".atlas-date-text"),relation:q(".atlas-day-relation"),offset:q(".atlas-offset"),work:q(".atlas-work-status"),changeLabel:q(".atlas-clock-change"),meetingEnd:q(".atlas-meeting-end"),homeOffset});frag.append(a);
 }
 $("cards").replaceChildren(frag);observeCards();loadSelected();syncSky();setSortMode(sortMode);
}
let lastDisplayMinute:number|null=null;

function syncTimeOffset(ms=instant()){
 const el=$("atlas-time-offset"),collapsed=$("atlas-collapsed-offset"),hide=state.live||!!lockedShare;
 el.hidden=hide||state.dockCollapsed;collapsed.hidden=hide||!state.dockCollapsed;
 const homeOffset=cardRefs.find(ref=>ref.homeOffset)?.homeOffset;
 if(homeOffset)homeOffset.hidden=hide;
 if(hide)return;
 const delta=Q.elapsedOffset(ms,Date.now()),parts=[],compactParts=[];
 // Relative elapsed time uses fixed 365-day years, not calendar anniversaries.
 const years=Math.floor(delta.days/365),days=delta.days%365;
 if(years){parts.push(years+t("y","年"));compactParts.push(years+t("y","年"));}
 if(days){parts.push(days+t("d","天"));compactParts.push(days+t("d","天"));}
 if(delta.hours){parts.push(delta.hours+t("h","时"));compactParts.push(delta.hours+t("h","时"));}
 if(delta.remainder||!parts.length){parts.push(delta.remainder+t("m","分"));compactParts.push(delta.remainder+t("m","分"));}
 const short=delta.minutes===0?t("0m","0分"):(delta.minutes<0?"−":"+")+parts.join(t(" ",""));
 const value=delta.minutes===0?t("Current minute","当前分钟"):short+t(" from now","(距今)");
 if(homeOffset){
  const amount=delta.minutes===0?t("0m","0分"):(delta.minutes<0?"−":"+")+compactParts.join(t(" ",""));
  setText(homeOffset.querySelector(".atlas-home-offset-amount"),amount);
  setText(homeOffset.querySelector(".atlas-home-offset-caption"),t("From Now","距离现在"));
  homeOffset.title=value;homeOffset.setAttribute("aria-label",value);
 }
 for(const label of [el,collapsed] as const){
  setText(label,value);if(label.title!==value)label.title=value;
  label.dataset.direction=delta.minutes<0?"past":delta.minutes>0?"future":"same";
 }
}
function update(force=true){
 queueSky();
 const stepLabel=state.step===1440?t("1 Day","1 天"):state.step>60?state.step/60+t(" Hours"," 小时"):state.step+t(state.step===1?" Min":" Mins"," 分钟");
 setText($("prev-step"),"− "+stepLabel);setText($("next-step"),"+ "+stepLabel);
 const ms=instant(), minute=Math.floor(ms/M);
 if(force||minute!==lastDisplayMinute){
  if(detailCity)skyDetails();
  lastDisplayMinute=minute;
  const base=E.effective(ms,home(),state.dst), homeParts=E.local(ms,home(),state.dst),now=Date.now();
  for(const {c,a,time,ampm,date,relation,offset,work,meetingEnd} of cardRefs){
   const p=E.local(ms,c,state.dst), o=E.effective(ms,c,state.dst);
   // Keep visual and screen reader order in sync when switching clock formats.
   if(zh()&&state.format===12){
    if(time.previousElementSibling!==ampm)time.before(ampm);
   }else if(time.nextElementSibling!==ampm)time.after(ampm);
   setText(time,clockText(p));setText(ampm,state.format===12?meridiem(p):"");setText(date,state.compact?P.compactDateText(p,E.local(now,c,state.dst).year,zh()):dateText(p));date.title=dateText(p);
   meetingEnd.hidden=!lockedShare?.duration;
   if(lockedShare?.duration){const end=E.local(ms+lockedShare.duration*M,c,state.dst);meetingEnd.textContent=t("Ends ","结束 ")+clockLabel(end)+(dayDelta(end,p)?" · "+dateText(end,true):"");}
   const delta=dayDelta(p,homeParts);setText(relation,dayRelation(delta));relation.hidden=delta===0;relation.title=relation.hidden?"":delta===-1?t("Yesterday","昨天"):delta===1?t("Tomorrow","明天"):t("Calendar date relative to home city","相对于当前城市的日期");if(!relation.hidden)relation.setAttribute("aria-label",delta===-1||delta===1?relation.title:dayRelation(delta));else relation.removeAttribute("aria-label");
   const abbr=Z.abbreviation(c,ms,state.dst);const offsetText=(state.offsetMode==="utc"?"UTC":(nonGeo(home())?t("Home ","当前时钟 "):t("Home ","当前城市 ")))+E.offsetLabel(state.offsetMode==="utc"?o:o-base);setText(offset,(abbr?abbr+" · ":"")+offsetText);const nextPeriod=period(p);if(a.dataset.period!==nextPeriod)a.dataset.period=nextPeriod;
   work.hidden=!state.showWork;if(state.showWork){const status=G.status(p,G.profile(state,c.id));work.dataset.status=status;work.textContent=({work:t("Working","工作中"),contact:t("Available","可联系"),rest:t("Rest","休息"),off:t("Day Off","休息日")})[status];}
  }
  if(force||state.live)updateClockChanges();
  $("dock-date").textContent=dateText(homeParts,!state.dockCollapsed);
  $("dock-date").title=dateText(homeParts);
  const p=homeParts, selected=clockLabel(p);
  $("ruler-selected").textContent=selected;$("collapsed-time").textContent=selected;
  ruler.setAttribute("aria-valuemin","0");ruler.setAttribute("aria-valuemax","1439");ruler.setAttribute("aria-valuenow",String(p.hour*60+p.minute));ruler.setAttribute("aria-valuetext",dateText(p)+" "+clockLabel(p));
 }
 const liveLabel=$("live-label");
 setText(liveLabel,playing()?t("Playing","播放中"):state.live?t("● Live","● 实时"):t("Fixed","固定"));
 liveLabel.title=playing()?t("Advances one step every second","每秒前进一个刻度"):state.live?t("Live time follows the current clock","实时跟随当前时间"):t("Fixed at the selected time","固定在选定时间");
 syncPlaybackButton();
 syncTimeOffset(ms);
 if(!lockedShare&&!state.dockCollapsed)drawRuler(ms);
 if(lockedShare)renderLockedShare();
}
function localizeOptions(){$("step").setAttribute("aria-label",t("Ruler Step","刻度步长"));for(const option of document.querySelectorAll<HTMLOptionElement>("#settings-dialog option[data-en], #step option[data-en], #share-kind option[data-en]"))option.textContent=zh()?option.dataset.zh!:option.dataset.en!;}
function syncTypography(){
 const mode=P.typography(state.typography);document.documentElement.dataset.atlasTypography=mode;
 for(const radio of $("typography-options").querySelectorAll<HTMLInputElement>('input[name="atlas-typography"]'))radio.checked=radio.value===mode;
}
function syncSettings(){
 syncTypography();
 syncCompactView();syncDock();localizeOptions();syncGroups();syncSky();$("show-work").checked=state.showWork;$("show-solar").checked=state.showSolar;$("show-phase").checked=state.showPhase;$("show-dst").checked=state.showDst;$("animate-sky").checked=state.animateSky; $("step").value=String(state.step);$("hour-format").value=String(state.format);$("dst").checked=state.dst;$("offset-mode").value=state.offsetMode;
}
function openSettings(){if(lockedShare)return;finishMotion();syncSettings();for(const section of $("settings-dialog").querySelectorAll<HTMLDetailsElement>(".atlas-settings-fold"))section.open=false;openDialog("settings-dialog");
}
$("sky-show-phase").onchange=()=>{state.showPhase=$("sky-show-phase").checked;$("show-phase").checked=state.showPhase;syncSky();persist();update();};
$("sky-show-solar").onchange=()=>{state.showSolar=$("sky-show-solar").checked;$("show-solar").checked=state.showSolar;syncSky();persist();update();};
for(const section of $("settings-dialog").querySelectorAll<HTMLDetailsElement>(".atlas-settings-fold"))section.addEventListener("toggle",()=>{
 if(!section.open||!$("settings-dialog").open)return;
 requestAnimationFrame(()=>{
  if(!section.open||!$("settings-dialog").open)return;
  const body=$("settings-dialog").querySelector(".atlas-dialog-body")!,b=body.getBoundingClientRect(),s=section.getBoundingClientRect();
  if(s.height>b.height-16)body.scrollTop+=s.top-b.top-8;
  else if(s.bottom>b.bottom-8)body.scrollTop+=s.bottom-b.bottom+8;
  else if(s.top<b.top+8)body.scrollTop+=s.top-b.top-8;
 });
});
$("settings").onclick=openSettings;$("settings-close").onclick=()=>$("settings-dialog").close();
for(const id of ["step","hour-format","dst","offset-mode","show-work","show-solar","show-phase","show-dst","animate-sky"] as const){
 $(id).onchange=()=>{
 state.step=Number($("step").value)
 state.format=$("hour-format").value==="12"?12:24
 state.offsetMode=$("offset-mode").value==="utc"?"utc":"home"
 state.dst=$("dst").checked
 state.showWork=$("show-work").checked
 state.showSolar=$("show-solar").checked
 state.showPhase=$("show-phase").checked
 state.showDst=$("show-dst").checked
 state.animateSky=$("animate-sky").checked
 syncSky();persist();update()
 }}


$("typography-options").addEventListener("change",event=>{
 const input=event.target;if(!(input instanceof HTMLInputElement)||input.name!=="atlas-typography"||!input.checked||!P.typographyModes.includes(input.value))return;
 state.typography=input.value;syncTypography();persist();update();
 // Re-measure after the selected local font has finished loading.
 if(document.fonts?.ready)document.fonts.ready.then(()=>{measureDock();update();});
});
let pendingBackup:Groups|null=null;
const backupStatus=$("backup-status");
$("backup-export").onclick=()=>{
 try{
  G.syncGroup(state);const data={app:"TimeAtlas",schemaVersion:2,groups:state.groups,activeGroup:state.activeGroup};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+"\n"],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download="TimeAtlas-settings-"+new Date().toISOString().slice(0,10)+".json";document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  backupStatus.textContent=t("Settings export requested.","已发起设置文件导出。");
 }catch{backupStatus.textContent=t("Could not export settings.","无法导出设置。");}
};
$("backup-import").disabled=sharedView;
$("backup-import").onclick=()=>{if(sharedView)return;$("backup-file").value="";$("backup-file").click();};
$("backup-file").onchange=async()=>{
 const file=$("backup-file").files?.[0];if(!file)return;
 pendingBackup=null;backupStatus.textContent="";
 try{
  if(file.size>8*1024*1024)throw new Error("size");
  const raw=JSON.parse(await file.text()),has=(id:string)=>byId.has(id);
  if(raw?.app!=="TimeAtlas"||raw.schemaVersion!==2)throw Error("schema");
  const validated=G.validateGroups(raw,has);
  pendingBackup=validated;
  $("backup-summary").textContent=t("Groups: ","分组：")+validated.groups.length+t(" · Active: "," · 当前：")+validated.groups.find(g=>g.id===validated.activeGroup)!.name;
  openDialog("backup-dialog");
 }catch{backupStatus.textContent=t("Invalid or unsupported TimeAtlas backup. Existing settings were not changed.","无效或不受支持的 TimeAtlas 备份，现有设置未改变。");}
};
$("backup-cancel").onclick=()=>$("backup-dialog").close();
$("backup-dialog").addEventListener("close",()=>{pendingBackup=null;});
$("backup-confirm").onclick=()=>{
 if(!pendingBackup||sharedView)return;
 finishMotion();
 const next={...state,...pendingBackup};G.applyGroup(next,next.activeGroup);
 try{localStorage.setItem(key,JSON.stringify(next));}
 catch{backupStatus.textContent=t("Browser storage is unavailable. Settings were not restored.","浏览器存储不可用，设置未恢复。");$("backup-dialog").close();return;}
 autoLocationSerial++;pendingLocationReview=null;localPoint=null;Object.assign(state,next);storageFailed=false;showStorage();syncSettings();renderCards();update();$("backup-dialog").close();refreshHomeLocation();
 backupStatus.textContent=t("Settings restored.","设置已恢复。");
};
let groupBarOpen=false,renamingGroup:string|null=null;
function syncGroupBar(){
 $("group-bar").hidden=!groupBarOpen;
 $("groups-toggle").setAttribute("aria-expanded",String(groupBarOpen));
 const label=groupBarOpen?t("Hide Groups","隐藏分组"):t("Show Groups","显示分组");
 $("groups-toggle").title=label;$("groups-toggle").setAttribute("aria-label",label);
 for(const [id,en,cn] of [["profiles-open","City Details","城市设置"],["meeting-open","Plan Meeting","会议规划"]] as const){
  $(id).title=t(en,cn);$(id).setAttribute("aria-label",t(en,cn));
 }
}
$("groups-toggle").onclick=()=>{if(lockedShare)return;groupBarOpen=!groupBarOpen;syncGroupBar();};
function syncGroups(){
 const select=$("group-select"),tabs=$("group-tabs");select.replaceChildren();tabs.replaceChildren();
 const quick=state.groups.length<=5;
 select.hidden=quick;tabs.hidden=!quick;tabs.setAttribute("aria-label",t("City Group","城市分组"));
 for(const g of state.groups){
  const o=document.createElement("option");o.value=g.id;o.textContent=g.name;select.append(o);
  if(quick){
   const b=document.createElement("button");b.type="button";b.className="atlas-btn atlas-group-tab";
   b.textContent=g.name;b.title=g.name;b.setAttribute("aria-pressed",String(g.id===state.activeGroup));b.disabled=select.disabled;
   b.onclick=()=>{if(!select.disabled&&!lockedShare)switchGroup(g.id);};tabs.append(b);
  }
 }
 select.value=state.activeGroup;select.setAttribute("aria-label",t("City Group","城市分组"));syncGroupBar();
}
function switchGroup(id:string){
 if(id===state.activeGroup)return;
 finishMotion();finishCardRemovals();G.syncGroup(state);G.applyGroup(state,id);localPoint=null;if(state.homeMode==="browser"){state.home=browserHomeId(state.home);clean();}persist();syncSettings();renderCards();update();refreshHomeLocation();
}
$("group-select").onchange=()=>switchGroup($("group-select").value);
function groupError(message:string){$("group-status").textContent=message;}
function groupButton(parent:HTMLElement,label:string,action:()=>void,{danger=false,disabled=false,primary=false}={}){
 const b=document.createElement("button");b.type="button";b.className="atlas-btn"+(danger?" atlas-danger":"")+(primary?" primary":"");b.textContent=label;b.disabled=disabled;b.onclick=action;parent.append(b);return b;
}
function groupForm(){
 G.syncGroup(state);const list=$("group-list");list.replaceChildren();
 $("group-new").disabled=state.groups.length>=30;
 for(const g of state.groups){
  const active=g.id===state.activeGroup,row=document.createElement("article"),head=document.createElement("div"),actions=document.createElement("div");
  row.className="atlas-group-row";row.classList.toggle("is-active",active);head.className="atlas-group-row-head";actions.className="atlas-group-row-actions";
  if(renamingGroup===g.id){
   const input=document.createElement("input");input.type="text";input.maxLength=60;input.value=g.name;input.setAttribute("aria-label",t("Group Name","分组名称"));head.append(input);
   const save=()=>{const label=input.value.trim();if(!label){groupError(t("Enter a group name.","请输入分组名称。"));return;}g.name=label;renamingGroup=null;persist();syncGroups();groupError("");groupForm();};
   groupButton(actions,t("Save","保存"),save,{primary:true});
   groupButton(actions,t("Cancel","取消"),()=>{renamingGroup=null;groupError("");groupForm();});
   input.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();save();}});
  }else{
   const label=document.createElement("div");label.className="atlas-group-row-name";
   const title=document.createElement("strong");title.textContent=g.name;
   const count=document.createElement("small");count.textContent=(1+g.config.others.length)+t(1+g.config.others.length===1?" city":" cities"," 个城市");
   label.append(title,count);head.append(label);
   if(active){const current=document.createElement("span");current.className="atlas-group-current";current.textContent=t("Current","当前");head.append(current);}
   else groupButton(head,t("Switch","切换"),()=>{switchGroup(g.id);renamingGroup=null;groupError("");groupForm();});
   groupButton(actions,t("Rename","重命名"),()=>{renamingGroup=g.id;groupError("");groupForm();list.querySelector<HTMLInputElement>("input")?.focus();});
   groupButton(actions,t("Duplicate","复制"),()=>addGroup(g),{disabled:state.groups.length>=30});
   groupButton(actions,t("Delete","删除"),()=>deleteGroup(g),{danger:true,disabled:state.groups.length<2});
  }
  row.append(head,actions);list.append(row);
 }
}
$("group-manage").onclick=()=>{finishMotion();renamingGroup=null;$("group-name").value="";groupError("");groupForm();openDialog("group-dialog");};
$("group-close").onclick=()=>$("group-dialog").close();
function addGroup(source:Group|null=null){
 if(state.groups.length>=30)return;
 const suffix=t(" copy"," 副本"),label=source?source.name.slice(0,60-suffix.length)+suffix:$("group-name").value.trim();
 if(!label){groupError(t("Enter a group name.","请输入分组名称。"));return;}
 G.syncGroup(state);
 const config=source?G.snapshot(source.config):G.snapshot(state);
 if(!source){config.others=[];config.profiles={};config.showDst=true;config.showSolar=true;config.showPhase=false;config.animateSky=true;}
 const id="g-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,9);
 state.groups.push({id,name:label,config});switchGroup(id);renamingGroup=null;$("group-name").value="";groupError("");groupForm();
}
$("group-new").onclick=()=>addGroup();
$("group-name").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();addGroup();}});
function deleteGroup(g:Group){
 if(state.groups.length<2||!window.confirm(t("Delete group "+g.name+" and its city settings?","删除分组「"+g.name+"」及其城市设置？")))return;
 finishMotion();G.syncGroup(state);
 state.groups=state.groups.filter(item=>item.id!==g.id);
 if(state.activeGroup===g.id){saveLocationAnchor(null);autoLocationSerial++;pendingLocationReview=null;localPoint=null;G.applyGroup(state,state.groups[0]!.id);if(state.homeMode==="browser"){state.home=browserHomeId(state.home);clean();}refreshHomeLocation();}
 persist();syncSettings();renderCards();update();renamingGroup=null;groupError("");groupForm();
}
const timeField=(n:number)=>pad(Math.floor(n/60))+":"+pad(n%60);
function parseMinute(s:string){return /^\d{2}:\d{2}$/.test(s)?Number(s.slice(0,2))*60+Number(s.slice(3)):NaN;}
const lines=(s:string)=>s.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
function fillProfile(){
 const pr=G.profile(state,$("profile-city").value);
 $("profile-note").value=pr.note;$("profile-contacts").value=pr.contacts.join("\n");
 for(const [id,n] of [["work-start",pr.start],["work-end",pr.end],["contact-start",pr.contactStart],["contact-end",pr.contactEnd]] as const)$(id).value=timeField(n);
 $("profile-days").replaceChildren();
 for(const day of [1,2,3,4,5,6,0] as const){const l=document.createElement("label"),b=document.createElement("input");b.type="checkbox";b.value=String(day);b.checked=pr.days.includes(day);l.append(b,document.createTextNode((zh()?["日","一","二","三","四","五","六"]:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"])[day]!));$("profile-days").append(l);}
 $("profile-rest").value=pr.restDates.join("\n");$("profile-status").textContent="";
}
function openProfile(fixedId:string|null=null){
 if(lockedShare)return;
 const ids=[state.home,...state.others];if(fixedId!==null&&!ids.includes(fixedId))return;
 finishMotion();const select=$("profile-city");select.replaceChildren();select.disabled=fixedId!==null;
 for(const id of ids){const o=document.createElement("option");o.value=id;o.textContent=name(clock(id));select.append(o);}
 if(fixedId!==null)select.value=fixedId;
 fillProfile();openDialog("profile-dialog");
}
$("profiles-open").onclick=()=>openProfile();
$("profile-city").onchange=fillProfile;
$("profile-cancel").onclick=()=>$("profile-dialog").close();
$("profile-save").onclick=()=>{
 try{
  const pr=G.validateProfile({note:$("profile-note").value.trim(),contacts:lines($("profile-contacts").value),start:parseMinute($("work-start").value),end:parseMinute($("work-end").value),contactStart:parseMinute($("contact-start").value),contactEnd:parseMinute($("contact-end").value),days:Array.from($("profile-days").querySelectorAll<HTMLInputElement>("input:checked"),b=>+b.value),restDates:[...new Set(lines($("profile-rest").value))]});
  state.profiles[$("profile-city").value]=pr;persist();renderCards();update();$("profile-dialog").close();
 }catch{$("profile-status").textContent=t("Check the time ranges, contact lengths and dates.","请检查时间范围、联系人长度和日期格式。");}
};
const resetInputs=()=>Array.from($("reset-options").querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
function syncReset(){$("reset-confirm").disabled=!resetInputs().some(b=>b.checked);}
$("reset-cities").onclick=()=>{
 for(const b of resetInputs())b.checked=false;
 $("reset-groups-choice").disabled=state.groups.length<2;
 syncReset();openDialog("reset-dialog");
};
$("reset-options").addEventListener("change",syncReset);
$("reset-select-all").onclick=()=>{
 const boxes=resetInputs().filter(b=>b.value!=="groups"&&!b.disabled),all=boxes.every(b=>b.checked);
 for(const b of boxes)b.checked=!all;syncReset();
};
$("reset-cancel").onclick=()=>$("reset-dialog").close();
$("reset-confirm").onclick=()=>{
 const selected=new Set(resetInputs().filter(b=>b.checked&&!b.disabled).map(b=>b.value));
 if(!selected.size)return;
 if(selected.has("groups")&&!window.confirm(t("Permanently delete every other group?","永久删除当前分组以外的所有分组？")))return;
 finishMotion();finishCardRemovals();
 if(selected.has("home")){saveLocationAnchor(null);autoLocationSerial++;pendingLocationReview=null;localPoint=null;}G.resetItems(state,defaults,selected,Date.now());clean();
 if(selected.has("time")){selectedMeeting=null;resetTap();}
 persist();syncSettings();renderCards();update();$("reset-dialog").close();
};
const recentCityKey=key+"-recent-cities";
let recentCityIds:string[]=[];
try{recentCityIds=Q.recentCities(JSON.parse(localStorage.getItem(recentCityKey)||"[]"),[],id=>byId.has(id));}catch{}
const popularCityIds=["new-york","london","tokyo","shanghai","hong-kong","singapore","paris","dubai","los-angeles","sydney"];
function rememberCities(ids:readonly string[]){
 if(sharedView||!ids.length)return;
 recentCityIds=Q.recentCities(recentCityIds,[...ids].reverse(),id=>byId.has(id));
 try{localStorage.setItem(recentCityKey,JSON.stringify(recentCityIds));}catch{}
}
let cityMode="add",cityCategory="cities",draftCities:string[]=[],homeDraftMode:Config["homeMode"]="browser",homeDraftId:string|null=null,homeDraftPoint:DevicePoint|null=null,homeRequest=0;
function distanceKm(a:Site,b:Site){
 const rad=Math.PI/180,h=Math.sin((b.lat-a.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((b.lon-a.lon)*rad/2)**2;
 return 12742*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));
}
function nearbyHomeCities(lat:number,lon:number){
 return cities.filter(c=>Number.isFinite(c.lat)&&Number.isFinite(c.lon)).map(c=>({c,km:distanceKm({lat,lon},c)})).sort((a,b)=>a.km-b.km).slice(0,5);
}
const locationAnchorKey=()=>key+"-location-anchor-"+state.activeGroup;
function readLocationAnchor(){try{const a=JSON.parse(localStorage.getItem(locationAnchorKey())||"null");return a?.id===state.home&&Number.isFinite(a.lat)&&Number.isFinite(a.lon)&&Math.abs(a.lat)<=90&&Math.abs(a.lon)<=180?a:null;}catch{return null;}}
function saveLocationAnchor(p:Site|null){if(sharedView)return;try{if(p)localStorage.setItem(locationAnchorKey(),JSON.stringify({id:state.home,lat:+p.lat.toFixed(3),lon:+p.lon.toFixed(3)}));else localStorage.removeItem(locationAnchorKey());}catch{}}
let autoLocationSerial=0,pendingLocationReview:{id:string;group:string;km:number;point:DevicePoint}|null=null;
function showLocationReview(){
 const review=pendingLocationReview;
 if(!review)return;
 if(state.homeMode!=="location"||state.home!==review.id||state.activeGroup!==review.group){pendingLocationReview=null;return;}
 if(document.querySelector("dialog[open]"))return;
 $("location-review-message").textContent=t("Your location has changed. You are about "+Math.round(review.km)+" km from "+name(home())+". Choose a nearby city or keep your current city.","你的位置已发生变化，距离"+name(home())+"约 "+Math.round(review.km)+" 公里。请选择附近城市，或保留当前城市。");
 openDialog("location-review-dialog");
}
function refreshHomeLocation(){
 const serial=++autoLocationSerial,group=state.activeGroup,id=state.home;
 pendingLocationReview=null;
 if(sharedView||state.homeMode!=="location"||!navigator.geolocation)return;
 navigator.geolocation.getCurrentPosition(({coords})=>{
  if(serial!==autoLocationSerial||state.activeGroup!==group||state.home!==id||state.homeMode!=="location")return;
  const lat=coords.latitude,lon=coords.longitude;
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return;
  localPoint={id,lat,lon,zone:home().zone};
  if(home().type!=="city")return;const anchor=readLocationAnchor(),c=home();if(c.type!=="city")return;const km=distanceKm(localPoint,c),nearby=nearbyHomeCities(lat,lon),outside=!nearby.some(x=>x.c.id===id);
  if(Number.isFinite(km)&&km>100&&(anchor?distanceKm(anchor,localPoint)>50&&(outside||km-distanceKm(anchor,c)>50):outside)){
   pendingLocationReview={id,group,km,point:localPoint};showLocationReview();
  }else if(!anchor)saveLocationAnchor(localPoint);
  renderCards();update();
 },()=>{}, {maximumAge:0,timeout:12000});
}
$("location-keep").onclick=()=>{if(pendingLocationReview)saveLocationAnchor(pendingLocationReview.point);pendingLocationReview=null;$("location-review-dialog").close();};
$("location-reselect").onclick=()=>{
 const review=pendingLocationReview;pendingLocationReview=null;$("location-review-dialog").close();
 if(!review)return;openCity("home");homeDraftMode="location";homeDraftPoint=review.point;homeDraftId=nearbyHomeCities(review.point.lat,review.point.lon).some(x=>x.c.id===state.home)?state.home:null;syncHomePicker();
};
$("location-review-dialog").addEventListener("cancel",e=>{e.preventDefault();$("location-keep").click();});
for(const dialog of document.querySelectorAll("dialog"))dialog.addEventListener("close",()=>{if(pendingLocationReview)queueMicrotask(showLocationReview);});
function syncHomePicker(){
 const isHome=cityMode==="home",manual=!isHome||homeDraftMode==="manual";
 $("home-source").hidden=!isHome;$("home-browser").hidden=!isHome||homeDraftMode!=="browser";$("home-location").hidden=!isHome||homeDraftMode!=="location";$("city-manual").hidden=!manual;
 for(const b of $("home-source").querySelectorAll<HTMLButtonElement>("button"))b.setAttribute("aria-pressed",String(b.dataset.source===homeDraftMode));
 const c=clock(homeDefault);
 $("home-browser-zone").textContent=browserZone+" · UTC"+E.offsetLabel(E.effective(instant(),c,state.dst));
 $("home-browser-city").textContent=name(clock(browserHomeId(homeDraftId)));
 const browserList=$("home-browser-cities");browserList.replaceChildren();
 const matches=cities.filter(city=>E.canonical(city.zone)===canon);
 for(const city of matches.length?matches:[c]){
  const b=document.createElement("button"),label=document.createElement("span"),info=document.createElement("small"),check=document.createElement("span");
  b.type="button";b.className="atlas-btn city-option";b.setAttribute("aria-pressed",String(city.id===homeDraftId));b.classList.toggle("city-selected",city.id===homeDraftId);
  label.textContent=name(city);info.textContent="UTC"+E.offsetLabel(E.effective(instant(),city,state.dst));check.className="atlas-city-check";check.textContent="✓";check.hidden=city.id!==homeDraftId;check.setAttribute("aria-hidden","true");b.append(label,info,check);b.onclick=()=>{homeDraftId=city.id;syncHomePicker();};browserList.append(b);
 }
 $("home-location-result").textContent=homeDraftPoint?t("Latitude: ","纬度：")+homeDraftPoint.lat.toFixed(5)+" · "+t("Longitude: ","经度：")+homeDraftPoint.lon.toFixed(5):"";
 const list=$("home-nearby");list.replaceChildren();list.hidden=!homeDraftPoint;$("home-nearby-title").hidden=!homeDraftPoint;
 if(homeDraftPoint)for(const {c,km} of nearbyHomeCities(homeDraftPoint.lat,homeDraftPoint.lon)){
  const b=document.createElement("button"),label=document.createElement("span"),info=document.createElement("small"),check=document.createElement("span");
  b.type="button";b.className="atlas-btn city-option";b.setAttribute("aria-pressed",String(c.id===homeDraftId));b.classList.toggle("city-selected",c.id===homeDraftId);
  label.textContent=name(c);info.textContent=(km<10?km.toFixed(1):Math.round(km))+" km · UTC"+E.offsetLabel(E.effective(instant(),c,state.dst));check.className="atlas-city-check";check.textContent="✓";check.hidden=c.id!==homeDraftId;check.setAttribute("aria-hidden","true");
  b.append(label,info,check);b.onclick=()=>{if(!homeDraftPoint)return;homeDraftId=c.id;homeDraftPoint={...homeDraftPoint,id:c.id,zone:c.zone};syncHomePicker();};list.append(b);
 }
 $("city-save").disabled=isHome&&homeDraftMode==="location"&&(!homeDraftPoint||!homeDraftId);
}
$("home-source").onclick=e=>{
 const b=targetOf(e).closest<HTMLElement>("button[data-source]");if(!b)return;
 homeRequest++;$("home-locate").disabled=false;const mode=b.dataset.source;if(mode!=="manual"&&mode!=="browser"&&mode!=="location")return;homeDraftMode=mode;homeDraftId=homeDraftMode==="browser"?browserHomeId(state.home):homeDraftMode==="manual"?state.home:null;homeDraftPoint=null;
 syncHomePicker();if(homeDraftMode==="manual")renderCities();
};
$("home-locate").onclick=()=>{
 const serial=++homeRequest,b=$("home-locate");
 const fail=()=>{if(serial!==homeRequest)return;b.disabled=false;$("home-location-result").textContent=t("Location unavailable. Your home clock is unchanged.","无法获取定位，当前时钟保持不变。");};
 if(!navigator.geolocation)return fail();b.disabled=true;homeDraftId=null;homeDraftPoint=null;syncHomePicker();
 navigator.geolocation.getCurrentPosition(({coords})=>{
  if(serial!==homeRequest||!$("city-dialog").open||homeDraftMode!=="location")return;
  const lat=coords.latitude,lon=coords.longitude;
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return fail();
  if(!nearbyHomeCities(lat,lon).length)return fail();
  homeDraftId=null;homeDraftPoint={lat,lon,id:"",zone:""};b.disabled=false;syncHomePicker();
 },fail,{maximumAge:60000,timeout:12000});
};
function syncCityCategory(){for(const b of $("city-category").querySelectorAll<HTMLButtonElement>("button"))b.setAttribute("aria-pressed",String(b.dataset.category===cityCategory));}
function openCity(mode:string){
 if(lockedShare)return;
 finishMotion();cityMode=mode;draftCities=[...state.others];cityCategory=mode==="home"?(home().type==="zone"?"zones":home().type==="fixed"?"utc":"cities"):"cities";syncCityCategory();
 $("city-title").textContent=mode==="home"?t("Choose Home Clock","选择当前时钟"):t("Add Clocks","添加时钟");
 homeRequest++;$("home-locate").disabled=false;homeDraftMode=state.homeMode;homeDraftId=homeDraftMode==="browser"?browserHomeId(state.home):state.home;homeDraftPoint=homeDraftMode==="location"&&localPoint?.id===state.home?localPoint:null;$("city-save").hidden=false;syncHomePicker();$("city-search").value="";$("city-results").scrollTop=0;renderCities();openDialog("city-dialog");
}
function renderCities(){
 const query=$("city-search").value.trim().toLowerCase(),list=$("city-results"),ms=instant(),scroll=list.scrollTop;list.replaceChildren();
 const cityList=cityMode==="home"&&!detected?[fallback,...cities]:cities;
 const available=cityCategory==="zones"?Z.regional:cityCategory==="utc"?Z.fixed:cityList,byAvailable=new Map(available.map(c=>[c.id,c]));
 const sections:{label:string;items:Clock[]}[]=[],used=new Set<string>();
 function section(label:string,items:(Clock|undefined)[]){
  const unique=items.filter((c):c is Clock=>!!c&&!used.has(c.id));
  for(const c of unique)used.add(c.id);
  if(unique.length)sections.push({label,items:unique});
 }
 if(query)section(t("Search Results","搜索结果"),available.filter(c=>Z.matches(c,query)));
 else{
  section(t("Recently Used","最近使用"),recentCityIds.map(id=>byAvailable.get(id)));
  if(cityCategory==="cities")section(t("Popular Cities","常用城市"),popularCityIds.map(id=>byAvailable.get(id)));
  section(cityCategory==="zones"?t("Regional Time Zones","地区时区"):cityCategory==="utc"?t("Fixed Offsets (No DST)","固定偏移（无夏令时）"):t("All Cities","全部城市"),available);
 }
 for(const {label:heading,items} of sections){
  const h=document.createElement("h3");h.className="atlas-city-section-title";h.textContent=heading;list.append(h);
  for(const c of items){
  const b=document.createElement("button");b.type="button";b.className="atlas-btn city-option";
  const label=document.createElement("span"),info=document.createElement("small"),check=document.createElement("span");
  label.textContent=name(c)+(c.type==="zone"?" ("+c.alias+")":"");const abbr=Z.abbreviation(c,ms,state.dst);info.textContent=c.type==="fixed"?t("Fixed","固定"):(abbr?abbr+" · ":"")+"UTC"+E.offsetLabel(E.effective(ms,c,state.dst));if(c.type==="zone")label.title=c.zone;check.className="atlas-city-check";check.textContent="✓";check.setAttribute("aria-hidden","true");
  const fixed=cityMode==="add"&&c.id===state.home,selected=cityMode==="home"?c.id===homeDraftId:fixed||draftCities.includes(c.id);
  b.classList.toggle("city-selected",selected);b.disabled=fixed;
  if(cityMode==="add"){b.setAttribute("aria-pressed",String(selected));check.hidden=!selected;b.append(label,info,check);if(fixed)info.textContent+=t(" · Home"," · 当前城市");}else{b.setAttribute("aria-pressed",String(selected));check.hidden=!selected;b.append(label,info,check);}
  b.onclick=()=>{
   if(cityMode==="home"){homeDraftId=c.id;renderCities();return;}
   if(c.id===state.home)return;
   const i=draftCities.indexOf(c.id);if(i>=0)draftCities.splice(i,1);else draftCities.push(c.id);
   const checked=draftCities.includes(c.id);b.classList.toggle("city-selected",checked);b.setAttribute("aria-pressed",String(checked));check.hidden=!checked;
  };
  list.append(b);
  }
 }
 if(!list.children.length){const p=document.createElement("p");p.className="hint";p.textContent=t("No matching clock.","没有匹配的时钟。");list.append(p);}
 list.scrollTop=scroll;
}
$("city-save").onclick=()=>{if(cityMode==="home"){const id=homeDraftMode==="browser"?browserHomeId(homeDraftId):homeDraftId;if(!id||!byId.has(id)||homeDraftMode==="location"&&!homeDraftPoint)return;state.homeMode=homeDraftMode;state.home=id;autoLocationSerial++;pendingLocationReview=null;localPoint=homeDraftMode==="location"?homeDraftPoint:null;saveLocationAnchor(localPoint);rememberCities([id]);clean();persist();$("city-dialog").close();renderCards();update();return;}rememberCities(draftCities.filter(id=>!state.others.includes(id)));state.others=[...draftCities];clean();persist();$("city-dialog").close();renderCards();update();};
$("city-dialog").addEventListener("close",()=>{draftCities=[];homeRequest++;homeDraftPoint=null;});
$("city-category").addEventListener("click",event=>{const b=targetOf(event).closest<HTMLElement>("button[data-category]");if(!b)return;cityCategory=b.dataset.category!;syncCityCategory();$("city-results").scrollTop=0;renderCities();});
$("add").onclick=()=>openCity("add");$("city-close").onclick=()=>$("city-dialog").close();$("city-search").oninput=()=>{$("city-results").scrollTop=0;renderCities();};
let dateCity:Clock|null=null,dateChoices:number[]=[];
function openDate(c:Clock){if(lockedShare)return;finishMotion();dateCity=c;$("date-title").textContent=name(c);$("date-value").value=E.inputValue(E.local(instant(),c,state.dst));refreshDate();openDialog("date-dialog");}
function refreshDate(){if(!dateCity)return;
 const p=E.parseInput($("date-value").value);dateChoices=p?E.fromWall(p,dateCity,state.dst):[];const error=$("date-error"),overlap=$("overlap-field"),select=$("overlap-choice");
 error.hidden=dateChoices.length>0;error.textContent=p?t("This local time does not exist due to a timezone transition. Choose another time.","该当地时间因时区切换而不存在，请选择其他时间。"):t("Enter a valid date and time between 1900 and 2100.","请输入 1900 至 2100 年间的有效日期时间。");
 $("date-apply").disabled=!dateChoices.length;overlap.hidden=dateChoices.length<2;const prior=select.value;select.replaceChildren();
 for(const ms of dateChoices){const o=document.createElement("option");o.value=String(ms);o.textContent="UTC"+E.offsetLabel(E.effective(ms,dateCity,state.dst));select.append(o);}
 if(dateChoices.includes(+prior))select.value=prior;else if(dateChoices.includes(Math.floor(instant()/M)*M))select.value=String(Math.floor(instant()/M)*M);
}
$("date-value").oninput=refreshDate;$("date-close").onclick=()=>$("date-dialog").close();$("date-apply").onclick=()=>{if(!dateChoices.length)return;const ms=dateChoices.length===1?dateChoices[0]!:Number($("overlap-choice").value);if(!dateChoices.includes(ms))return;selectTime(ms);$("date-dialog").close();};
let previousLang=zh();
window.addEventListener("dwk-language",()=>{if(previousLang===zh())return;previousLang=zh();syncCompactView();syncDock();localizeOptions();syncGroups();localizeCards();update();showStorage();if($("city-dialog").open){$("city-title").textContent=cityMode==="home"?t("Choose Home Clock","选择当前时钟"):t("Add Clocks","添加时钟");syncHomePicker();renderCities();}if($("date-dialog").open&&dateCity){$("date-title").textContent=name(dateCity);refreshDate();}});
window.addEventListener("pageshow",()=>{syncWindowLayout();measureDock();update();});window.addEventListener("resize",()=>update());document.addEventListener("visibilitychange",()=>{syncSky();if(document.hidden){finishCardRemovals();stopCardDrag();finishMotion();}else update();});window.addEventListener("pagehide",finishMotion);
syncSettings();renderCards();persist();update();refreshHomeLocation();let lastMinute=Math.floor(Date.now()/M);const ticker=window.setInterval(()=>{const minute=Math.floor(Date.now()/M);if(!document.hidden&&minute!==lastMinute){lastMinute=minute;if(state.live&&!dragging())update();else{syncTimeOffset();if(state.showDst&&state.dst)updateClockChanges();}}},1000);

return {update,dispose(){clearInterval(ticker);disposeRuler();disposeMeeting();finishCardRemovals();stopCardDrag()}}
}