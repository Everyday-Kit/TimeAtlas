import type { Clock } from "../domain/types";
import { bounds, changes, first, last, rule } from "../domain/civil";
import { offsetLabel } from "../domain/engine";
import { difference, forecast, type Step } from "../domain/forecast";
import { el } from "./elements";
import { t, svg, zh } from "./dom";
import type { MapPorts } from "./daylight-panel";
import {
  eventText,
  note,
  stamp,
  status,
  upcoming,
  yearNav,
} from "./clock-labels";
const yearOf = (ms: number) =>
  Math.max(first, Math.min(last, new Date(ms).getUTCFullYear()));
const diff = (n?: number) =>
  n === undefined ? t("Unknown", "未知") : offsetLabel(n);
function axis() {
  const axis = el("div", "", "forecast-axis");
  for (let m = 1; m <= 12; m++) axis.append(el("span", String(m)));
  return axis;
}
function chart(year: number, initial: number, steps: Step[]) {
  const [start, end] = bounds(year);
  const plot = svg("svg", {
    viewBox: "0 0 600 34",
    preserveAspectRatio: "none",
    "aria-hidden": true,
  });
  const values = [initial, ...steps.map((e) => e.to)],
    low = Math.min(...values),
    high = Math.max(...values);
  const y = (v: number) =>
    high === low ? 17 : 27 - (20 * (v - low)) / (high - low);
  let d = "M0 " + y(initial);
  for (const e of steps) {
    const at = (600 * (e.at - start)) / (end - start);
    d += " H" + at + " V" + y(e.to);
    plot.append(
      svg("circle", { cx: at, cy: y(e.to), r: 3, fill: "currentColor" }),
    );
  }
  plot.append(
    svg("path", {
      d: d + " H600",
      stroke: "currentColor",
      "stroke-width": 2,
      "vector-effect": "non-scaling-stroke",
      fill: "none",
    }),
  );
  const strip = el("div", "", "forecast-strip");
  strip.append(plot);
  for (let i = 1; i < 12; i++) {
    const grid = el("i");
    grid.style.left = ((Date.UTC(year, i) - start) * 100) / (end - start) + "%";
    strip.append(grid);
  }
  return strip;
}
function cursor(host: HTMLElement, year: number, ms: number) {
  const [a, b] = bounds(year);
  host.style.setProperty(
    "--selected",
    ms >= a && ms < b ? (100 * (ms - a)) / (b - a) + "%" : "-5px",
  );
}
export function cityYear(box: HTMLElement, c: Clock, ms: number) {
  function draw(year: number) {
    const items = changes(c, ...bounds(year), true),
      initial = rule(c, Date.UTC(year, 0));
    box.replaceChildren(
      el("p", status(c, ms)),
      el("p", upcoming(c, ms)),
      yearNav(year, draw),
    );
    if (initial) {
      box.append(
        axis(),
        chart(
          year,
          initial.offset,
          items.map((e) => ({
            at: e.at,
            from: e.before.offset,
            to: e.after.offset,
          })),
        ),
      );
      box.append(
        el(
          "div",
          "UTC" +
            offsetLabel(initial.offset) +
            " · " +
            (initial.dst ? t("DST", "夏令时") : t("Standard", "标准时")),
        ),
      );
      for (const e of items)
        box.append(
          el(
            "p",
            eventText(e) +
              " · " +
              (e.after.dst ? t("DST", "夏令时") : t("Standard", "标准时")),
          ),
        );
      if (!items.length)
        box.append(el("p", t("No change this year", "本年度无变更")));
    } else box.append(el("p", t("Unknown", "未知")));
    box.append(
      el(
        "small",
        t(
          "UTC year · ignores simulated DST settings · ",
          "UTC 年度 · 不受模拟夏令时设置影响 · ",
        ) + note(),
      ),
    );
    cursor(box, year, ms);
  }
  draw(yearOf(ms));
}
export function groupForecast(ports: MapPorts) {
  const { state, clock, name } = ports;
  const section = el("details"),
    heading = el("summary"),
    body = el("div", "", "forecast");
  section.append(heading, body);
  let ms = 0,
    year = 0,
    key = "",
    manual = false;
  const labels = new Map<Clock, HTMLElement>();
  function draw() {
    labels.clear();
    const base = clock(state.home),
      events = new Map<number, string[]>();
    const nav = yearNav(year, (y) => {
      year = y;
      manual = true;
      draw();
    });
    nav.append(
      el(
        "small",
        t(
          "UTC year · differences at selected time",
          "UTC 年度 · 数值为所选时刻的实际时差",
        ),
      ),
    );
    const head = el("div", "", "forecast-base");
    head.append(el("strong", t("Home · ", "当前城市 · ") + name(base)), axis());
    body.replaceChildren(nav, head);
    if (!state.others.length)
      body.append(
        el("p", t("Add another city to compare.", "请添加其他城市进行比较。")),
      );
    const cache = new Map<string, ReturnType<typeof forecast>>();
    for (const id of state.others) {
      const c = clock(id),
        zone = c.zone + "/" + c.fixedOffset;
      if (!cache.has(zone)) cache.set(zone, forecast(base, c, year));
      const f = cache.get(zone),
        details = el("details"),
        summary = el("summary"),
        label = el("strong");
      labels.set(c, label);
      summary.append(el("span", name(c)), label);
      details.append(summary);
      if (f) {
        summary.append(chart(year, f.initial, f.steps));
        details.append(
          el("div", t("Start of year ", "年初 ") + diff(f.initial)),
        );
        for (const e of f.steps) {
          const line = diff(e.from) + " → " + diff(e.to);
          details.append(el("div", stamp(e.at) + " UTC · " + line));
          if (!events.has(e.at)) events.set(e.at, []);
          events.get(e.at)!.push(name(c) + " " + line);
        }
        if (!f.steps.length)
          details.append(el("small", t("Constant difference", "全年时差不变")));
      } else details.append(el("small", t("No rule data", "无规则数据")));
      body.append(details);
    }
    for (const [at, lines] of [...events].sort((a, b) => a[0] - b[0])) {
      const row = el("p", stamp(at) + " UTC");
      row.append(el("br"), lines.join(" · "));
      body.append(row);
    }
    body.append(el("small", note()));
    refresh();
  }
  function refresh() {
    const base = clock(state.home);
    cursor(body, year, ms);
    for (const [c, label] of labels) {
      const value = diff(difference(base, c, ms));
      if (label.textContent !== value) label.textContent = value;
    }
  }
  section.ontoggle = () => {
    if (section.open) draw();
  };
  function update(at: number) {
    ms = at;
    if (!manual) year = yearOf(at);
    const id = [zh(), year, state.home, ...state.others].join("/");
    if (key !== id) {
      key = id;
      heading.textContent = t("Time Difference Forecast", "时差变化预测");
      if (section.open) draw();
    } else if (section.open) refresh();
  }
  return { section, update };
}
