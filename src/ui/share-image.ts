import * as E from "../domain/engine";
import * as P from "../domain/preferences";
import * as A from "../domain/astronomy";
import * as S from "../domain/sky";
import * as Z from "../data/zones";
import type { Clock, Metadata, Wall } from "../domain/types";
import { qrcodegen } from "../vendor/qrcodegen";

export interface ShareImage {
  instant: number;
  clocks: readonly Clock[];
  home: string;
  duration: number | null;
  metadata: Metadata;
  dst: boolean;
  format: 12 | 24;
  chinese: boolean;
  url: string;
  artwork: (clock: Clock) => Promise<SVGSVGElement>;
}
const pad = (n: number) => String(n).padStart(2, "0");
const rgb = (v: number[]) => "rgb(" + v.join(",") + ")";
const family = 'system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
const pal = {
  night: ["#163c60", "#f1f7ff", "#b1d3ee"],
  dawn: ["#f7e9c9", "#624b2d", "#947244"],
  day: ["#e4f0ff", "#16395c", "#1c537a"],
  dusk: ["#f3e4d8", "#623e31", "#a26345"],
};
function period(p: Wall) {
  return p.hour < 6 || p.hour >= 19 ? "night" : p.hour < 8 ? "dawn" : p.hour >= 17 ? "dusk" : "day";
}
function font(ctx: CanvasRenderingContext2D, size: number, weight = 500) {
  ctx.font = weight + " " + size + "px " + family;
}
function wrap(ctx: CanvasRenderingContext2D, value: string, width: number) {
  const lines: string[] = [];
  for (const paragraph of value.split("\n")) {
    let line = "";
    for (const character of paragraph) {
      if (line && ctx.measureText(line + character).width > width) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
    lines.push(line);
  }
  return lines;
}
function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
async function skyline(svg: SVGSVGElement, color: string, tone: string) {
  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  svg.setAttribute("width", "720");
  svg.setAttribute("height", "210");
  svg.setAttribute("color", color);
  const css = document.createElementNS("http://www.w3.org/2000/svg", "style");
  css.textContent = ".atlas-night-art,.atlas-dawn-art,.atlas-dusk-art,.atlas-day-art{display:none}.atlas-clouds{opacity:.45}.atlas-" + tone + "-art{display:inline}.atlas-outline-buildings{opacity:1}";
  svg.prepend(css);
  const image = new Image();
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await image.decode();
  return image;
}
export function shareQr(url: string) {
  try {
    return qrcodegen.QrCode.encodeText(url, qrcodegen.QrCode.Ecc.LOW);
  } catch {
    throw new RangeError("QR code capacity exceeded");
  }
}
export async function exportSharePng(data: ShareImage) {
  const { clocks, instant, duration, dst, chinese } = data;
  const t = (en: string, zh: string) => chinese ? zh : en;
  if (!clocks.length) throw Error("No clocks");
  const qr = shareQr(data.url);
  const label = (p: Wall) => P.clockLabel(pad(data.format === 12 ? p.hour % 12 || 12 : p.hour) + ":" + pad(p.minute), data.format === 12 ? (p.hour < 12 ? t("AM", "上午") : t("PM", "下午")) : "", chinese);
  const date = (p: Wall) => P.dateText(p, chinese, false);
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable");
  const columns = clocks.length <= 6 ? 1 : clocks.length <= 30 ? 2 : clocks.length <= 100 ? 3 : 4;
  const margin = 24, gap = 14, cardW = 520, cardH = 280;
  const width = margin * 2 + cardW * columns + gap * (columns - 1);
  font(ctx, 28, 700);
  const title = wrap(ctx, data.metadata.title || (duration ? t("Meeting", "会议") : t("Shared time", "分享时间")), width - margin * 2);
  font(ctx, 17);
  const description = data.metadata.description ? wrap(ctx, data.metadata.description, width - margin * 2) : [];
  const header = 104 + title.length * 36 + description.length * 23;
  // Four-module quiet zone and integer module size avoid resampling.
  const module = Math.max(3, Math.floor(352 / (qr.size + 8)));
  const qrSize = (qr.size + 8) * module;
  const rows = Math.ceil(clocks.length / columns);
  const footer = Math.max(390, qrSize + 100);
  const height = header + rows * cardH + Math.max(0, rows - 1) * gap + footer;
  const scale = Math.min(2, Math.floor(8192 / Math.max(width, height)), Math.floor(Math.sqrt(16000000 / (width * height))));
  if (scale < 1) throw new RangeError("Image too large");
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.scale(scale, scale);
  ctx.fillStyle = "#f3f6fa";
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = "top";
  ctx.fillStyle = "#315a7c";
  font(ctx, 24, 750);
  ctx.fillText("TimeAtlas", margin, 22);
  ctx.fillStyle = "#172f45";
  font(ctx, 28, 700);
  let lineY = 62;
  for (const line of title) { ctx.fillText(line, margin, lineY); lineY += 36; }
  font(ctx, 17);
  for (const line of description) { ctx.fillText(line, margin, lineY); lineY += 23; }
  ctx.fillStyle = "#48647b";
  const utc = new Date(instant).toISOString().slice(0,16).replace("T"," ") + " UTC";
  ctx.fillText(utc + (duration ? " · " + duration + t(" min", " 分钟") : ""), margin, lineY + 5);
  for (let i = 0; i < clocks.length; i++) {
    const c = clocks[i]!, p = E.local(instant, c, dst), tone = period(p);
    const colors = pal[tone];
    let bg = colors[0]!, ink = colors[1]!, art = colors[2]!;
    let solar = "";
    // Reference city coordinates only, never the device's precise location.
    if (globalThis.Astronomy && A.hasPoint(c) && A.valid(instant)) {
      try {
        const pos = A.position(instant, c), palette = S.palette(pos.sun.alt, pos.motion, false);
        bg = rgb(palette.bg); ink = rgb(palette.ink); art = rgb(palette.line);
        const events = A.solar(A.dateKey(instant, c.zone), c);
        const time = (ms: number | null) => ms === null ? "—" : label(E.local(Math.round(ms / E.MIN) * E.MIN, c, true));
        solar = t("Sunrise ", "日出 ") + time(events.rise) + "  ·  " + t("Sunset ", "日落 ") + time(events.set);
      } catch { /* Historic or unavailable ephemeris: keep clock and artwork. */ }
    }
    const x = margin + (i % columns) * (cardW + gap), y = header + Math.floor(i / columns) * (cardH + gap);
    ctx.save();
    rounded(ctx, x, y, cardW, cardH, 18);
    ctx.fillStyle = bg; ctx.fill(); ctx.clip();
    try {
      const picture = await skyline(await data.artwork(c), art, tone);
      ctx.globalAlpha = .76;
      ctx.drawImage(picture, x + 80, y + cardH - 126, 360, 105);
      ctx.globalAlpha = 1;
    } catch { ctx.globalAlpha = 1; }
    ctx.fillStyle = ink;
    font(ctx, 24, 650);
    const cityName = chinese ? c.zh : c.en;
    ctx.fillText(cityName, x + 20, y + 17, cardW - (c.id === data.home ? 130 : 40));
    font(ctx, 15, 550);
    const offset = E.effective(instant, c, dst), abbr = Z.abbreviation(c, instant, dst);
    ctx.fillText(date(p) + "  ·  " + (abbr ? abbr + "  ·  " : "") + "UTC" + E.offsetLabel(offset), x + 20, y + 49, cardW - 40);
    font(ctx, 47, 650);
    ctx.fillText(label(p), x + 20, y + 71, cardW - 40);
    if (c.id === data.home) {
      font(ctx, 13, 600);
      ctx.textAlign = "right";
      ctx.fillText(t("HOME", "当前城市"), x + cardW - 20, y + 27);
      ctx.textAlign = "left";
    }
    if (duration !== null) {
      const endMs = instant + duration * E.MIN, end = E.local(endMs, c, dst);
      const dayChanged = end.year !== p.year || end.month !== p.month || end.day !== p.day;
      const endOffset = E.effective(endMs, c, dst);
      font(ctx, 18, 600);
      ctx.fillText(t("Ends ", "结束 ") + label(end) + (dayChanged ? " · " + date(end) : "") + (endOffset !== offset ? " · UTC" + E.offsetLabel(endOffset) : ""), x + 20, y + 122, cardW - 40);
    }
    font(ctx, 13, 550);
    if (solar) {
      ctx.fillStyle = bg; ctx.fillRect(x + 12, y + 145, cardW - 24, 22);
      ctx.fillStyle = ink; ctx.fillText(solar, x + 20, y + 148, cardW - 40);
    }
    const landmark = chinese ? c.landmarkZh || "" : c.landmark;
    if (landmark) {
      ctx.fillStyle = bg;
      ctx.fillRect(x + 12, y + cardH - 28, cardW - 24, 24);
      ctx.fillStyle = ink;
      ctx.fillText(landmark, x + 20, y + cardH - 24, cardW - 40);
    }
    ctx.restore();
  }
  const qrX = Math.floor((width - qrSize) / 2), qrY = height - footer + 25;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(qrX, qrY, qrSize, qrSize);
  ctx.fillStyle = "#000000";
  for (let y = 0; y < qr.size; y++) for (let x = 0; x < qr.size; x++) {
    if (qr.getModule(x,y)) ctx.fillRect(qrX + (x+4)*module, qrY + (y+4)*module, module, module);
  }
  ctx.fillStyle = "#315a7c";
  font(ctx, 17, 650);
  ctx.textAlign = "center";
  ctx.fillText(t("Scan to open this shared view", "扫描二维码打开此分享视图"), width / 2, qrY + qrSize + 16);
  font(ctx, 12);
  ctx.fillText("TimeAtlas · Everyday Kit", width / 2, qrY + qrSize + 42);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(Error("PNG encoding failed")), "image/png"));
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = duration ? "TimeAtlas-meeting.png" : "TimeAtlas-share.png";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
