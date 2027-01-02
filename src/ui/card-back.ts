import { nextListedHoliday } from "../domain/listed-holiday";
import backCSS from "../styles/atlas/card-back.css?url";
import { toolStyle } from "../services/tool-style";
export const prepareBack = () => toolStyle(backCSS);
import type { CardRef } from "./sky";
import type { Ports } from "./ports";
import type { Clock, Bounds } from "../domain/types";
import * as E from "../domain/engine";
import * as G from "../domain/planner";
import * as Astro from "../domain/astronomy";
import { dayBounds, scheduleRuns } from "../domain/meeting";
import { shiftDate } from "../domain/calendar";
import { compactDateText } from "../domain/preferences";
import { holidayName } from "./holiday-name";
import { t, zh, setText } from "./dom";

type BackPorts = Pick<Ports, "state" | "instant" | "name" | "clockLabel" | "sharedView"> & {
  site: (c: Clock) => Astro.ObserverInput;
};
const duration = (minutes: number) => {
  const n = Math.max(0, Math.round(minutes));
  return Math.floor(n / 60) + t("H", "时") + String(n % 60).padStart(2, "0") + t("M", "分");
};

/** Lazily mounted per card. Front layout remains in flow; the reverse is an
 * overlay with the same dimensions and no persisted or exported state. */
