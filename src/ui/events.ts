import { typical, planetTitle, context } from "./events-planets";
import { eclipseDetails, solarName } from "./events-eclipse";
import { $, t, zh } from "./dom";
import { el, button } from "./elements";
import { showDialogStatus } from "./dialogs";
import { dropdown } from "./dropdown";
import type { Ports } from "./ports";
import { monthName } from "../domain/preferences";
import { effective, local, offsetLabel } from "../domain/engine";
import { events } from "../services/events";
import { upcoming, supermoon, type EventRow } from "../domain/events";
import { eventRange, type EventRange } from "../domain/event-range";
import { eventIcon } from "./event-icon";
import { openEventEducation } from "./event-education";

type Panel = Pick<
  Ports,
  | "state"
  | "clock"
  | "name"
  | "dateText"
  | "clockLabel"
  | "selectTime"
  | "lockedShare"
>;
const labels = () => ({
  all: t("All Events", "全部天象"),
  opposition: t("Oppositions", "行星冲日"),
  elongation: t("Greatest Elongations", "行星大距"),
  conjunction: t("Close Conjunctions", "行星近合"),
  meteor: t("Meteor Showers", "流星雨"),
  solar: t("Solar Eclipses", "日食"),
  lunar: t("Lunar Eclipses", "月食"),
  total: t("Total Lunar Eclipse", "月全食"),
  partial: t("Partial Lunar Eclipse", "月偏食"),
  penumbral: t("Penumbral Lunar Eclipse", "半影月食"),
  phase: t("Moon Phases", "主要月相"),
  supermoon: t("Supermoon", "超级月亮"),
  newMoon: t("New Moon", "新月"),
  firstQuarter: t("First Quarter", "上弦月"),
  fullMoon: t("Full Moon", "满月"),
  lastQuarter: t("Last Quarter", "下弦月"),
  season: t("Equinoxes and Solstices", "二分二至"),
  mar_equinox: t("March Equinox", "三月分点"),
  jun_solstice: t("June Solstice", "六月至点"),
  sep_equinox: t("September Equinox", "九月分点"),
  dec_solstice: t("December Solstice", "十二月至点"),
});
function title(e: EventRow) {
  const other = planetTitle(e);
  if (other) return other;
  if (e.type === "solar") return solarName(e.subtype);
  return (
    (labels()[e.subtype as keyof ReturnType<typeof labels>] ?? e.subtype) +
    (supermoon(e) ? " · " + labels().supermoon : "")
  );
}
export function openEvents(
  body: HTMLElement,
  p: Panel,
  reference: number,
  signal: AbortSignal,
) {
  const { state, clock, name, dateText, clockLabel } = p;
  const cities = [state.home, ...state.others].map((id) => clock(id));
  let city = cities[0]!,
    year = Math.max(1900, Math.min(2100, local(reference, city, true).year));
  const controls = el("div", "", "event-controls"),
    tabs = el("div", "", "astro-tabs"),
    note = el("p", "", "event-reference"),
    list = el("div");
  body.replaceChildren(tabs, controls, note, list);
  const field = (id: string, label: string) => {
    const b = el("button");
    b.id = "events-" + id;
    b.setAttribute("aria-label", label);
    controls.append(b);
    return b;
  };
  const place = field("city", t("Clock", "时钟")),
    period = field("year", t("Local Year", "当地年份")),
    filter = field("filter", t("Event Type", "天象类型")),
    range = field("range", t("Time Range", "时间范围"));
  dropdown(
    place,
    cities.map((c) => ({ value: c.id, label: name(c) })),
    city.id,
    { width: "fit" },
  );
  dropdown(
    range,
    [
      { value: "all", label: t("All", "全部") },
      { value: "next3", label: t("Next 3 Mo", "近三月") },
      { value: "upcoming", label: t("Upcoming", "将来") },
    ],
    "next3",
  );
  const years = (minimum: number) =>
    Array.from({ length: 201 }, (_, i) => ({
      label: String(i + 1900),
      value: String(i + 1900),
      disabled: i + 1900 < minimum,
    }));
  dropdown(period, years(1900), String(year));
  const types = [
    "all",
    "phase",
    "supermoon",
    "season",
    "lunar",
    "solar",
    "opposition",
    "elongation",
    "conjunction",
    "meteor",
  ] as const;
  dropdown(
    filter,
    types.map((value) => ({ value, label: labels()[value] })),
    "all",
  );
  let view = 0,
    selected = "",
    rows: EventRow[] | undefined,
    cancel = () => {},
    clean = () => {};
  const buttons = [
    t("Calendar", "天象日历"),
    t("Visibility", "可见性"),
  ].map((label, i) => {
    const b = el("button", label);
    b.onclick = () => {
      view = i;
      render();
    };
    tabs.append(b);
    return b;
  });
  const stamp = (ms: number, utc = false) => {
    const zone = utc ? { zone: "UTC", fixedOffset: 0 } : city;
    const wall = local(ms, zone, true);
    return (
      dateText(wall) +
      " · " +
      clockLabel(wall) +
      (utc ? " UTC" : " UTC" + offsetLabel(effective(ms, city, true)))
    );
  };
  function when(e: EventRow, utc = false) {
    if (e.type === "meteor")
      return t("Typical · ", "典型 · ") + dateText(local(e.peak, city, true));
    return e.precision === "hour"
      ? "≈ " + stamp(Math.round(e.peak / 3600000) * 3600000, utc)
      : stamp(e.peak, utc);
  }
  function details(e: EventRow) {
    const heading = el("h3", title(e));
    heading.tabIndex = -1;
    const diff = Math.round((e.peak - reference) / 60000);
    if (e.type === "meteor") list.append(heading, el("p", when(e)));
    else
      list.append(
        heading,
        el(
          "p",
          (e.local ? t("Global Maximum · ", "全球食甚 · ") : "") + when(e),
        ),
        el("p", when(e, true), "event-reference"),
        el(
          "p",
          t("From reference", "相对参考时刻") +
            " " +
            (diff >= 0 ? "+" : "−") +
            (e.precision === "hour"
              ? "≈ " + Math.round(Math.abs(diff) / 60) + t("h", "时")
              : Math.floor(Math.abs(diff) / 60) +
                t("h", "时") +
                String(Math.abs(diff) % 60).padStart(2, "0") +
                t("m", "分")),
        ),
      );
    if (e.type === "lunar" || e.type === "solar")
      clean = eclipseDetails(
        list,
        e,
        stamp,
        city.type === "city" ? city : undefined,
      );
    else if (planetTitle(e)) context(list, e, city, stamp);
    else
      list.append(
        el(
          "p",
          t(
            "Global instant. Local visibility does not apply.",
            "全球同一时刻，无需判断当地可见性。",
          ),
        ),
      );
    if (e.type === "phase")
      list.append(
        el(
          "p",
          t(
            "Instant of the geocentric phase, independent of the Moon’s current illumination.",
            "地心月相达到指定角度的时刻，与当前月面照明比例不同。",
          ),
        ),
      );
    if (e.distance)
      list.append(
        el(
          "p",
          Math.round(e.distance) +
            " km · " +
            t(
              "We use a round cutoff near perigee, full Moon at or within 360,000 km center to center. This convention is unofficial and does not guarantee a visible size difference.",
              "以接近近地点的整数距离为界，满月时地月中心距离不超过 360,000 公里称为超级月亮。此定义并非官方标准，肉眼未必看出大小差异。",
            ),
        ),
      );
    list.append(el("p", e.source + " · " + e.coverage, "event-reference"));
    if (e.local?.peak !== undefined && !p.lockedShare) {
      list.append(
        button(t("Use Local Maximum", "使用当地食甚"), () => {
          p.selectTime(e.local!.peak!);
          $("events-dialog").close();
        }),
      );
    }
    if (!p.lockedShare && e.type !== "meteor")
      list.append(
        button(
          e.type === "solar"
            ? t("Use Global Maximum", "使用全球食甚")
            : t("Use Time", "使用此时间"),
          () => {
            p.selectTime(e.peak);
            $("events-dialog").close();
          },
        ),
      );
  }
  function render() {
    clean();
    clean = () => {};
    body.scrollTop = 0;
    buttons.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(view === i)),
    );
    if (!rows) return;
    list.replaceChildren();
    const window = eventRange(range.value as EventRange, year, reference, city);
    const matches = rows.filter(
      (e) =>
        (filter.value === "all" ||
          filter.value === e.type ||
          (filter.value === "supermoon" && supermoon(e))) &&
        window.includes(e),
    );
    const next = upcoming(matches, reference);
    if (view === 1 && matches.length) {
      const e = matches.find((e) => e.id === selected) ?? next ?? matches[0]!;
      selected = e.id;
      const select = el("button");
      select.setAttribute("aria-label", t("Event", "天象"));
      dropdown(
        select,
        matches.map((row) => ({
          label: title(row) + " · " + dateText(local(row.peak, city, true)),
          value: row.id,
        })),
        selected,
      );
      select.onchange = () => {
        selected = select.value;
        render();
        list.querySelector("button")?.focus();
      };
      list.append(select);
      details(e);
      return;
    }
    let group = "";
    for (const e of matches) {
      const wall = local(e.peak, city, true);
      const month = zh() ? wall.month + "月" : monthName(wall.month);
      const key = window.years.length > 1
        ? zh() ? wall.year + "年" + month : month + " " + wall.year
        : month;
      if (group !== key) {
        list.append(el("h3", key));
        group = key;
      }
      const entry = el("div", "", "event-entry");
      const b = el("button", "", "event-row");
      b.type = "button";
      b.dataset.type = e.type;
      b.dataset.eventId = e.id;
      const heading = el("strong", "", "event-name");
      heading.append(eventIcon(e), el("span", title(e)));
      b.append(heading, el("time", when(e)));
      const visibility = () => {
        selected = e.id;
        view = 1;
        render();
        list.querySelector("h3")?.focus({ preventScroll: true });
      };
      b.onclick = visibility;
      const about = button(t("About", "了解"), () => {
        openEventEducation(e, title(e), about, signal, visibility);
      }, t("About", "了解") + " · " + title(e));
      about.classList.add("event-about");
      entry.append(b, about);
      list.append(entry);
    }
    if (!matches.length)
      list.append(
        el("p", t("No matching events in this range.", "此时间范围内没有匹配的天象。")),
      );
  }
  let generation = 0;
  function load() {
    const current = ++generation;
    cancel();
    clean();
    rows = undefined;
    city = clock(place.value);
    const mode = range.value as EventRange;
    const referenceYear = local(reference, city, true).year;
    const minimum = mode === "upcoming" ? Math.max(1900, Math.min(2100, referenceYear)) : 1900;
    year = mode === "next3"
      ? Math.max(1900, Math.min(2100, referenceYear))
      : Math.max(minimum, Math.min(2100, Number(period.value)));
    dropdown(period, years(minimum), String(year));
    period.disabled = mode === "next3";
    period.setAttribute("aria-disabled", String(period.disabled));
    const window = eventRange(mode, year, reference, city);
    note.textContent =
      t("Civil Time · Reference", "当地法定时间 · 参考时刻") +
      " · " +
      (city.fixedOffset === undefined ? city.zone + " · " : "") +
      stamp(reference) +
      (window.truncated ? t(" · Coverage: 1900–2100", " · 数据范围：1900–2100") : "");
    showDialogStatus(list, "calculating");
    render();
    const site =
      city.type === "city" ? { lat: city.lat, lon: city.lon } : undefined;
    const subscriptions: (() => void)[] = [];
    cancel = () => subscriptions.forEach((stop) => stop());
    const collected = new Map<string, EventRow>();
    let pending = window.years.length, failed = false;
    if (!pending) {
      rows = [];
      render();
      return;
    }
    for (const y of window.years) {
      if (failed) break;
      const stop = events({ year: y, site }, (data) => {
        if (signal.aborted || current !== generation || failed) return;
        if (data instanceof Error) {
          failed = true;
          cancel();
          list.replaceChildren(
            button(t("Calculation Failed · Retry", "计算失败 · 重试"), load),
          );
          return;
        }
        for (const e of [...data, ...typical(y, city)]) {
          // Year jobs overlap by one UTC day; retain each event's civil year only.
          if (local(e.peak, city, true).year === y) collected.set(e.id, e);
        }
        if (--pending === 0) {
          rows = [...collected.values()].sort((a, b) => a.peak - b.peak);
          render();
        }
      });
      subscriptions.push(stop);
      if (failed) stop();
    }
  }
  place.onchange = period.onchange = range.onchange = load;
  filter.onchange = render;
  signal.addEventListener(
    "abort",
    () => {
      cancel();
      clean();
    },
    { once: true },
  );
  load();
}
