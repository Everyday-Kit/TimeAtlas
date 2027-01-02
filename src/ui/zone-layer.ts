import { dropdown } from "./dropdown";
import { mapPaths } from "./map-paths";
import { zoneOffsets } from "../domain/zone-offsets";
import {
  canonical,
  effective,
  offsetLabel,
  DAY,
  local,
} from "../domain/engine";
import { nextChange } from "../domain/clock-change";
import type { Site } from "../domain/types";
import type { Viewport } from "../domain/projection";
import { cities } from "../data/cities";
import type { MapPorts } from "./daylight-panel";
import { t, zh } from "./dom";
import { zoneName } from "../data/zone-names-zh";

const degrees = (minutes: number) => ((minutes / 60 + 12) * 11 + 180) % 360;
const color = (minutes: number) =>
  "hsl(" +
  degrees(minutes) +
  " 38% " +
  (60 + 9 * Math.cos((minutes * Math.PI) / 60)) +
  "%)";
export function zoneLayer(
  box: HTMLElement,
  ctx: CanvasRenderingContext2D,
  view: Viewport,
  bytes: Uint8Array,
  ports: MapPorts,
) {
  const { state, clock, name, clockLabel, dateText, scheduler } = ports;
  const { visible, names, hit } = mapPaths(bytes);
  const { offsets, update } = zoneOffsets(names);
  let area: string | undefined,
    selected = false,
    last = "",
    lastInfo = "",
    lastLanguage: boolean | undefined;
  let transition:
    | { area: string; from: number; value: ReturnType<typeof nextChange> }
    | undefined;
  function choose(p: Site) {
    const hits = hit(p);
    area = hits.at(-1);
    selected = true;
    scheduler.request();
  }
  const scale = document.createElement("div"),
    details = document.createElement("div"),
    foot = document.createElement("div"),
    row = document.createElement("div"),
    prompt = document.createElement("span"),
    notes = document.createElement("details"),
    summary = document.createElement("summary"),
    ruleNote = document.createElement("small");
  const select = document.createElement("button");
  let setRegion: ReturnType<typeof dropdown>;
  select.className = "region-picker";
  select.onchange = () => {
    area = select.value || undefined;
    selected = !!area;
    scheduler.request();
  };
  scale.className = "offset-key";
  details.className = "region-info";
  details.setAttribute("role", "status");
  foot.className = "hint";
  row.className = "region-select-row";
  prompt.className = "region-prompt";
  notes.className = "clock-note region-notes";
  notes.append(summary, ruleNote, foot);
  row.append(select, prompt);
  box.replaceChildren(scale, row, details, notes);
  let civil: ReturnType<typeof import("./clock-map").changeMap> | undefined,
    changes = false;
  function mode(on: boolean, module?: typeof import("./clock-map")) {
    if (on && module && !civil) {
      civil = module.changeMap(names, ports, (zone) => {
        area = zone;
        selected = true;
        scheduler.request();
        canvasFocus();
      });
      box.append(civil.tools);
    }
    if (civil) civil.tools.hidden = !on;
    changes = on;
    lastLanguage = undefined;
    lastInfo = "";
    last = "";
    scheduler.request();
  }
  function canvasFocus() {
    ctx.canvas.scrollIntoView({ block: "nearest" });
  }
  function labels() {
    if (lastLanguage === zh()) return;
    lastLanguage = zh();
    const selectedArea = area;
    select.setAttribute("aria-label", t("IANA Region", "IANA 区域"));
    setRegion = dropdown(
      select,
      [
        { label: t("Choose a Region", "选择区域"), value: "" },
        ...names.map((zone) => ({ label: zoneName(zone, zh()), value: zone })),
      ],
      selectedArea ?? "",
      { width: "fit" },
    );
    scale.replaceChildren();
    for (const h of [-12, -8, -4, 0, 4, 8, 12, 14]) {
      const item = document.createElement("span");
      item.textContent = (h > 0 ? "+" : "") + h;
      item.style.borderTopColor = color(h * 60);
      scale.append(item);
    }
    scale.prepend("UTC ");
    scale.classList.toggle("clock-key", changes);
    if (changes) civil?.legend(scale);
    prompt.textContent = t("Select land or an IANA region.", "点按陆地或选择 IANA 区域。");
    summary.textContent = t("Data Notes", "数据说明");
    ruleNote.hidden = !changes;
    ruleNote.textContent = changes ? civil?.note() ?? "" : "";
    foot.textContent = t(
      "Approximate modern boundaries, including some coastal waters. Local civil rules at the selected time, independent of card DST settings. ",
      "当代近似边界，含部分近海水域。按所选时刻的实际民用时间显示，不受卡片夏令时设置影响。",
    );
    const link = document.createElement("a");
    link.href = "https://opendatacommons.org/licenses/odbl/1-0/";
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent =
      "© OpenStreetMap contributors · Timezone Boundary Builder 2026f · ODbL 1.0";
    const download = document.createElement("a");
    download.href = "./zones.bin?v=" + import.meta.env.VITE_VERSION;
    download.download = "zones.bin";
    download.textContent = t("Data", "数据");
    foot.append(link, " · ", download);
  }
  const representatives = new Map<string, typeof cities>();
  function info(ms: number) {
    const key = [
      area,
      selected,
      ms,
      zh(),
      state.home,
      state.format,
      ...state.others,
    ].join("/");
    if (lastInfo === key) return;
    lastInfo = key;
    if (select.value !== (area ?? "")) setRegion(area ?? "");
    details.replaceChildren();
    // Only the idle instruction belongs beside the picker; region results and
    // unmapped-zone feedback keep their full-width live region below it.
    prompt.hidden = selected || !!area;
    if (!area) {
      if (selected) details.textContent = t("No mapped civil zone", "未覆盖民用时区");
      return;
    }
    if (changes && civil) details.append(civil.info(area));
    else {
      const offset = offsets.get(area);
      if (offset === undefined) {
        details.textContent =
          area + " · " + t("Zone unsupported by browser", "浏览器不支持该时区");
        return;
      }
      const wall = local(ms, { zone: area }, true);
      const delta = offset - effective(ms, clock(state.home), true);
      if (
        !transition ||
        transition.area !== area ||
        ms < transition.from ||
        ms >= (transition.value?.at ?? transition.from + DAY)
      ) {
        transition = {
          area,
          from: ms,
          value: nextChange(ms, { zone: area }, 370),
        };
      }
      const next = transition.value;
      const change = next
        ? new Date(next.at).toISOString().slice(0, 16).replace("T", " ") +
          " UTC → UTC" +
          offsetLabel(next.to)
        : t("None found in 370 days", "370 天内未发现切换");
      details.textContent = [
        dateText(wall, true) + " · " + clockLabel(wall),
        "UTC" +
          offsetLabel(offset) +
          " · " +
          t("vs home ", "相比主城市 ") +
          offsetLabel(delta),
        t("Next Change · ", "下次变更 · ") + change,
      ].join("\n");
    }
    if (!representatives.has(area)) {
      const id = canonical(area);
      representatives.set(
        area,
        [...new Set([...cities,...[state.home,...state.others].map(ports.clock)])].filter((c):c is typeof cities[number]=>c.type==="city"&&(c.zone === area || canonical(c.zone) === id)),
      );
    }
    for (const c of representatives.get(area)!) {
      const canAdd =
        ports.addCity && state.others.length < 500 && ![state.home, ...state.others].includes(c.id);
      const button = document.createElement("button");
      button.className = "atlas-btn";
      button.textContent = (canAdd ? "+ " : "") + name(c);
      button.disabled = !canAdd;
      button.onclick = () => ports.addCity?.(c.id);
      details.append(button);
    }
  }
  function paint(
    target: CanvasRenderingContext2D,
    width: number,
    shapes: ReturnType<typeof visible>,
  ) {
    for (const { path, zone } of shapes) {
      const off = offsets.get(zone);
      const style = changes ? civil?.styles.get(zone) : undefined;
      target.fillStyle =
        style?.fill ?? (off === undefined ? "#9ba3ab" : color(off));
      target.strokeStyle = style?.soon ? "#381938" : "#233d5488";
      target.lineWidth = (style?.soon ? 2.2 : 0.7) / width;
      target.fill(path, "evenodd");
      target.stroke(path);
    }
  }
  function render(ms: number, force: boolean) {
    const width = view.width * view.zoom;
    const sourceKey = [
      changes,
      changes && civil ? civil.update(ms) : update(ms),
      width,
    ].join("/");
    const key = [sourceKey, view.revision, area].join("/");
    if (force || last !== key) {
      last = key;
      ctx.fillStyle = "#dae5ed";
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      view.paint(ctx, (bounds) => {
        const shapes = visible(bounds);
        paint(ctx, width, shapes);
        if (area) {
          ctx.fillStyle = "#ffe47480";
          ctx.lineWidth = 2.4 / width;
          ctx.strokeStyle = "#102946";
          for (const { path, zone } of shapes)
            if (zone === area) {
              ctx.fill(path, "evenodd");
              ctx.stroke(path);
            }
        }
      });
    }
    labels();
    info(ms);
  }
  labels();
  return {
    mode,
    render,
    choose,
  };
}