export function mountBack(ref: CardRef, button: HTMLButtonElement, { state, instant, name, clockLabel, site, sharedView }: BackPorts) {
  const { a, c } = ref;
  const top = a.querySelector<HTMLElement>(".atlas-card-top")!;
  const panel = document.createElement("section");
  panel.className = "atlas-card-back";
  panel.hidden = true;
  panel.innerHTML = '<div class="atlas-back-heading"><strong></strong><span></span></div><div class="atlas-back-metrics"></div><div class="atlas-back-holiday"><small></small><div><strong></strong><span></span></div></div><div class="atlas-back-timeline"><div class="atlas-back-axis" role="img"><div class="atlas-back-daylight"></div><div class="atlas-back-availability"></div><i></i></div><div class="atlas-back-ticks"><span></span><span></span><span></span></div><div class="atlas-back-legend"><span></span><span></span><span></span></div></div>';
  a.append(panel);
  const q = (s: string) => panel.querySelector<HTMLElement>(s)!;
  const metrics = q(".atlas-back-metrics");
  const pairs = Array.from({ length: 4 }, () => {
    const cell = document.createElement("div");
    cell.innerHTML = "<small></small><strong></strong>";
    metrics.append(cell);
    return [cell.firstElementChild!, cell.lastElementChild!] as const;
  });
  const daylight = q(".atlas-back-daylight"), availability = q(".atlas-back-availability");
  const marker = q(".atlas-back-axis i"), ticks = q(".atlas-back-ticks");
  let shown = false, animation: Animation | null = null;
  let cache: {
    key: string; profile: unknown; calendar: unknown; data: unknown;
    bounds: Bounds | null; intervals: [number, number][] | null;
    holiday: ReturnType<typeof nextListedHoliday>;
  } | undefined;
  let lastRender = "";
  const label = () => shown ? t("Show Clock", "返回时钟") : t("Show Overview", "查看概览");
  function syncLabel() {
    button.title = label();
    button.setAttribute("aria-label", label() + " · " + name(c));
    button.setAttribute("aria-pressed", String(shown));
  }
  function show(on: boolean) {
    shown = on;
    panel.hidden = !on;
    top.inert = on;
    a.classList.toggle("atlas-flipped", on);
    syncLabel();
    if (on) { lastRender = ""; refresh(); }
  }
  function interrupt() {
    animation?.cancel();
    animation = null;
    a.classList.remove("atlas-flipping");
  }
  function reset() {
    interrupt();
    show(false);
  }

  async function toggle() {
    if (animation || state.minimalCards || button.disabled) return;
    const on = !shown;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !a.animate ||
        !CSS.supports("rotate", "y 90deg")) { show(on); return; }
    // The article owns swipe translation and sort transform. Keep each
    // visible face within ±90°, and let cancellation retain the last face.
    a.classList.add("atlas-flipping");
    for (const opening of [true, false]) {
      const turn = a.animate(
        [{ rotate: opening ? "y 0deg" : "y -90deg" },
         { rotate: opening ? "y 90deg" : "y 0deg" }],
        { duration: 130, easing: opening ? "ease-in" : "ease-out", fill: "forwards" });
      animation = turn;
      try {
        await turn.finished;
      } catch {
        if (animation === turn) interrupt();
        return;
      }
      if (animation !== turn) return;
      if (!a.isConnected || button.disabled || state.minimalCards) return reset();
      turn.cancel();
      if (opening) show(on);
    }
    interrupt();
  }

  function segment(track: HTMLElement, from: number, to: number, b: Bounds, kind: string) {
    const span = document.createElement("span");
    span.className = "atlas-back-segment " + kind;
    const size = b.end - b.start;
    span.style.left = ((from - b.start) / size * 100) + "%";
    span.style.width = ((to - from) / size * 100) + "%";
    track.append(span);
  }

  function refresh() {
    if (!shown || !a.isConnected) return;
    const ms = instant(), wall = E.local(ms, c, state.dst), date = G.dateKey(wall);
    const pr = G.profile(state, c.id), point = site(c);
    const key = [date, state.dst, point.lat, point.lon, !!window.Astronomy].join("/");
    if (cache?.key !== key || cache.profile !== state.profiles[c.id] ||
        cache.calendar !== pr.calendar || cache.data !== pr.data) {
      let bounds: Bounds | null = null, intervals: [number, number][] | null = null;
      try {
        bounds = dayBounds(date, c, state.dst);
        // The solar service uses actual civil days; DST-off simulation may
        // overlap two of them. Clip physical intervals to the displayed day.
        if (bounds && window.Astronomy && Astro.hasPoint(point) && Astro.valid(ms)) {
          const days = new Set([G.dateKey(E.local(bounds.start, c, true)),
            G.dateKey(E.local(bounds.end - 1, c, true))]);
          intervals = [];
          for (const day of days) {
            for (const [start, end] of Astro.solar(day, point).intervals) {
              const from = Math.max(start, bounds.start), to = Math.min(end, bounds.end);
              if (to > from) intervals.push([from, to]);
            }
          }
        }
      } catch { intervals = null; }
      cache = { key, profile: state.profiles[c.id], calendar: pr.calendar, data: pr.data,
        bounds, intervals, holiday: nextListedHoliday(date, pr) };
      daylight.replaceChildren();
      availability.replaceChildren();
      daylight.classList.toggle("unknown", intervals === null);
      if (bounds) {
        for (const [start, end] of intervals ?? []) segment(daylight, start, end, bounds, "day");
        for (const run of scheduleRuns(bounds.start, bounds.end, c, pr, state.dst))
          segment(availability, run.start, run.end, bounds, run.code);
      }
      lastRender = "";
    }
    const renderKey = [Math.floor(ms / E.MIN), zh(), state.format, state.compact, pr.pending].join("/");
    if (renderKey === lastRender) return;
    lastRender = renderKey;
    const { bounds, intervals, holiday } = cache;
    setText(q(".atlas-back-heading strong"), name(c));
    setText(q(".atlas-back-heading span"), clockLabel(wall));
    const status = G.status(wall, pr);
    const stateLabel = { work: t("Working", "工作中"), contact: t("Available", "可联系"),
      rest: t("Rest", "休息"), off: t("Day Off", "休息日") }[status];
    const approx = c.type === "city" && resolveEstimate(date, pr) ? "≈ " : "";
    const time = (n: number) => clockLabel({ hour: Math.floor(n / 60), minute: n % 60 });
    const contact = pr.contactAllDay ? t("All Day", "全天") : time(pr.contactStart) + "–" + time(pr.contactEnd);
    const daylightMinutes = intervals?.reduce((n, [from, to]) => n + (to - from) / E.MIN, 0);
    const remaining = intervals?.reduce((n, [from, to]) => n + Math.max(0, to - Math.max(ms, from)) / E.MIN, 0);
    const labels = [
      [sharedView ? t("Local Schedule", "本地排班") : t("Work Status", "工作状态"), approx + stateLabel],
      [t("Contact Hours", "可联系时间"), contact],
      [t("Daylight", "白昼时长"), daylightMinutes === undefined ? "—" : duration(daylightMinutes)],
      [t("Daylight Remaining", "剩余日照"), remaining === undefined ? "—" : duration(remaining)],
    ];
    pairs.forEach(([l, v], i) => { setText(l, labels[i]![0]!); setText(v, labels[i]![1]!); });
    setText(q(".atlas-back-holiday small"), holiday?.key === date ? t("Holiday Today", "今日节假日") : t("Next Listed Holiday", "下一收录假日"));
    let when = "";
    let holidayText = pr.pending && c.type === "city" ? t("Loading…", "加载中…") : t("No Listed Holiday", "暂无收录假日");
    if (holiday) {
      const title = holiday.day.custom?.map(e => e.name).join(" / ") ||
        (holiday.day.label && holidayName(holiday.day.label, zh())) || "";
      const d = E.parseInput(holiday.key + "T00:00")!;
      const days = Math.round((Date.parse(holiday.key) - Date.parse(date)) / E.DAY);
      holidayText = (holiday.day.estimated ? "≈ " : "") + title;
      when = compactDateText(d, wall.year, zh()) + (days ? " · " + days + t("D", "天") : "");
    }
    const holidayValue = q(".atlas-back-holiday strong");
    setText(holidayValue, holidayText);
    if (holidayValue.title !== holidayText) holidayValue.title = holidayText;
    setText(q(".atlas-back-holiday span"), when);
    if (bounds) {
      const span = bounds.end - bounds.start;
      marker.style.left = Math.max(0, Math.min(100, (ms - bounds.start) / span * 100)) + "%";
      marker.hidden = false;
      const times = [bounds.start, bounds.start + span / 2, bounds.end];
      times.forEach((at, i) => setText(ticks.children[i]!, clockLabel(E.local(at, c, state.dst)) + (i === 2 ? t(" +1D", " 次日") : "")));
      q(".atlas-back-axis").setAttribute("aria-label", t("Local Day", "当地日") + " · " + duration(span / E.MIN) + " · " + clockLabel(wall));
    } else {
      marker.hidden = true;
      for (const tick of ticks.children) setText(tick, "—");
    }
    const legend = q(".atlas-back-legend").children;
    setText(legend[0]!, t("Daylight","日照"));
    setText(legend[1]!, sharedView ? t("Local Work", "本地工作") : t("Work","工作"));
    setText(legend[2]!, sharedView ? t("Local Availability","本地可联系") : t("Available","可联系"));
  }
  function resolveEstimate(date: string, pr: ReturnType<typeof G.profile>) {
    const lookup = G.queryDays(pr);
    return lookup(date).estimated || (pr.start > pr.end && lookup(shiftDate(date, -1)).estimated);
  }
  return { toggle, refresh, syncLabel, reset, interrupt, dispose() { reset(); panel.remove(); } };
}
