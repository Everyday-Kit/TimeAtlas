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
import { eventImportance, importanceMatches } from "../domain/event-importance";
import { eventIcon } from "./event-icon";
import { openEventEducation } from "./event-education";
import type { CalendarRatings, RatingEntry } from "./calendar-ratings";
import type { createCalendarLayout } from "./calendar-layout";

type Panel = Pick<
  Ports,
  | "state"
  | "clock"
  | "name"
  | "dateText"
  | "clockLabel"
  | "selectTime"
  | "openDialog"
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
  showDialogStatus(body);
  import("./calendar-layout").then(({ createCalendarLayout }) => {
    if (!signal.aborted) mountEvents(body, p, reference, signal, createCalendarLayout);
  }).catch(() => {
    if (!signal.aborted)
      body.replaceChildren(button(t("Loading Failed · Retry", "加载失败 · 重试"), () => openEvents(body, p, reference, signal)));
  });
}
function mountEvents(
  body: HTMLElement,
  p: Panel,
  reference: number,
  signal: AbortSignal,
  layoutFactory: typeof createCalendarLayout,
) {
  const { state, clock, name, dateText, clockLabel } = p;
  const cities = [state.home, ...state.others].map((id) => clock(id));
  let city = cities[0]!,
    year = Math.max(1900, Math.min(2100, local(reference, city, true).year));
  const controls = el("div", "", "event-controls"),
    tabs = el("div", "", "astro-tabs"),
    note = el("p", "", "event-reference"),
    list = el("div", "", "event-results");
  const layout = layoutFactory();
  const ratingStatus = layout.status;
  body.replaceChildren(tabs, controls, layout.controls, note, list, layout.note);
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
  controls.append(layout.importanceField, layout.ratingField);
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
  const entries: RatingEntry[] = [];
  const empty = el("div", "", "event-empty");
  const relax = button(t("Relax Filters", "放宽筛选"), () => layout.relax(view === 0));
  empty.append(el("p", t("No matching events in this range.", "此时间范围内没有匹配的天象。")), relax);
  function updateRelax() {
    relax.hidden = layout.importance() === "all" && (view !== 0 || layout.minimum() === 0);
  }
  let ratings: CalendarRatings | undefined;
  let loadingRatings = false;
  let dateGroup = (row: EventRow) => String(row.peak);
  function arrange() {
    layout.arrange(list, entries, dateGroup);
    list.append(empty);
    empty.hidden = entries.length !== 0;
    ratings?.apply();
  }
  layout.onFilter = () => { updateRelax(); ratings?.apply(); };
  layout.onImportance = () => render();
  layout.onMode = () => { if (rows && view === 0) arrange(); };
  function startRatings() {
    if (ratings) return ratings.refresh();
    if (!entries.length || loadingRatings) return;
    loadingRatings = true;
    // Paint calendar rows before importing the shared observation code.
    import("./observation").then(({ createCalendarRatings }) => {
      if (signal.aborted) return;
      ratings = createCalendarRatings({
        body, entries, empty, status: ratingStatus, signal,
        city: () => city, minimum: () => layout.minimum(), calendar: () => view === 0,
      });
      ratings.refresh();
    }).catch(() => {
      if (signal.aborted) return;
      for (const { score } of entries) {
        score.dataset.status = "failed";
        score.textContent = t("Rating Unavailable", "评分失败");
      }
      ratingStatus.textContent = t("Rating unavailable. Reopen the calendar to retry.", "评分不可用，请重新打开日历重试。");
    }).finally(() => { loadingRatings = false; });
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
      openEventEducation(p.openDialog, e, title(e), about, signal, () =>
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
    ratings?.stop(view === 1 ? selected : undefined);
    entries.length = 0;
    layout.controls.hidden = view !== 0;
    layout.ratingField.hidden = view !== 0;
    layout.note.hidden = view !== 0;
    updateRelax();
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
        window.includes(e) && importanceMatches(e, layout.importance()),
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
    dateGroup = (e: EventRow) => {
      const wall = local(e.peak, city, true);
      const month = zh() ? wall.month + "月" : monthName(wall.month);
      return window.years.length > 1
        ? zh() ? wall.year + "年" + month : month + " " + wall.year
        : month;
    };
    for (const e of matches) {
      const entry = el("div", "", "event-entry");
      const b = el("button", "", "event-row");
      b.type = "button";
      b.dataset.type = e.type;
      b.dataset.eventId = e.id;
      const heading = el("strong", "", "event-name");
      heading.append(eventIcon(e), el("span", title(e)));
      const score = el("span", "", "event-rating");
      score.dataset.status = "pending";
      score.append(el("span", "—", "event-rating-placeholder"), el("span", t("Calculating…", "计算中…")));
      const level = eventImportance(e);
      const importance = el("span", level === 3 ? t("Major", "重大")
        : level === 2 ? t("Notable", "重要") : t("Routine", "常规"), "event-importance");
      importance.dataset.level = String(level);
      importance.setAttribute("aria-label", t("Importance", "重要程度") + " · " + importance.textContent);
      // Keep the static classification outside the asynchronously replaced score.
      const ratingLine = el("span", "", "event-rating-line");
      ratingLine.append(score, importance);
      b.append(heading, el("time", when(e)), ratingLine);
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
          openEventEducation(p.openDialog, e, title(e), about, signal, visibility);
        },
        t("About", "了解") + " · " + title(e),
      );
      about.classList.add("event-about");
      entry.append(b, about);
      entries.push({ row: e, element: entry, score, month: entry });
    }
    arrange();
    if (view === 0) {
      if (entries.length) ratingStatus.textContent = t("Calculating observing ratings…", "正在计算观测评分…");
      startRatings();
    }
  }
  let generation = 0;
  function load() {
    const current = ++generation;
    cancel();
    clean();
    ratings?.reset();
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
      ratings?.stop();
    },
    { once: true },
  );
  load();
}
