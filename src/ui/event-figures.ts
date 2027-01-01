import { moonSize, pair, stages, orbit } from "../domain/event-geometry";
import { disk } from "../domain/sky";
import type { EventRow } from "../domain/events-model";
import type { Series } from "../domain/event-series";
import type { Site } from "../domain/types";
import { svg, t } from "./dom";
import { el } from "./elements";
import { body } from "./events-planets";
const gold = "#edb74d",
  blue = "#488ab7",
  dark = "#172944";
export function figure(e: EventRow, site: Site | undefined, data: Series) {
  const stage = site && stages(e, site);
  const close = e.type === "conjunction",
    phase = e.type === "phase";
  if (!stage && !close && !phase && e.type !== "elongation") return;
  const title = stage
    ? t("Stages", "食相")
    : phase
      ? t("Moon Disk", "月面")
      : t("Separation", "角距");
  function mount(box: HTMLElement, caption: HTMLElement) {
    const plot = svg("svg", {
      viewBox: "0 0 320 172",
      role: "img",
      "aria-label": title,
    });
    box.append(plot);
    const output = el("div", "", "view-output");
    caption.append(output);
    function circle(
      cx: number,
      cy: number,
      r: number,
      fill: string,
      stroke = "none",
    ) {
      plot.append(svg("circle", { cx, cy, r, fill, stroke }));
    }
    function label(x: number, y: number, text: string) {
      const n = svg("text", {
        x,
        y,
        fill: "currentColor",
        "text-anchor": "middle",
        "font-size": 12,
      });
      n.textContent = text;
      plot.append(n);
    }
    const note = (en: string, cn: string) =>
      caption.append(el("p", t(en, cn), "event-reference"));
    if (phase) {
      note(
        "Geocentric diameter, radius 1,737.4 km. Sunlit side rotated right. Reference full Moon at 384,400 km. Diameter change only, not brightness.",
        "地心角直径，月球半径 1,737.4 km。亮面旋至右侧。参照满月距离 384,400 km。仅比较直径，不代表亮度。",
      );
      return (at: number) => {
        const m = moonSize(at);
        plot.replaceChildren();
        circle(82, 75, 53 * m.ratio, dark, blue);
        plot.append(
          svg("path", {
            d: disk(m.light),
            fill: gold,
            transform: "translate(82 75) scale(" + 5.3 * m.ratio + ")",
          }),
        );
        circle(238, 75, 53, gold, blue);
        label(82, 154, m.minutes.toFixed(2) + "′");
        label(
          238,
          154,
          t("Reference", "参照") + " " + m.reference.toFixed(2) + "′",
        );
        output.textContent =
          t("Illuminated", "照明比例") +
          " " +
          (100 * m.light).toFixed(1) +
          "% · " +
          Math.round(m.km) +
          " km · Δ " +
          (m.ratio >= 1 ? "+" : "") +
          ((m.ratio - 1) * 100).toFixed(2) +
          "%";
      };
    }
    if (stage) {
      const solar = e.type === "solar";
      note(
        solar
          ? "Local apparent disks · C1–C4. Separation rotated right, common angular scale. Keep solar protection on throughout. Never remove it based on app timing."
          : "Global contacts · Dark inner umbra, pale outer penumbra. Moon at right. Common scale in the shadow plane, rotated to show separation. Approximate edges. Rise/set is local.",
        solar
          ? "当地视圆面 · C1–C4。中心连线旋至向右，角度同比例。全程佩戴日食观测镜，切勿根据应用计时摘下防护。"
          : "全球接触时刻 · 内深色为本影，外浅色为半影。月球在右，按影平面同比例绘制并旋转至水平方向。边界为估算，升落为当地时刻。",
      );
      return (at: number) => {
        const { outer, inner, body, gap, scale, unit } = stage(at);
        const r = body * scale,
          x = 96 + gap * scale;
        plot.replaceChildren();
        circle(96, 76, outer * scale, solar ? gold : "#8695b5");
        if (inner) circle(96, 76, inner * scale, dark);
        if (x - r < 320)
          circle(x, 76, r, solar ? dark : "#edb74d99", solar ? blue : gold);
        label(
          160,
          159,
          x + r > 320
            ? t("Beyond Frame →", "超出画面 →")
            : t("Center Separation", "中心距") +
                " " +
                (gap * unit).toFixed(solar ? 4 : 0) +
                (solar ? "°" : " km"),
        );
        const s = data.at(at);
        const phase = s?.shadow?.kind;
        output.textContent =
          (phase === "total"
            ? t("Total", "全食")
            : phase === "annular"
              ? t("Annular", "环食")
              : phase === "penumbral"
                ? t("Penumbral", "半影食")
                : phase === "partial"
                  ? t("Partial", "偏食")
                  : t("Outside Contacts", "接触时段外")) +
          " · " +
          (s
            ? (s.altitude > 0
                ? t("Above", "地平线上")
                : t("Below", "地平线下")) +
              " " +
              s.altitude.toFixed(1) +
              "°"
            : "—");
      };
    }
    const a = close ? "Venus" : "Sun",
      b = close ? "Jupiter" : e.subtype;
    note(
      (close
        ? ""
        : "Greatest elongation is " +
          (e.east ? "east" : "west") +
          " of the Sun along the ecliptic, independent of compass direction. ") +
        "Topocentric, celestial north up, east left. Gold center to blue point. Ring shows angular scale, symbols enlarged. Never aim optics at the Sun.",
      (close
        ? ""
        : (e.east ? "东" : "西") +
          "大距指沿黄道相对太阳的方向，与地平方位不同。") +
        "站心视角，天北朝上、东在左。从金色中心至蓝点，圆环表示角距刻度，符号放大。切勿将光学设备对准太阳。",
    );
    return (at: number) => {
      const { angle, bearing } = pair(a, b, site!, at);
      const limit = close ? Math.max(1, Math.ceil((e.angle ?? 3) + 2)) : 50;
      const r = (62 * angle) / limit;
      plot.replaceChildren();
      circle(160, 80, 62, "none", blue);
      label(160, 13, t("N", "北"));
      label(84, 84, t("E", "东"));
      label(
        160,
        162,
        limit + "° · " + (close ? body(a) : t("Sun", "太阳")) + " → " + body(b),
      );
      circle(160, 80, 5, gold);
      circle(160 - r * Math.sin(bearing), 80 - r * Math.cos(bearing), 4, blue);
      const s = data.at(at);
      output.textContent =
        "≈ " +
        angle.toFixed(2) +
        "° · " +
        (s
          ? (Math.min(s.altitude, s.second?.altitude ?? 90) <= 0
              ? t("Below Horizon", "地平线下")
              : t("Above Horizon", "地平线上")) +
            " · " +
            (s.sun >= 0
              ? t("Daylight", "白昼")
              : t("Solar Altitude", "太阳高度") + " " + s.sun.toFixed(1) + "°")
          : "—");
    };
  }
  return { title, mount };
}

