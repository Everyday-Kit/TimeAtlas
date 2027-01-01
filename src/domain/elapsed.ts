import { MIN } from "./engine";

export function stepInstant(ms: number, minutes: number) {
  return ms + minutes * MIN;
}

// Relative labels keep the historical 365-day decomposition. Itineraries use 24h days.
export function elapsedText(minutes: number, cn: boolean, compact = false) {
  return formatElapsed(minutes, cn, compact, false);
}

/** The v1 grammar is case-sensitive. Keep protocol values out of UI copy. */
export function itineraryDuration(minutes: number, cn: boolean) {
  return formatElapsed(minutes, cn, true, true);
}

/** Unsigned magnitude in whole minutes. The caller owns signs and rounding. */
export function compactDuration(minutes: number, cn: boolean) {
  const h = Math.floor(minutes / 60),
    m = minutes % 60;
  return (
    (h ? h + (cn ? "时" : "H") : "") + (m || !h ? m + (cn ? "分" : "M") : "")
  );
}

function formatElapsed(
  minutes: number,
  cn: boolean,
  itinerary: boolean,
  v1: boolean,
) {
  const value = Math.abs(minutes),
    totalDays = Math.floor(value / 1440),
    years = itinerary ? 0 : Math.floor(totalDays / 365),
    days = totalDays - years * 365,
    hours = Math.floor(value / 60) % 24,
    mins = value % 60;
  const parts: string[] = [];
  if (years) parts.push(years + (cn ? "年" : "Y"));
  if (days)
    parts.push(
      String(days).padStart(years ? 3 : 1) + (cn ? "天" : v1 ? "d" : "D"),
    );
  if (hours)
    parts.push(
      String(hours).padStart(totalDays ? 2 : 1) + (cn ? "时" : v1 ? "h" : "H"),
    );
  if (mins || !parts.length || itinerary)
    parts.push(String(mins).padStart(2, "0") + (cn ? "分" : v1 ? "m" : "M"));
  return (
    (itinerary || minutes === 0 ? "" : minutes < 0 ? "−" : "+") +
    parts.join(cn || itinerary ? "" : " ")
  );
}
