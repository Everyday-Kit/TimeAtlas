import { typical, planetTitle } from "./events-planets";
import { solarName } from "./events-eclipse";
import { t, zh } from "./dom";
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
import { cachedObservation, observation } from "../services/observation";
import { ratingMatches, ratingPriority, recommendation } from "../domain/calendar-rating";
import type { Assessment } from "../domain/observation-rating";
import { calendarRating } from "./observation-rating";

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
  const ratingFilter = el("div", "", "atlas-duration-options event-rating-filter"),
    ratingNote = el("p", "", "event-reference event-rating-note"),
    ratingStatus = el("p", "", "event-reference event-rating-status");
  ratingFilter.setAttribute("role", "group");
  ratingFilter.setAttribute("aria-label", t("Minimum Observing Rating", "最低观测星级"));
  ratingStatus.setAttribute("role", "status");
  ratingNote.textContent = t(
    "Ratings use city coordinates and geometric conditions only. Open details for precise location.",
    "星级按城市坐标及天文几何条件估算；精确定位请打开详情。",
  );
  body.replaceChildren(tabs, controls, note, ratingFilter, ratingNote, ratingStatus, list);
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
  const preferenceKey = "timeatlas-event-minimum-rating";
  let minimum = 0;
  try {
    const saved = Number(localStorage.getItem(preferenceKey));
    if (Number.isInteger(saved) && saved >= 0 && saved <= 5) minimum = saved;
  } catch { /* Storage may be unavailable in private browsing. */ }
  const ratings = new Map<string, Assessment | Error>();
  type Entry = { row: EventRow; element: HTMLElement; score: HTMLElement; month: HTMLElement };
  const entries: Entry[] = [];
  const empty = el("p", t("No matching events in this range.", "此时间范围内没有匹配的天象。"));
  let activeRating: { id: string; stop: () => void } | undefined;
  let ratingTimer = 0;
  const site = () => city.type === "city" ? { lat: city.lat, lon: city.lon } : undefined;
  for (let i = 0; i <= 5; i++) {
    const label = el("label"), input = el("input"), span = el("span",
      i === 0 ? t("All", "全部") : i + "★" + (i === 5 ? "" : "+"));
    input.type = "radio";
    input.name = "events-rating";
    input.value = String(i);
    input.checked = i === minimum;
    input.setAttribute("aria-label", i === 0 ? t("All Ratings", "全部星级") :
      t("At Least " + i + " Stars", "至少 " + i + " 星"));
    input.onchange = () => {
      minimum = i;
      try { localStorage.setItem(preferenceKey, String(i)); } catch { /* Optional preference. */ }
      applyRatings();
    };
    label.append(input, span);
    ratingFilter.append(label);
  }
  function stopRatings(keep?: string) {
    clearTimeout(ratingTimer);
    if (activeRating && activeRating.id !== keep) {
      activeRating.stop();
      activeRating = undefined;
    }
  }
  function applyRatings() {
    if (view !== 0) return;
    const visibleMonths = new Set<HTMLElement>();
    let count = 0, pending = 0;
    for (const entry of entries) {
      const value = ratings.get(entry.row.id);
      const show = ratingMatches(value, minimum);
      entry.element.hidden = !show;
      if (show) { count++; visibleMonths.add(entry.month); }
      if (value === undefined) pending++;
    }
    for (const entry of entries) entry.month.hidden = !visibleMonths.has(entry.month);
    empty.hidden = count !== 0;
    ratingStatus.textContent = pending ? t("Calculating observing ratings…", "正在计算观测评分…") : "";
  }
  function scheduleRatings() {
    clearTimeout(ratingTimer);
    if (signal.aborted || view !== 0 || activeRating) return;
    ratingTimer = window.setTimeout(runRating, 0);
  }
  function runRating() {
    if (signal.aborted || view !== 0 || activeRating) return;
    const bounds = body.getBoundingClientRect();
    const visible = (entry: Entry) => {
      const rect = entry.element.getBoundingClientRect();
      return rect.height > 0 && rect.bottom > bounds.top && rect.top < bounds.bottom;
    };
    const next = entries.filter(entry => !ratings.has(entry.row.id))
      .sort((a,b) => ratingPriority(a.row) - ratingPriority(b.row) ||
        Number(visible(b)) - Number(visible(a)) || a.row.peak - b.row.peak)[0];
    if (!next) return;
    const task = { id: next.row.id, stop: () => {} };
    activeRating = task;
    task.stop = observation(next.row, site(), city, false, result => {
      if (activeRating !== task || signal.aborted) return;
      activeRating = undefined;
      const value = result instanceof Error ? result : recommendation(result);
      ratings.set(task.id, value);
      const entry = entries.find(entry => entry.row.id === task.id);
      if (entry) calendarRating(entry.score, value);
      applyRatings();
      scheduleRatings();
    });
  }
  const buttons = [t("Calendar", "天象日历"), t("Visibility", "可见性")].map(
    (label, i) => {
      const b = el("button", label);
      b.onclick = () => {
        view = i;
        render();
      };
      tabs.append(b);
      return b;
    },
  );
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
    const heading = el("h3", "", "observation-heading");
    heading.tabIndex = -1;
    const about = button(t("About", "了解"), () =>
      openEventEducation(e, title(e), about, signal, () =>
        heading.focus({ preventScroll: true }),
      ),
    );
    heading.append(eventIcon(e), el("span", title(e)), about);
    const panel = el("div", "", "observation");
    list.append(heading, panel);
    const controller = new AbortController();
    clean = () => controller.abort();
    function start() {
      showDialogStatus(panel);
      import("./observation")
        .then(({ observe }) => {
          if (!controller.signal.aborted)
            observe(
              panel,
              e,
              city,
              p,
              reference,
              stamp,
              when,
              controller.signal,
            );
        })
        .catch(() => {
          if (!controller.signal.aborted)
            panel.replaceChildren(
              button(t("Loading Failed · Retry", "加载失败 · 重试"), start),
            );
        });
    }
    start();
  }
  function render() {
    clean();
    clean = () => {};
    stopRatings(view === 1 ? selected : undefined);
    entries.length = 0;
    ratingFilter.hidden = ratingNote.hidden = ratingStatus.hidden = view !== 0;
    ratingStatus.textContent = "";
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
    let group = "", monthHeading: HTMLElement;
    for (const e of matches) {
      const wall = local(e.peak, city, true);
      const month = zh() ? wall.month + "月" : monthName(wall.month);
      const key =
        window.years.length > 1
          ? zh()
            ? wall.year + "年" + month
            : month + " " + wall.year
          : month;
      if (group !== key) {
        monthHeading = el("h3", key);
        list.append(monthHeading);
        group = key;
      }
      const entry = el("div", "", "event-entry");
      const b = el("button", "", "event-row");
      b.type = "button";
      b.dataset.type = e.type;
      b.dataset.eventId = e.id;
      const heading = el("strong", "", "event-name");
      heading.append(eventIcon(e), el("span", title(e)));
      const score = el("span", "", "event-rating");
      const cached = cachedObservation(e, site(), city);
      if (cached) ratings.set(e.id, recommendation(cached));
      calendarRating(score, ratings.get(e.id));
      b.append(heading, el("time", when(e)), score);
      const visibility = () => {
        selected = e.id;
        view = 1;
        render();
        list.querySelector("h3")?.focus({ preventScroll: true });
      };
      b.onclick = visibility;
      const about = button(
        t("About", "了解"),
        () => {
          openEventEducation(e, title(e), about, signal, visibility);
        },
        t("About", "了解") + " · " + title(e),
      );
      about.classList.add("event-about");
      entry.append(b, about);
      list.append(entry);
      entries.push({ row: e, element: entry, score, month: monthHeading! });
    }
    list.append(empty);
    applyRatings();
    scheduleRatings();
  }
  let generation = 0;
  function load() {
    const current = ++generation;
    cancel();
    clean();
    stopRatings();
    ratings.clear();
    rows = undefined;
    city = clock(place.value);
    const mode = range.value as EventRange;
    const referenceYear = local(reference, city, true).year;
    const minimum =
      mode === "upcoming"
        ? Math.max(1900, Math.min(2100, referenceYear))
        : 1900;
    year =
      mode === "next3"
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
      (window.truncated
        ? t(" · Coverage: 1900–2100", " · 数据范围：1900–2100")
        : "");
    showDialogStatus(list, "calculating");
    render();
    const subscriptions: (() => void)[] = [];
    cancel = () => subscriptions.forEach((stop) => stop());
    const collected = new Map<string, EventRow>();
    let pending = window.years.length,
      failed = false;
    if (!pending) {
      rows = [];
      render();
      return;
    }
    for (const y of window.years) {
      if (failed) break;
      // Annual rows are global; local eclipse contacts belong to the rating/detail job.
      const stop = events({ year: y }, (data) => {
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
      stopRatings();
    },
    { once: true },
  );
  load();
}
