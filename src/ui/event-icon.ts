import { svg } from "./dom";
import { supermoon, type EventRow } from "../domain/events";

export function iconFrame() {
  const icon = svg("svg", {
    viewBox: "0 0 24 24", width: 17, height: 17, fill: "none",
    stroke: "currentColor", "stroke-width": 1.8,
    "stroke-linecap": "round", "stroke-linejoin": "round",
    "aria-hidden": true, focusable: false,
  });
  icon.classList.add("event-icon");
  return icon;
}
export function eyeIcon() {
  const icon = iconFrame();
  icon.append(svg("path", { d: "M2 12Q12-4 22 12Q12 28 2 12Z" }), svg("circle", {cx:12,cy:12,r:3}));
  return icon;
}
export function eventIcon(e: EventRow) {
  const icon = iconFrame();
  const path = (d: string, fill = "none") => icon.append(svg("path", { d, fill }));
  const circle = (cx: number, cy: number, r: number, fill = "none") =>
    icon.append(svg("circle", { cx, cy, r, fill }));
  switch (e.type) {
    case "phase":
      circle(12, 12, supermoon(e) ? 7 : 9);
      if (supermoon(e)) circle(12, 12, 10);
      else if (e.subtype === "newMoon") circle(12, 12, 6.5, "currentColor");
      else if (e.subtype === "firstQuarter") path("M12 3 A9 9 0 0 0 12 21 Z", "currentColor");
      else if (e.subtype === "lastQuarter") path("M12 3 A9 9 0 0 1 12 21 Z", "currentColor");
      break;
    case "solar":
      circle(12, 12, 5.5, "currentColor");
      circle(12, 12, 8);
      path("M12 1.5v1 M12 21.5v1 M1.5 12h1 M21.5 12h1 M4.5 4.5l1 1 M18.5 18.5l1 1 M4.5 19.5l1-1 M18.5 5.5l1-1");
      break;
    case "lunar":
      circle(12, 12, 9);
      path("M12 3 A9 9 0 0 0 12 21 Q20 12 12 3 Z", "currentColor");
      break;
    case "meteor":
      path("M4 20 16 8 M9 21 21 9 M3 13 13 3");
      circle(4, 20, 1.5, "currentColor");
      break;
    case "conjunction":
      circle(8, 13, 4);
      circle(17, 9, 3, "currentColor");
      break;
    case "elongation":
    case "opposition":
      circle(12, 12, 5);
      icon.append(svg("ellipse", { cx: 12, cy: 12, rx: 11, ry: 4, transform: "rotate(-35 12 12)" }));
      break;
    case "season":
      circle(12, 12, 5);
      path("M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2");
      break;
    default:
      path("M12 3 14 10 21 12 14 14 12 21 10 14 3 12 10 10 Z");
  }
  return icon;
}
