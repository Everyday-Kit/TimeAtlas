import { svg, t } from "./dom";
import type { EventRow } from "../domain/events-model";

export function eventDiagram(e: EventRow) {
  const root = svg("svg", { viewBox: "0 0 300 150", role: "img",
    "aria-label": t("Schematic illustration, not to scale", "原理示意图，非实际比例") });
  const add = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, unknown>) => {
    const node = svg(tag, attrs); root.append(node); return node;
  };
  const circle = (x: number, y: number, r: number, fill: string, stroke = "currentColor") =>
    add("circle", { cx: x, cy: y, r, fill, stroke, "stroke-width": 1 });
  const line = (x1: number, y1: number, x2: number, y2: number, dashed = false) =>
    add("line", { x1, y1, x2, y2, stroke: "currentColor", "stroke-width": 1.3, "stroke-dasharray": dashed ? "4 3" : "none", opacity: .65 });
  const label = (x: number, y: number, text: string) => {
    add("text", { x, y, "text-anchor": "middle", "font-size": 11, fill: "currentColor" }).textContent = text;
  };
  const sun = "#e7a544", earth = "#5086ae", moon = "#d6dce5", shadow = "#26354a";
  const Sun = t("Sun", "太阳"), Earth = t("Earth", "地球"), Moon = t("Moon", "月球");
  switch (e.type) {
    case "phase": {
      circle(150, 65, 37, shadow);
      if (e.subtype === "fullMoon") circle(150, 65, 37, moon);
      else if (e.subtype === "firstQuarter" || e.subtype === "lastQuarter")
        add("path", { d: "M150 28 A37 37 0 0 " + (e.subtype === "firstQuarter" ? "1" : "0") + " 150 102 Z", fill: moon });
      if (e.subtype === "fullMoon" && (e.distance ?? Infinity) <= 360000) {
        add("circle", { cx: 150, cy: 65, r: 31, fill: "none", stroke: "#65748b", "stroke-dasharray": "4 3" });
        label(150, 124, t("Illustrative size comparison", "视大小对比示意"));
      } else label(150, 124, t("Appearance from Earth", "地球上看到的月面"));
      break;
    }
    case "solar": {
      const disk = (x: number, kind: string) => {
        if (kind === "total") circle(x, 61, 38, "none", sun);
        circle(x, 61, 34, sun);
        circle(x + (kind === "partial" ? 23 : 0), 61, kind === "annular" ? 26 : 34, shadow);
        label(x, 116, kind === "total" ? t("Total", "全食") : kind === "annular" ? t("Annular", "环食") : t("Partial", "偏食"));
      };
      if (e.subtype === "hybrid") { disk(90, "total"); disk(210, "annular"); }
      else disk(150, e.subtype);
      break;
    }
    case "lunar": {
      circle(150, 65, 58, "#8190a44d");
      circle(150, 65, 34, "#64748b88");
      const x = e.subtype === "total" ? 150 : e.subtype === "partial" ? 182 : 198;
      circle(x, 65, 13, e.subtype === "total" ? "#a9624d" : moon);
      if (e.subtype !== "total") {
        const clip = add("clipPath", { id: "education-moon-disk" });
        clip.append(svg("circle", { cx: x, cy: 65, r: 13 }));
        add("circle", { cx: 150, cy: 65, r: 58, fill: "#64748b", opacity: .22, "clip-path": "url(#education-moon-disk)" });
        add("circle", { cx: 150, cy: 65, r: 34, fill: shadow, opacity: .8, "clip-path": "url(#education-moon-disk)" });
      }
      label(150, 137, t("Earth's shadow", "地球阴影"));
      label(x, 44, Moon);
      break;
    }
    case "elongation": {
      // Tangent from Earth to a circular inner orbit; orientation is schematic.
      const x = e.east ? 179 : 121, y = 67;
      add("circle", { cx: 150, cy: 43, r: 38, fill: "none", stroke: "currentColor", "stroke-dasharray": "4 3", opacity: .5 });
      line(150, 112, 150, 43, true); line(150, 112, x, y, true);
      circle(150, 43, 11, sun); circle(150, 112, 10, earth); circle(x, y, 6, moon);
      label(150, 22, Sun); label(150, 137, Earth);
      label(e.east ? 222 : 78, y, t("Planet", "行星"));
      break;
    }
    case "opposition":
      line(40, 65, 260, 65, true);
      circle(45, 65, 22, sun); circle(150, 65, 12, earth); circle(255, 65, 15, moon);
      label(45, 104, Sun); label(150, 104, Earth); label(255, 104, t("Planet", "行星"));
      break;
    case "conjunction":
      line(150, 117, 143, 29, true); line(150, 117, 158, 66, true);
      circle(150, 117, 10, earth); circle(143, 29, 11, moon); circle(158, 66, 6, sun);
      label(150, 143, Earth); label(103, 25, t("Farther Planet", "较远行星")); label(209, 66, t("Nearer Planet", "较近行星"));
      break;
    case "meteor":
      add("path", { d: "M5 135 Q150 30 295 135", fill: "none", stroke: earth, "stroke-width": 5 });
      for (const [x, y] of [[68, 25], [145, 12], [215, 28]] as const) {
        add("path", { d: "M"+x+" "+y+" l-25 40", stroke: sun, "stroke-width": 2, "stroke-linecap": "round" });
        circle(x-25, y+40, 2.5, sun);
      }
      label(150, 136, t("Earth's atmosphere", "地球大气层"));
      break;
    case "season": {
      circle(155, 70, 42, earth);
      line(113, 70, 197, 70, true);
      const y = e.subtype === "jun_solstice" ? 52 : e.subtype === "dec_solstice" ? 88 : 70;
      for (const dy of [-9, 0, 9]) {
        add("path", { d: "M28 "+(y+dy)+" H111 l-6 -3 m6 3 -6 3", fill: "none", stroke: sun, "stroke-width": 1.7 });
      }
      circle(115, y, 3, sun);
      label(155, 20, Earth); label(245, 74, t("Equator", "赤道")); label(66, 119, t("Sunlight", "阳光"));
      break;
    }
  }
  return root;
}
