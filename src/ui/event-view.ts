import { closeDialog } from "./dialogs";
import { compactDateText } from "../domain/preferences";
import { figure, overhead } from "./event-figures";
import { earth } from "./event-earth";
import { el, button } from "./elements";
import { svg, t, $, zh } from "./dom";
import { body } from "./events-planets";
import { chartInput } from "./chart-input";
import { polar } from "../domain/paths";
import { MIN, local } from "../domain/engine";
import { createTimeController } from "../services/time-controller";
import { slices } from "../services/observation";
import { series, type Series } from "../domain/event-series";
import type { Plan } from "../domain/observation-window";
import type { Site, Clock } from "../domain/types";
import type { Ports } from "./ports";

const gold = "#cb8321",
  blue = "#408fc9",
  green = "#299b76";
export function explore(
  root: HTMLElement,
  plan: Plan,
  site: Site | undefined,
  device: boolean,
  city: Clock,
  p: Pick<Ports, "clockLabel" | "selectTime" | "lockedShare">,
  stamp: (at: number) => string,
  signal: AbortSignal,
) {
  const cancel = slices(series(plan, site, device), (data) => {
    if (signal.aborted) return;
    if (data instanceof Error || !data) {
      root.textContent = t("Chart unavailable.", "图表不可用。");
      return;
    }
    mount(data);
  });
  signal.addEventListener("abort", cancel, { once: true });
  function mount(data: Series) {
    const { start, end, points } = data,
      { event: e, best } = plan,
      span = end - start;
    const tabs = el("div", "", "astro-tabs"),
      box = el("div"),
      caption = el("div", "", "view-caption"),
      controls = el("div", "", "view-controls"),
      readout = el("div", "", "view-clock"),
      range = el("input");
    const targets =
      e.type === "conjunction"
        ? [body("Venus"), body("Jupiter")]
        : [
            e.type === "meteor"
              ? t("Radiant", "辐射点")
              : e.type === "solar"
                ? t("Sun", "太阳")
                : e.type === "lunar" || e.type === "phase"
                  ? t("Moon", "月亮")
                  : body(e.subtype),
          ];
    const state = { instant: e.peak, step: 5, live: false };
    let last = -Infinity,
      draw = (at: number) => {
        void at;
      },
      dispose = () => {};
    // This controller has no persistence or link to the card clock.
    const clock = createTimeController(
      state,
      false,
      () => state.instant,
      () => {},
      () => {
        if (state.instant >= end) {
          state.instant = end;
          clock.stop();
        }
        if (performance.now() - last > 80 || !clock.playing()) render();
      },
      sync,
    );
    const play = button("", () => {
      if (clock.playing()) {
        clock.stop();
        render();
      } else {
        if (state.instant >= end) state.instant = start;
        clock.play();
      }
      sync();
    });
    function sync() {
      const label = clock.playing() ? t("Pause", "暂停") : t("Play", "播放");
      play.textContent = play.title = label;
      play.setAttribute("aria-label", label);
    }
    sync();
    const speed = button(
      "5×",
      () => {
        state.step = state.step === 5 ? 30 : state.step === 30 ? 1 : 5;
        speed.textContent = state.step + t(" min/s", " 分/秒");
      },
      t("Minutes per Second", "每秒推进分钟数"),
    );
    speed.textContent = state.step + t(" min/s", " 分/秒");
    range.type = "range";
    range.min = String(start);
    range.max = String(end);
    range.step = "1";
    range.setAttribute("aria-label", t("Observation Time", "观测时刻"));
    function seek(at: number) {
      clock.select(Math.round(Math.min(end, Math.max(start, at))));
    }
    range.oninput = () => seek(+range.value);
    range.onkeydown = (ev) => {
      if (ev.key.startsWith("Arrow")) {
        ev.preventDefault();
        seek(state.instant + (/Right|Up/.test(ev.key) ? MIN : -MIN));
      }
    };
    controls.append(play, speed);
    if (!p.lockedShare)
      controls.append(
        button(t("Use Time", "使用此时间"), () => {
          p.selectTime(+range.value);
          closeDialog($("events-dialog"));
        }),
      );
    const marks = el("div", "", "view-controls");
    const jump = (name: string, at: number) => {
      const b = button(name, () => seek(at), name + " · " + stamp(at));
      marks.append(b);
    };
    jump(
      e.type === "meteor"
        ? t("Sample", "示例")
        : e.local
          ? t("Global Maximum", "全球食甚")
          : t("Event", "天象"),
      e.peak,
    );
    if (best) jump(t("Suggested", "建议"), best.point.at);
    if (e.local?.peak) jump(t("Local Maximum", "当地食甚"), e.local.peak);
    for (const c of [...(e.contacts ?? []), ...(e.local?.contacts ?? [])].sort(
      (a, b) => a.at - b.at,
    ))
      jump(
        c.name === "rise"
          ? t("Rise", "升起")
          : c.name === "set"
            ? t("Set", "落下")
            : c.name,
        c.at,
      );
    root.replaceChildren(
      tabs,
      box,
      caption,
      readout,
      range,
      controls,
      marks,
      el(
        "p",
        t("Geometric estimates · Local civil time", "几何估算 · 当地民用时间") +
          " · " +
          data.source,
        "event-reference",
      ),
    );
    function render() {
      last = performance.now();
      const at = state.instant;
      range.value = String(at);
      readout.textContent = stamp(at);
      range.setAttribute("aria-valuetext", stamp(at));
      draw(at);
    }
    const diagram = figure(e, site, data);
    if (
      (e.type === "lunar" && !diagram) ||
      (e.type === "solar" && e.local?.status === "uncertain")
    )
      tabs.before(
        el(
          "p",
          t(
            "Stage diagram unavailable near this boundary. Use the listed contact estimates.",
            "边界附近无法提供可靠食相图，请参考已列出的接触时刻。",
          ),
          "event-reference",
        ),
      );
    const views =
      data.basis === "global"
        ? []
        : [t("Altitude", "高度"), t("Sky Path", "天空轨迹")];
    if (diagram) views.push(diagram.title);
    const planet = ["conjunction", "elongation", "opposition"].includes(e.type);
    const orbits = t("Solar System", "太阳系"),
      conditions = t("Conditions", "观测条件");
    if (planet) views.push(orbits);
    if (planet || e.type === "meteor") views.push(conditions);
    if (e.type === "season") views.push(t("Daylight", "昼夜"));
    if (e.type === "solar")
      tabs.before(
        el(
          "strong",
          t(
            "Keep solar protection on throughout. Never rely on app timing to remove it.",
            "全程佩戴日食观测镜，切勿根据应用计时摘下防护。",
          ),
          "event-education-safety",
        ),
      );
    if (e.subtype === "newMoon")
      tabs.before(
        el(
          "p",
          t("New Moon is not a naked-eye target.", "新月不适合肉眼观测。"),
        ),
      );
    function show(index: number) {
      dispose();
      box.replaceChildren();
      caption.replaceChildren();
      Array.from(tabs.children).forEach((b, i) =>
        b.setAttribute("aria-pressed", String(i === index)),
      );
      const controller = new AbortController();
      dispose = () => controller.abort();
      const fixed = views[index] === conditions;
      if (fixed) clock.stop();
      play.disabled = speed.disabled = fixed;
      if (views[index] === orbits) {
        draw = overhead(e, box, caption);
        render();
        return;
      }
      if (e.type === "season" || fixed) {
        try {
          draw = earth(box, caption, site, controller.signal, e, data);
        } catch {
          controller.abort();
          box.textContent = t("Map unavailable.", "地图不可用。");
          caption.replaceChildren();
          draw = () => {};
        }
        render();
        return;
      }
      if (diagram && views[index] === diagram.title) {
        draw = diagram.mount(box, caption);
        render();
        return;
      }
      const sky = index === 1;
      const plot = svg("svg", {
        viewBox: sky ? "0 0 300 300" : "0 0 320 204",
        role: "slider",
        tabindex: 0,
        "aria-label": views[index],
        "aria-valuemin": start,
        "aria-valuemax": end,
      });
      const cursor = svg("g");
      box.append(plot);
      const label = (x: number, y: number, text: string) => {
        const node = svg("text", {
          x,
          y,
          fill: "currentColor",
          "font-size": 11,
          "text-anchor": "middle",
        });
        node.textContent = text;
        plot.append(node);
      };
      const x = (at: number) => 32 + (280 * (at - start)) / span,
        y = (alt: number) => 84 - alt * 0.8;
      if (sky) {
        for (const r of [42, 84, 126])
          plot.append(
            svg("circle", {
              cx: 150,
              cy: 150,
              r,
              fill: "none",
              stroke: "currentColor",
              opacity: r === 126 ? 0.7 : 0.22,
            }),
          );
        label(150, 15, t("N", "北"));
        label(150, 295, t("S", "南"));
        label(10, 154, t("W", "西"));
        label(290, 154, t("E", "东"));
        label(150, 150, "90°");
        label(150, 25, "0°");
      } else {
        for (const [alt, hue] of [
          [0, gold],
          [-6, blue],
          [-12, blue],
          [-18, blue],
        ] as const)
          plot.append(
            svg("rect", {
              x: 32,
              width: 280,
              y: y(alt === 0 ? 90 : alt + 6),
              height: alt === 0 ? 72 : 4.8,
              fill: hue,
              opacity: alt === 0 ? 0.13 : 0.05 - alt / 100,
            }),
          );
        for (const a of [90, 45, 0, -45, -90]) {
          label(15, y(a) + 4, a + "°");
          plot.append(
            svg("line", {
              x1: 32,
              x2: 312,
              y1: y(a),
              y2: y(a),
              stroke: "currentColor",
              opacity: a === 0 ? 0.7 : 0.15,
            }),
          );
        }
        for (const fraction of [0, 0.5, 1]) {
          const at = start + span * fraction;
          const wall = local(at, city, true);
          label(63 + 214 * fraction, 183, p.clockLabel(wall));
          label(
            63 + 214 * fraction,
            198,
            compactDateText(wall, local(start, city, true).year, zh()),
          );
        }
        function strip(a: number, b: number, row: number, color: string) {
          plot.append(
            svg("rect", {
              x: x(a),
              width: Math.max(1, x(b) - x(a)),
              y: row,
              height: 4,
              fill: color,
            }),
          );
        }
        if (best) strip(best.start, best.end, 160, green);
        for (const r of data.above) strip(r.start, r.end, 165, blue);
        for (const at of [
          e.peak,
          best?.point.at,
          ...(e.contacts ?? []).map((c) => c.at),
          ...(e.local?.contacts ?? []).map((c) => c.at),
        ]) {
          if (at !== undefined)
            plot.append(
              svg("line", {
                x1: x(at),
                x2: x(at),
                y1: 10,
                y2: 156,
                stroke: at === best?.point.at ? green : "currentColor",
                "stroke-dasharray": at === e.peak ? "5 3" : "1 4",
                opacity: 0.65,
              }),
            );
        }
      }
      const colors = [e.type === "solar" ? gold : blue, green, gold];
      const legend = el("div", "", "view-legend");
      const lines = [...targets];
      if (!sky && e.type !== "solar") lines.push(t("Sun", "太阳"));
      const samples: { x: number; y: number; at: number }[] = [];
      const values: HTMLElement[] = [];
      const position = (s: NonNullable<(typeof points)[number]>, i: number) => {
        const h =
          i === 0
            ? s
            : i === 1 && s.second
              ? s.second
              : { altitude: s.sun, azimuth: 0 };
        return sky
          ? polar(h.altitude, h.azimuth, s.at)
          : { x: x(s.at), y: y(h.altitude), at: s.at };
      };
      lines.forEach((name, i) => {
        const color = colors[i >= targets.length ? 2 : i]!;
        const text = el("span"),
          swatch = el("i");
        swatch.style.background = color;
        text.append(swatch, name + " ");
        values.push(el("b"));
        text.append(values[i]!);
        legend.append(text);
        let d = "",
          pen = false;
        for (let j = 0; j < points.length; j++) {
          const s = points[j],
            pt = s && position(s, i);
          if (!pt) {
            pen = false;
            continue;
          }
          if (sky) samples.push(pt);
          d += (pen ? "L" : "M") + pt.x.toFixed(2) + " " + pt.y.toFixed(2);
          pen = true;
          const prev = points[j - 1],
            a = prev && position(prev, i);
          if (
            sky &&
            j % 40 === 20 &&
            a &&
            Math.hypot(a.x - pt.x, a.y - pt.y) > 0.05
          )
            plot.append(
              svg("path", {
                d: "M-6 -3L0 0L-6 3",
                fill: "none",
                stroke: color,
                "stroke-width": 2,
                transform:
                  "translate(" +
                  pt.x +
                  " " +
                  pt.y +
                  ") rotate(" +
                  (Math.atan2(pt.y - a.y, pt.x - a.x) * 180) / Math.PI +
                  ")",
              }),
            );
        }
        plot.append(
          svg("path", { d, stroke: color, fill: "none", "stroke-width": 2 }),
        );
      });
      plot.append(cursor);
      caption.append(
        legend,
        el(
          "div",
          sky
            ? t(
                "Zenith at center. Arrows follow time. Below-horizon tracks omitted.",
                "中心为天顶，箭头指向时间前进方向。地平线下轨迹隐藏。",
              )
            : t(
                "Dashed · Event / sample. Gold above 0°. Twilight to −6°, −12°, −18°.",
                "虚线为天象或示例。金色为 0° 以上，曙暮光分界 −6°、−12°、−18°。",
              ) +
                (best
                  ? t(" Green · Suggested interval.", " 绿色为建议时段。")
                  : "") +
                (data.above.length
                  ? t(" Blue · Eclipse above horizon.", " 蓝色为地平线上食程。")
                  : ""),
          "event-reference",
        ),
      );
      chartInput(
        plot,
        controller.signal,
        (ev) => {
          const m = plot.getScreenCTM();
          if (!m) return;
          const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(
            m.inverse(),
          );
          if (!sky) seek(start + (span * (pt.x - 32)) / 280);
          else if (samples.length) {
            const dist = (a: (typeof samples)[number]) =>
              Math.hypot(a.x - pt.x, a.y - pt.y);
            seek(samples.reduce((a, b) => (dist(a) < dist(b) ? a : b)).at);
          }
        },
        (n) => seek(state.instant + n * MIN),
      );
      draw = (at) => {
        plot.setAttribute("aria-valuenow", String(at));
        plot.setAttribute("aria-valuetext", stamp(at));
        cursor.replaceChildren();
        if (!sky)
          cursor.append(
            svg("line", {
              x1: x(at),
              x2: x(at),
              y1: 8,
              y2: 168,
              stroke: "currentColor",
            }),
          );
        const s = data.at(at);
        values.forEach((node, i) => {
          if (!s) {
            node.textContent = "—";
            return;
          }
          const h =
            i === 0
              ? s
              : i === 1 && s.second
                ? s.second
                : { altitude: s.sun, azimuth: 0 };
          node.textContent =
            h.altitude.toFixed(1) +
            "°" +
            (sky
              ? " / " +
                (Math.abs(h.altitude) > 89.99
                  ? "—"
                  : h.azimuth.toFixed(1) + "°")
              : "") +
            (h.altitude < 0 ? t(" Below", " 地平线下") : "");
          const pt = position(s, i);
          if (pt)
            cursor.append(
              svg("circle", {
                cx: pt.x,
                cy: pt.y,
                r: 4,
                fill: colors[i >= targets.length ? 2 : i],
                stroke: "var(--paper)",
              }),
            );
        });
      };
      render();
    }
    views.forEach((v, i) => {
      const b = el("button", v);
      b.onclick = () => show(i);
      tabs.append(b);
    });
    show(0);
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) clock.stop();
      },
      { signal },
    );
    signal.addEventListener(
      "abort",
      () => {
        clock.stop();
        dispose();
      },
      { once: true },
    );
  }
}
