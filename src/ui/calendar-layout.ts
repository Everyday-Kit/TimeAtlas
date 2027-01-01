import { el } from "./elements";
import { t } from "./dom";
import { dropdown } from "./dropdown";
import type { ImportanceFilter } from "../domain/event-importance";
import { supermoon, type EventRow } from "../domain/events";
import type { RatingEntry } from "./calendar-ratings";

const names = () => [
  t("Solar and Lunar Eclipses", "日食与月食"),
  t("Planetary Events", "行星天象"),
  t("Meteor Showers", "流星雨"),
  t("Supermoons", "超级月亮"),
  t("Moon Phases", "常规月相"),
  t("Equinoxes and Solstices", "二分二至"),
];
// Each event belongs to exactly one group; supermoons must not also appear
// in the ordinary phase group. Ranking within a group stays chronological.
export function eventGroup(e: EventRow) {
  return e.type === "solar" || e.type === "lunar" ? 0
    : e.type === "meteor" ? 2 : e.type === "season" ? 5
    : e.type === "phase" ? supermoon(e) ? 3 : 4 : 1;
}
function read(key: string, fallback: string) {
  try { return localStorage.getItem("timeatlas-event-" + key) ?? fallback; }
  catch { return fallback; }
}
function save(key: string, value: string) {
  try { localStorage.setItem("timeatlas-event-" + key, value); }
  catch { /* Local display preferences are optional. */ }
}
export function createCalendarLayout() {
  const controls = el("div", "", "event-layout-controls"),
    status = el("p", "", "event-reference event-rating-status"),
    note = el("p", t(
      "Ratings use city coordinates and geometric conditions only. Open details for precise location.",
      "星级按城市坐标及天文几何条件估算；精确定位请打开详情。",
    ), "event-reference");
  status.setAttribute("role", "status");
  let byType = read("group-mode", "date") === "type";
  // The trigger is the single source of truth; preferences use stable machine
  // values rather than localized captions. A programmatic reset commits once.
  function preference(id: string, key: string, label: string,
    options: { value: string; label: string }[], fallback: string, change: () => void) {
    const field = el("div", "", "event-filter-field"), trigger = el("button");
    trigger.id = "events-" + id;
    trigger.setAttribute("aria-label", label);
    field.append(el("span", label, "event-filter-label"), trigger);
    const stored = read(key, fallback);
    const write = dropdown(trigger, options, options.some(o => o.value === stored) ? stored : fallback);
    const set = (value: string) => { write(value); save(key, value); };
    trigger.onchange = () => { save(key, trigger.value); change(); };
    return { field, trigger, set };
  }
  const importance = preference("importance", "importance", t("Importance", "天象重要性"), [
    { value: "all", label: t("All Levels", "全部级别") },
    { value: "notable", label: t("Notable+", "重要及以上") },
    { value: "major", label: t("Major Only", "仅重大") },
  ], "notable", () => api.onImportance());
  const rating = preference("rating", "minimum-rating", t("Rating", "观测条件"),
    Array.from({ length: 6 }, (_, n) => ({
      value: String(n), label: n ? n + "★" + (n === 5 ? "" : "+") : t("All Ratings", "全部星级"),
    })), "0", () => api.onFilter());
  rating.field.classList.add("event-rating-filter");
  const api = {
    controls, status, note, importanceField: importance.field, ratingField: rating.field,
    importance: () => importance.trigger.value as ImportanceFilter,
    minimum: () => Number(rating.trigger.value), arrange,
    onFilter: () => {}, onMode: () => {}, onImportance: () => {},
    relax(calendar: boolean) {
      importance.set("all");
      if (calendar) rating.set("0");
      api.onImportance();
    },
  };
  const group = el("div", "", "atlas-duration-options event-group-mode");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", t("Group Events", "天象分组"));
  [t("By Date", "按日期"), t("By Type", "按类型")].forEach((text, i) => {
    const wrapper = el("label"), input = el("input");
    input.type = "radio";
    input.name = "event-group-mode";
    input.value = String(i);
    input.checked = i === Number(byType);
    input.setAttribute("aria-label", text);
    input.onchange = () => {
      byType = i === 1;
      save("group-mode", byType ? "type" : "date");
      api.onMode();
    };
    wrapper.append(input, el("span", text));
    group.append(wrapper);
  });
  controls.append(group, status);
  function arrange(list: HTMLElement, entries: RatingEntry[], date: (e: EventRow) => string) {
    const groups = new Map<string, HTMLElement>();
    const fragment = document.createDocumentFragment();
    const ordered = byType
      ? [...entries].sort((a,b) => eventGroup(a.row) - eventGroup(b.row) || a.row.peak - b.row.peak)
      : entries;
    const titles = names();
    for (const entry of ordered) {
      const type = eventGroup(entry.row);
      const key = byType ? String(type) : date(entry.row);
      let group = groups.get(key);
      if (!group) {
        if (byType) {
          const section = el("details", "", "event-type-group");
          section.dataset.group = key;
          section.open = read("group-" + key, type < 4 ? "1" : "0") === "1";
          const summary = el("summary");
          summary.append(el("span", titles[type]), el("span", "", "event-group-count"));
          section.append(summary);
          section.ontoggle = () => {
            if (section.isConnected) save("group-" + key, section.open ? "1" : "0");
          };
          fragment.append(section);
          group = section;
        } else {
          const heading = el("h3", key);
          fragment.append(heading);
          group = heading;
        }
        groups.set(key, group);
      }
      (byType ? group : fragment).append(entry.element);
      entry.month = group;
    }
    list.replaceChildren(fragment);
    // Counts are initially unfiltered; the rating controller updates them
    // without rebuilding rows or restarting pending jobs.
    if (byType) for (const heading of groups.values()) {
      const count = heading.querySelector(".event-group-count");
      if (count) count.textContent = String(heading.querySelectorAll(".event-entry").length);
    }
  }
  return api;
}
