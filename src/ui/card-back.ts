import { overviewDay, lightMinutes } from "../domain/overview-day";
import backCSS from "../styles/atlas/card-back.css?url";
import { toolStyle } from "../services/tool-style";
export const prepareBack = () => toolStyle(backCSS);
import type { CardRef } from "./sky";
import type { Ports } from "./ports";
import type { Clock, Bounds } from "../domain/types";
import * as E from "../domain/engine";
import * as G from "../domain/planner";
import type { ObserverInput } from "../domain/astronomy";

import { compactDateText } from "../domain/preferences";
import { holidayName } from "./holiday-name";
import { t, zh, setText } from "./dom";

type BackPorts = Pick<
  Ports,
  "state" | "instant" | "name" | "clockLabel" | "sharedView"
> & {
  site: (c: Clock) => ObserverInput;
};
const duration = (minutes: number) => {
  const n = Math.max(0, Math.round(minutes));
  const hours = Math.floor(n / 60);
  return (
    (hours ? hours + t("H", "时") : "") +
    (n % 60 || !hours ? (n % 60) + t("M", "分") : "")
  );
};

/** Lazily mounted per card. Front layout remains in flow; the reverse is an
 * overlay with the same dimensions and no persisted or exported state. */
export function mountBack(
  ref: CardRef,
  button: HTMLButtonElement,
  { state, instant, name, clockLabel, site, sharedView }: BackPorts,
) {
  const { a, c } = ref;
  const top = a.querySelector<HTMLElement>(".atlas-card-top")!;
  const panel = document.createElement("section");
  panel.className = "atlas-card-back";
  panel.hidden = true;
  panel.innerHTML =
    '<div class="atlas-back-heading"><strong></strong><span></span></div><div class="atlas-back-metrics"></div><div class="atlas-back-summary"><div class="atlas-back-holiday"><small></small><div><strong></strong><span></span></div></div><div class="atlas-back-compact-light"><small></small><strong></strong></div></div><div class="atlas-back-timeline"><div class="atlas-back-axis" role="img"><div class="atlas-back-daylight"></div><div class="atlas-back-availability"></div><i></i></div><div class="atlas-back-ticks"><span></span><span></span><span></span></div><div class="atlas-back-legend"><span></span><span></span><span></span></div></div>';
  a.append(panel);
  const q = (s: string) => panel.querySelector<HTMLElement>(s)!;
  const metrics = q(".atlas-back-metrics");
  const pairs = Array.from({ length: 4 }, () => {
    const cell = document.createElement("div");
    cell.innerHTML = "<small></small><strong></strong>";
    metrics.append(cell);
    return [cell.firstElementChild!, cell.lastElementChild!] as const;
  });
  const daylight = q(".atlas-back-daylight"),
    availability = q(".atlas-back-availability");
  const marker = q(".atlas-back-axis i"),
    ticks = q(".atlas-back-ticks");
  let shown = false,
    animation: Animation | null = null;
  let cache:
    | {
        key: string;
        profile: unknown;
        calendar: unknown;
        data: unknown;
        day: ReturnType<typeof overviewDay>;
      }
    | undefined;
  let lastRender = "",
    lastLabels = "";
  const label = () =>
    shown ? t("Show Clock", "返回时钟") : t("Show Overview", "查看概览");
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
    if (on) {
      lastRender = "";
      refresh();
    }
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
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !a.animate ||
      !CSS.supports("rotate", "y 90deg")
    ) {
      show(on);
      return;
    }
    // The article owns swipe translation and sort transform. Keep each
    // visible face within ±90°, and let cancellation retain the last face.
    a.classList.add("atlas-flipping");
    for (const opening of [true, false]) {
      const turn = a.animate(
        [
          { rotate: opening ? "y 0deg" : "y -90deg" },
          { rotate: opening ? "y 90deg" : "y 0deg" },
        ],
        {
          duration: 210,
          easing: opening ? "ease-in" : "ease-out",
          fill: "forwards",
        },
      );
      animation = turn;
      try {
        await turn.finished;
      } catch {
        if (animation === turn) interrupt();
        return;
      }
      if (animation !== turn) return;
      if (!a.isConnected || button.disabled || state.minimalCards)
        return reset();
      turn.cancel();
      if (opening) show(on);
    }
    interrupt();
  }

  function segment(
    track: HTMLElement,
    from: number,
    to: number,
    b: Bounds,
    kind: string,
  ) {
    const span = document.createElement("span");
    span.className = "atlas-back-segment " + kind;
    const size = b.end - b.start;
    span.style.left = ((from - b.start) / size) * 100 + "%";
    span.style.width = ((to - from) / size) * 100 + "%";
    track.append(span);
  }

  function refresh() {
    if (!shown || !a.isConnected) return;
    const ms = instant(),
      wall = E.local(ms, c, state.dst),
      date = G.dateKey(wall);
    const pr = G.profile(state, c.id),
      point = site(c);
    // One day per mounted card. Profile and calendar edits replace immutable
    // snapshots. Pending and failed loads can both have undefined data.
    const key = [
      date,
      state.dst,
      point.zone,
      point.lat,
      point.lon,
      !!window.Astronomy,
      pr.pending,
    ].join("/");
    if (
      cache?.key !== key ||
      cache.profile !== state.profiles[c.id] ||
      cache.calendar !== pr.calendar ||
      cache.data !== pr.data
    ) {
      const day = overviewDay(date, c, state.dst, pr, point);
      cache = {
        key,
        profile: state.profiles[c.id],
        calendar: pr.calendar,
        data: pr.data,
        day,
      };
      daylight.replaceChildren();
      availability.replaceChildren();
      daylight.classList.toggle("unknown", day.intervals === null);
      availability.classList.toggle("unknown", !day.bounds);
      if (day.bounds) {
        for (const [start, end] of day.intervals ?? [])
          segment(daylight, start, end, day.bounds, "day");
        for (const run of day.runs)
          segment(availability, run.start, run.end, day.bounds, run.code);
      }
      lastRender = lastLabels = "";
    }
    const labelsKey = [zh(), state.format, state.compact].join("/");
    const renderKey = Math.floor(ms / E.MIN) + "/" + labelsKey;
    if (renderKey === lastRender) return;
    lastRender = renderKey;
    const { bounds, intervals, holiday, total } = cache.day;
    const selected = clockLabel(wall);
    setText(q(".atlas-back-heading span"), compactDateText(wall, wall.year, zh()) + " · " + selected);
    const lookup = G.queryDays(pr);
    let estimated = false;
    const status = G.status(wall, pr, (key) => {
      const day = lookup(key);
      estimated ||= day.estimated;
      return day;
    });
    const loading = t("Loading…", "加载中…");
    const statusText = {
      work: t("Working", "工作中"),
      contact: t("Available", "可联系"),
      rest: t("Rest", "休息"),
      off: t("Day Off", "休息日"),
    }[status];
    const uncertain = c.type === "city" && estimated;
    const actual = !bounds
      ? "—"
      : uncertain && pr.pending
        ? loading
        : (uncertain ? "≈ " : "") + statusText;
    setText(pairs[0]![1], actual);
    const remaining = lightMinutes(intervals, ms);
    const remainingText = remaining === undefined ? "—" : duration(remaining);
    setText(pairs[3]![1], remainingText);
    setText(q(".atlas-back-compact-light strong"), remainingText);
    const axis = q(".atlas-back-axis");
    if (bounds) {
      const span = bounds.end - bounds.start;
      marker.style.left =
        Math.max(0, Math.min(100, ((ms - bounds.start) / span) * 100)) + "%";
      axis.setAttribute(
        "aria-label",
        [
          t("Local Day", "当地日"),
          duration(span / E.MIN),
          selected,
          actual,
        ].join(" · "),
      );
    } else
      axis.setAttribute("aria-label", t("Day Unavailable", "当地日期不可用"));
    marker.hidden = !bounds;

    if (lastLabels === labelsKey) return;
    lastLabels = labelsKey;
    setText(q(".atlas-back-heading strong"), name(c));
    const time = (n: number) =>
      clockLabel({ hour: Math.floor(n / 60), minute: n % 60 });
    const contact = pr.contactAllDay
      ? t("All Day", "全天")
      : time(pr.contactStart) + "–" + time(pr.contactEnd);
    const titles = [
      sharedView
        ? t("Local Schedule", "本地排班")
        : t("Work Status", "工作状态"),
      t("Contact Hours", "可联系时间"),
      t("Daylight", "白昼时长"),
      t("Remaining Daylight", "剩余日照"),
    ];
    pairs.forEach(([l], i) => setText(l, titles[i]!));
    setText(q(".atlas-back-compact-light small"), titles[3]!);
    setText(pairs[1]![1], contact);
    setText(pairs[2]![1], total === undefined ? "—" : duration(total));
    const pending =
      c.type === "city" && pr.pending && pr.calendar?.holidays !== false;
    const unknown =
      !bounds ||
      c.type !== "city" ||
      (pr.calendar?.holidays !== false && !lookup(date).known);
    const today = holiday?.key === date;
    setText(
      q(".atlas-back-holiday small"),
      today
        ? t("Holiday Today", "今日节假日")
        : t("Next Listed Holiday", "下一收录假日"),
    );
    let when = "";
    let holidayText = pending
      ? loading
      : unknown
        ? t("Calendar Unavailable", "日历数据不可用")
        : t("No Listed Holiday", "暂无收录假日");
    if (holiday && (!pending || today)) {
      const title =
        holiday.day.custom?.map((e) => e.name).join(" / ") ||
        (holiday.day.label && holidayName(holiday.day.label, zh())) ||
        "";
      const d = E.parseInput(holiday.key + "T00:00")!;
      const days = Math.round(
        (Date.parse(holiday.key) - Date.parse(date)) / E.DAY,
      );
      holidayText = (holiday.day.estimated ? "≈ " : "") + title;
      when =
        compactDateText(d, wall.year, zh()) +
        (days ? " · " + days + t("D", "天") : "");
    }
    const holidayValue = q(".atlas-back-holiday strong");
    setText(holidayValue, holidayText);
    holidayValue.title = holidayText;
    setText(q(".atlas-back-holiday span"), when);
    if (bounds) {
      const times = [bounds.start, (bounds.start + bounds.end) / 2, bounds.end];
      times.forEach((at, i) => {
        const local = E.local(at, c, state.dst);
        // A date-line change can skip an entire local date.
        const delta = Math.round(
          (Date.parse(G.dateKey(local)) - Date.parse(date)) / E.DAY,
        );
        setText(
          ticks.children[i]!,
          clockLabel(local) + (delta ? " +" + delta + t("D", "天") : ""),
        );
      });
    } else {
      for (const tick of ticks.children) setText(tick, "—");
    }
    const legend = q(".atlas-back-legend").children;
    setText(
      legend[0]!,
      intervals === null
        ? t("No Solar Data", "日照未知")
        : t("Daylight", "日照"),
    );
    setText(
      legend[1]!,
      sharedView ? t("Local Work", "本地工作") : t("Work", "工作"),
    );
    setText(
      legend[2]!,
      sharedView
        ? t("Local Availability", "本地可联系")
        : t("Available", "可联系"),
    );
  }
  return {
    toggle,
    refresh,
    syncLabel,
    reset,
    interrupt,
    dispose() {
      reset();
      panel.remove();
    },
  };
}
