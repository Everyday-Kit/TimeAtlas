import { terrain } from "./sunlight";
import { project } from "../domain/projection";
import { subsolar, sunElevation, valid } from "../domain/astronomy";
import { local, offsetLabel, effective, MIN } from "../domain/engine";
import type { Site, City } from "../domain/types";
import { setText, t, zh } from "./dom";
import type { MapPorts } from "./daylight-panel";

const coordinate = (v: number, positive: string, negative: string) =>
  Math.abs(v).toFixed(1) + "°" + (v < 0 ? negative : positive);
function place(el: HTMLElement, p: Site) {
  el.style.left = project(p).x * 100 + "%";
  el.style.top = project(p).y * 100 + "%";
}
export function showMap(
  panel: HTMLElement,
  { scheduler, state, clock, name, clockLabel, dateText, openSky }: MapPorts,
  close: () => void,
) {
  panel.innerHTML = `
 <header class="day-head"><h2><span class="en">Daylight map</span><span class="zh">全球昼夜地图</span></h2><time></time><button type="button" class="day-close">×</button></header>
 <div class="day-world">
  <canvas role="img"></canvas>
  <div class="day-sun" aria-hidden="true"></div><div class="day-pins"></div>
 </div>
 <div class="day-key"><span><i></i><span class="en">Night</span><span class="zh">夜晚</span></span><span><i></i><span class="en">Twilight</span><span class="zh">晨昏</span></span><span><i></i><span class="en">Day</span><span class="zh">白昼</span></span><span class="day-sub"></span></div>
 <div class="day-info"><select></select><span class="day-local"></span><span class="day-alt"></span><button class="atlas-btn day-more" type="button"><span class="en">Sun &amp; Moon</span><span class="zh">日月详情</span> ↗</button></div>
 <p class="day-empty" hidden></p>`;
  const canvas = panel.querySelector("canvas")!,
    pins = panel.querySelector<HTMLElement>(".day-pins")!;
  const marker = panel.querySelector<HTMLElement>(".day-sun")!,
    selector = panel.querySelector("select")!,
    more = panel.querySelector<HTMLButtonElement>(".day-more")!;
  const utc = panel.querySelector("time")!,
    info = panel.querySelector<HTMLElement>(".day-info")!,
    empty = panel.querySelector<HTMLElement>(".day-empty")!;
  const localTime = panel.querySelector<HTMLElement>(".day-local")!,
    altitude = panel.querySelector<HTMLElement>(".day-alt")!,
    sub = panel.querySelector<HTMLElement>(".day-sub")!;
  const exit = panel.querySelector<HTMLButtonElement>(".day-close")!;
  exit.onclick = close;
  panel.onkeydown = (e) => {
    if (e.key === "Escape") close();
  };
  let selected: City | undefined,
    ids: string[] = [],
    chinese = false,
    painted = NaN,
    details = "";
  let draw: ReturnType<typeof terrain> | undefined;
  let width = 0,
    measuredWidth = canvas.clientWidth;
  function select(city: City) {
    selected = city;
    selector.value = city.id;
    for (const node of pins.querySelectorAll("button"))
      node.setAttribute("aria-pressed", String(node.dataset.city === city.id));
    scheduler.request();
  }
  more.onclick = () => {
    if (selected) openSky(selected);
  };
  function syncCities() {
    if (
      ids[0] === state.home &&
      chinese === zh() &&
      ids.length === state.others.length + 1 &&
      state.others.every((id, i) => ids[i + 1] === id)
    )
      return;
    ids = [state.home, ...state.others];
    chinese = zh();
    const cities = ids.map(clock).filter((c): c is City => c.type === "city");
    pins.replaceChildren();
    selector.replaceChildren();
    selector.setAttribute("aria-label", t("Map city", "地图城市"));
    exit.setAttribute("aria-label", t("Close map", "关闭地图"));
    canvas.setAttribute(
      "aria-label",
      t(
        "World sunlight and twilight by solar altitude",
        "按太阳高度显示全球昼夜和晨昏",
      ),
    );
    for (const city of cities) {
      selector.add(new Option(name(city), city.id));
      const node = document.createElement("button");
      node.type = "button";
      node.dataset.city = city.id;
      node.title = name(city);
      node.setAttribute("aria-label", name(city));
      place(node, city);
      node.onclick = () => select(city);
      pins.append(node);
    }
    selector.onchange = () => {
      const c = cities.find((c) => c.id === selector.value);
      if (c) select(c);
    };
    info.hidden = !cities.length;
    empty.hidden = !!cities.length;
    empty.textContent = t(
      "Add a geographic city to show a marker.",
      "添加有地理坐标的城市后即可显示标记。",
    );
    selected = cities.find((c) => c.id === selected?.id) ?? cities[0];
    if (selected) select(selected);
    details = "";
  }
  const resize = new ResizeObserver(([entry]) => {
    if (entry) measuredWidth = entry.contentRect.width;
    scheduler.request();
  });
  resize.observe(canvas);
  const off = scheduler.onFrame((ms) => {
    if (!valid(ms)) return;
    syncCities();
    const size = Math.min(
      1440,
      Math.max(640, Math.round((measuredWidth * devicePixelRatio) / 2) * 2),
    );
    if (width !== size) {
      width = size;
      draw = terrain(canvas, width);
      painted = NaN;
    }
    // One minute moves the projected sun by at most one output pixel.
    const minute = Math.floor(ms / MIN) * MIN;
    const key = [minute, selected?.id, state.dst, state.format, zh()].join("/");
    if (details === key && painted === minute) return;
    const sun = subsolar(minute);
    if (painted !== minute) {
      draw!(sun);
      painted = minute;
      place(marker, sun);
    }
    details = key;
    const stamp = new Date(minute).toISOString();
    setText(utc, stamp.slice(0, 10) + " " + stamp.slice(11, 16) + " UTC");
    setText(
      sub,
      t("Subsolar point ", "太阳直射点 ") +
        coordinate(sun.lat, "N", "S") +
        "  " +
        coordinate(sun.lon, "E", "W"),
    );
    if (!selected) return;
    const p = local(minute, selected, state.dst);
    const angle = sunElevation(selected, sun);
    setText(
      localTime,
      dateText(p, true) +
        " · " +
        clockLabel(p) +
        " · UTC" +
        offsetLabel(effective(minute, selected, state.dst)),
    );
    setText(
      altitude,
      t("Sun ", "太阳高度 ") + (angle > 0 ? "+" : "") + angle.toFixed(1) + "°",
    );
  });
  scheduler.request();
  return () => {
    off();
    resize.disconnect();
    panel.onkeydown = null;
    canvas.width = canvas.height = 0;
  };
}
