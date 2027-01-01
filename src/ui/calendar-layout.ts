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
  let minimum = Number(read("minimum-rating", "0"));
  if (!Number.isInteger(minimum) || minimum < 0 || minimum > 5) minimum = 0;
  let byType = read("group-mode", "date") === "type";
  const storedImportance = read("importance", "notable");
  let importance: ImportanceFilter = storedImportance === "all" || storedImportance === "major"
    ? storedImportance : "notable";
  const importanceField = el("div", "", "event-filter-field"),
    ratingField = el("div", "", "event-filter-field event-rating-filter"),
    importanceButton = el("button"),
    ratingButton = el("button");
  importanceButton.id = "events-importance";
  ratingButton.id = "events-rating";
  const importanceLabel = t("Importance", "天象重要性");
  importanceButton.setAttribute("aria-label", importanceLabel);
  ratingButton.setAttribute("aria-label", t("Viewing Conditions", "观测条件"));
  importanceField.append(el("span", importanceLabel, "event-filter-label"), importanceButton);
  ratingField.append(el("span", t("Rating", "观测条件"), "event-filter-label"), ratingButton);
  const writeImportance = dropdown(importanceButton, [
    { value: "all", label: t("All Levels", "全部级别") },
    { value: "notable", label: t("Notable+", "重要及以上") },
    { value: "major", label: t("Major Only", "仅重大") },
  ], importance);
  const writeRating = dropdown(ratingButton, [
    { value: "0", label: t("All Ratings", "全部星级") },
    ...[1, 2, 3, 4, 5].map(n => ({
      value: String(n), label: n + "★" + (n === 5 ? "" : "+"),
    })),
  ], String(minimum));
  const api = {
    controls, status, note, importanceField, ratingField, importance: () => importance,
    minimum: () => minimum, arrange, onFilter: () => {}, onMode: () => {}, onImportance: () => {},
    relax(calendar: boolean) {
      importance = "all";
      writeImportance(importance);
      save("importance", importance);
      if (calendar) {
        minimum = 0;
        writeRating("0");
        save("minimum-rating", "0");
      }
      api.onImportance();
    },
  };
  importanceButton.onchange = () => {
    importance = importanceButton.value as ImportanceFilter;
    save("importance", importance);
    api.onImportance();
  };
  ratingButton.onchange = () => {
    minimum = Number(ratingButton.value);
    save("minimum-rating", String(minimum));
    api.onFilter();
  };
  function radio(key: string, label: string, options: string[], selected: number, change: (n: number) => void) {
    const host = el("div", "", "atlas-duration-options " + key);
    host.setAttribute("role", "group");
    host.setAttribute("aria-label", label);
    options.forEach((text, i) => {
      const wrapper = el("label"), input = el("input");
      input.type = "radio";
      input.name = key;
      input.value = String(i);
      input.checked = i === selected;
      input.setAttribute("aria-label", text);
      input.onchange = () => change(i);
      wrapper.append(input, el("span", text));
      host.append(wrapper);
    });
    return host;
  }
  controls.append(
    radio("event-group-mode", t("Group Events", "天象分组"),
      [t("By Date", "按日期"), t("By Type", "按类型")], Number(byType),
      n => { byType = n === 1; save("group-mode", byType ? "type" : "date"); api.onMode(); }),
    status,
  );
  function arrange(list: HTMLElement, entries: RatingEntry[], date: (e: EventRow) => string) {
    const groups = new Map<string, { heading: HTMLElement; target: HTMLElement }>();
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
          group = { heading: section, target: section };
        } else {
          const heading = el("h3", key);
          fragment.append(heading);
          group = { heading, target: fragment as unknown as HTMLElement };
        }
        groups.set(key, group);
      }
      group.target.append(entry.element);
      entry.month = group.heading;
    }
    list.replaceChildren(fragment);
    // Counts are initially unfiltered; the rating controller updates them
    // without rebuilding rows or restarting pending jobs.
    for (const { heading } of groups.values()) {
      const count = heading.querySelector(".event-group-count");
      if (count) count.textContent = String(heading.querySelectorAll(".event-entry").length);
    }
  }
  return api;
}
