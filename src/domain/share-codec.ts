import { type Share } from "./types";
import { validateShare } from "./meeting";
import { shareCode, clockId } from "../data/share-codes";

const MIN = 60000;
import { parseShareEnvelope, SHARE_PREFIX, SHARE_FIELD_SEPARATOR, SHARE_CLOCK_SEPARATOR, MAX_SHARE_LENGTH } from "./share-envelope";
// v1: 1.CITY-CITY[:tminute36][:dduration36][:fflags][:zzone][:ntitle][:cdescription]
// A dot belongs to the city code. A colon cannot occur in Base64URL or Base36.
// Each optional field is tagged; omit empty fields, and reject duplicates or unknown tags.
// Flags: bit 0 = 12-hour clock; bit 1 = DST disabled. Text fields use UTF-8 Base64URL.
function number36(value: string, signed = false): number {
  if (!(signed ? /^-?(?:0|[1-9a-z][0-9a-z]*)$/ : /^(?:0|[1-9a-z][0-9a-z]*)$/).test(value)) throw Error("Invalid share number");
  const n = parseInt(value, 36);
  if (!Number.isSafeInteger(n) || n.toString(36) !== value) throw Error("Invalid share number");
  return n;
}
function encodeText(value: string | undefined): string {
  if (!value) return "";
  return btoa(Array.from(new TextEncoder().encode(value), b => String.fromCharCode(b)).join(""))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decodeText(value: string): string {
  if (!value) return "";
  if (!/^[A-Za-z0-9_-]+$/.test(value) || value.length % 4 === 1) throw Error("Invalid share text");
  const bytes = Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  if (encodeText(text) !== value) throw Error("Noncanonical share text");
  return text;
}
export function encodeShare(value: Share): string {
  const flags = (value.format === 12 ? 1 : 0) | (value.dst ? 0 : 2);
  const fields = [
    SHARE_PREFIX+[value.home, ...value.others].map(shareCode).join(SHARE_CLOCK_SEPARATOR),
    value.instant === undefined ? "" : "t" + Math.floor(value.instant / MIN).toString(36),
    value.duration === undefined ? "" : "d" + value.duration.toString(36),
    flags ? "f" + flags.toString(36) : "",
    value.localZone ? "z" + encodeText(value.localZone) : "",
    value.title ? "n" + encodeText(value.title) : "",
    value.description ? "c" + encodeText(value.description) : "",
  ];
  const result = fields.filter(Boolean).join(SHARE_FIELD_SEPARATOR);
  if (result.length > MAX_SHARE_LENGTH) throw Error("Share too large");
  return result;
}
export function decodeShare(value: string, hasCity: (id: string) => boolean) {
  if (value.length > MAX_SHARE_LENGTH) throw Error("Share too large");
  const envelope = parseShareEnvelope(value);
  if (!envelope) throw Error("Invalid share version or structure");
  const { codes, fields } = envelope;
  const tagged = new Map<string, string>();
  for (const field of fields) {
    const tag = field.charAt(0), data = field.slice(1);
    if (!data || !["t", "d", "f", "z", "n", "c"].includes(tag) || tagged.has(tag))
      throw Error("Invalid share field");
    tagged.set(tag, data);
  }
  const minute = tagged.get("t"), duration = tagged.get("d"), flags = tagged.get("f"),
    zone = tagged.get("z"), title = tagged.get("n"), description = tagged.get("c");
  const [home, ...others] = codes.map(clockId);
  const f = flags ? number36(flags) : 0;
  if (f > 3) throw Error("Unknown share flags");
  if (zone && ![home, ...others].includes("browser-local")) throw Error("Unexpected local zone");
  return validateShare({
    home, others, format: f & 1 ? 12 : 24, dst: !(f & 2),
    ...(minute ? { instant: number36(minute, true) * MIN } : {}),
    ...(duration ? { duration: number36(duration) } : {}),
    ...(zone ? { localZone: decodeText(zone) } : {}),
    ...(title ? { title: decodeText(title) } : {}),
    ...(description ? { description: decodeText(description) } : {}),
  }, hasCity);
}
