import { entries, fixedMinutes } from "./share-codes";

// QR encoding/decoding is infrequent; reuse the small immutable table instead of
// constructing two more startup maps. byId already checks ID uniqueness.
if (new Set(entries.map(e => e[2])).size !== entries.length ||
    entries.some(([, , n]) => !Number.isSafeInteger(n) || n < 0 || (n >= 160 && n <= 264)))
  throw Error("Invalid numeric share mapping");
export function numericClockId(id: string): number {
  const n = entries.find(e => e[0] === id)?.[2];
  if (n !== undefined) return n;
  const minutes = fixedMinutes(id);
  if (minutes === null) throw Error("Unknown share clock");
  return 160 + (minutes + 720) / 15;
}
export function clockFromNumeric(n: number): string {
  const id = entries.find(e => e[2] === n)?.[0];
  if (id !== undefined) return id;
  if (!Number.isInteger(n) || n < 160 || n > 264) throw Error("Unknown numeric clock");
  const minutes = (n - 160) * 15 - 720;
  return "fixed-utc-" + (minutes < 0 ? "m" : "p") + Math.abs(minutes);
}
