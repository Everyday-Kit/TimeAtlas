import * as C from "../domain/civil";
import { MIN, offsetLabel } from "../domain/engine";
import type { Zone } from "../domain/types";
import { el, button } from "./elements";
import { t } from "./dom";
export const stamp = (at: number) =>
  new Date(at).toISOString().slice(0, 16).replace("T", " ");
export const note = () =>
  "IANA " +
  C.version +
  " · " +
  C.first +
  "–" +
  C.last +
  t(
    " · Actual rules. Future dates may change.",
    " · 实际规则，未来日期可能调整。",
  );
export function status(z: Zone, ms: number) {
  const r = C.rule(z, ms),
    s = C.stateAt(z, ms);
  return s === "unknown" || !r
    ? t("Unknown · outside coverage", "未知 · 超出覆盖范围")
    : stamp(ms + r.offset * MIN) +
        " · UTC" +
        offsetLabel(r.offset) +
        " · " +
        stateLabel(s);
}
export const palette = {
  dst: "#e4a445",
  standard: "#38688f",
  constant: "#a8b1ba",
  unknown: "#80638b",
};
export function stateLabel(s: keyof typeof palette) {
  return {
    dst: t("DST", "夏令时"),
    standard: t("Standard", "标准时"),
    constant: t("No seasonal switch", "无季节切换"),
    unknown: t("Unknown", "未知"),
  }[s];
}
export function eventText(e: C.Change) {
  const { at, before, after, delta } = e;
  return (
    stamp(at) +
    " UTC · " +
    stamp(at + before.offset * MIN) +
    " (UTC" +
    offsetLabel(before.offset) +
    ") → " +
    stamp(at + after.offset * MIN) +
    " (UTC" +
    offsetLabel(after.offset) +
    ") · " +
    offsetLabel(delta)
  );
}
export function upcoming(z: Zone, at: number) {
  const change = C.next(z, at);
  return change
    ? t("Next · ", "下次 · ") + eventText(change)
    : t("No later change in coverage", "覆盖期内无后续调整");
}
export function yearNav(year: number, set: (y: number) => void) {
  const nav = el("div", "", "duration-actions");
  nav.append(
    button(
      "‹",
      () => set(year - 1),
      t("Previous year", "上一年"),
      year <= C.first,
    ),
    el("strong", String(year)),
    button("›", () => set(year + 1), t("Next year", "下一年"), year >= C.last),
  );
  return nav;
}