export function overhead(e: EventRow, box: HTMLElement, caption: HTMLElement) {
  const bodies = [
    "Earth",
    ...(e.type === "conjunction" ? ["Venus", "Jupiter"] : [e.subtype]),
  ];
  const plot = svg("svg", {
    viewBox: "0 0 320 208",
    role: "img",
    "aria-label": t("Heliocentric Positions", "日心位置"),
  });
  const legend = el("div", "", "view-legend");
  box.append(plot);
  caption.append(
    legend,
    el(
      "p",
      t(
        "Geometric positions in AU, viewed from north of the J2000 ecliptic. +X right, +Y up. Radius compressed by square root. Symbols enlarged. Projected angles differ from sky angles.",
        "几何位置以天文单位计，从 J2000 黄道北侧俯视。+X 向右，+Y 向上。半径按平方根压缩，符号放大。投影夹角与天空角距不同。",
      ),
      "event-reference",
    ),
  );
  const colors = [blue, "#c76f50", "#8b74bc"];
  const scale =
    86 /
    Math.sqrt(
      Math.max(
        1.1,
        ...bodies.map((b) => {
          const p = orbit(b, e.peak);
          return Math.hypot(p.x, p.y) * 1.05;
        }),
      ),
    );
  return (at: number) => {
    plot.replaceChildren(
      svg("path", {
        d: "M60 104H260M160 8V200",
        stroke: "currentColor",
        opacity: 0.24,
      }),
      svg("circle", { cx: 160, cy: 104, r: 6, fill: gold }),
    );
    legend.replaceChildren();
    const entry = (name: string, color: string) => {
      const text = el("span", name),
        swatch = el("i");
      swatch.style.background = color;
      text.prepend(swatch);
      legend.append(text);
    };
    entry(t("Sun", "太阳"), gold);
    bodies.forEach((b, i) => {
      const { x, y, z } = orbit(b, at),
        k = scale / Math.sqrt(Math.hypot(x, y)),
        color = colors[i]!;
      plot.append(
        svg("circle", {
          cx: 160 + x * k,
          cy: 104 - y * k,
          r: 4,
          fill: color,
          stroke: "var(--paper)",
        }),
      );
      entry(
        (i ? body(b) : t("Earth", "地球")) +
          " " +
          Math.hypot(x, y, z).toFixed(3) +
          " AU",
        color,
      );
    });
  };
}
