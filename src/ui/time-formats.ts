import type { Ports } from "./ports";
import * as E from "../domain/engine";
import type { Wall } from "../domain/types";
import { zh } from "./dom";
import * as P from "../domain/preferences";
type ClockTime = Pick<Wall, "hour" | "minute">;
export function createTimeFormats(state: Ports["state"]) {
  const locale = () => (zh() ? "zh-CN" : "en-US");
  const pad = P.padClock;
  const clockText = (p: ClockTime) => P.clockDigits(p, state.format);
  const meridiem = (p: ClockTime) => P.clockPeriod(p.hour, zh());
  function clockLabel(p: ClockTime) {
    return P.clockLabel(
      clockText(p),
      state.format === 12 ? meridiem(p) : "",
      zh(),
    );
  }
  function dateText(p: Wall, short = false) {
    return P.dateText(p, zh(), short);
  }
  function dayDelta(p: Wall, base: Wall) {
    return Math.round(
      (E.utc({ year: p.year, month: p.month, day: p.day }) -
        E.utc({ year: base.year, month: base.month, day: base.day })) /
        E.DAY,
    );
  }
  return { locale, pad, clockText, meridiem, clockLabel, dateText, dayDelta };
}
