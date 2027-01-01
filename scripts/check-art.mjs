import assert from "node:assert/strict";
import { aliases, reuse } from "./city-art.mjs";

// Authoring subset only. Reject unsupported syntax instead of accepting
// browser error recovery (a malformed tail silently drops part of a mask).
const token = /[MLHVQAZ]|-?(?:\d+\.?\d*|\.\d+)/iy;
const letter = /^[a-z]$/i;
export function checkPath(d, filled = false) {
  assert(
    typeof d === "string" && /^M/i.test(d),
    "Missing SVG path or initial move",
  );
  const tokens = [];
  for (let i = 0; i < d.length; ) {
    if (d[i] === " ") {
      i++;
      continue;
    }
    token.lastIndex = i;
    const part = token.exec(d)?.[0];
    assert(
      part && !(i && /[.\d]/.test(d[i - 1]) && /^[.\d]/.test(part)),
      "Invalid SVG token",
    );
    tokens.push(part);
    i = token.lastIndex;
  }
  let i = 0,
    x = 0,
    y = 0,
    sx = 0,
    sy = 0,
    command,
    open = false,
    area = 0;
  function number() {
    const value = Number(tokens[i++]);
    assert(Number.isFinite(value), "Missing or nonfinite SVG coordinate");
    return value;
  }
  function bounds(a, b) {
    const eps = 1e-8;
    assert(
      a >= -eps && a <= 360 + eps && b >= -eps && b <= 105 + eps,
      "Outside skyline: " + [a, b],
    );
  }
  while (i < tokens.length) {
    if (letter.test(tokens[i])) command = tokens[i++];
    assert(command, "Expected SVG command");
    const op = command.toUpperCase();
    const rel = op !== command;
    const X = () => number() + (rel ? x : 0);
    const Y = () => number() + (rel ? y : 0);
    if (op === "M") {
      assert(!filled || !open, "Unclosed mask");
      sx = x = X();
      sy = y = Y();
      bounds(x, y);
      open = true;
      area = 0;
      command = rel ? "l" : "L";
      continue;
    }
    assert(open, "Expected a new subpath");
    let a = x,
      b = y;
    if (op === "Z") {
      a = sx;
      b = sy;
      command = null;
      open = false;
    } else if (op === "Q") {
      const u = X(),
        v = Y();
      a = X();
      b = Y();
      // Test the derivative roots on the segment. Karst control points
      // intentionally lie above the viewport while the curve stays inside.
      const at = (p, q, r, t) =>
        p * (1 - t) ** 2 + 2 * q * t * (1 - t) + r * t * t;
      for (const t of [(x - u) / (x - 2 * u + a), (y - v) / (y - 2 * v + b)]) {
        if (t > 0 && t < 1) bounds(at(x, u, a, t), at(y, v, b, t));
      }
      area += (2 / 3) * ((u - x) * (b - y) - (v - y) * (a - x));
    } else if (op === "A") {
      // SVG 2 endpoint-to-center conversion specialized to unrotated
      // horizontal chords. Arc flags choose center and signed sweep.
      const rx = number(),
        ry = number(),
        rotation = number();
      assert(
        /^[01]$/.test(tokens[i]) && /^[01]$/.test(tokens[i + 1]),
        "Arc flags",
      );
      const large = number(),
        sweep = number();
      a = X();
      b = Y();
      const dx = (a - x) / 2;
      assert(
        rotation === 0 &&
          b === y &&
          rx > 0 &&
          ry > 0 &&
          dx !== 0 &&
          Math.abs(dx) <= rx,
        "Unsupported arc",
      );
      const side = (sweep ? -1 : 1) * Math.sign(dx);
      const h = ry * Math.sqrt(1 - (dx / rx) ** 2);
      const cx = x + dx,
        cy = y + (large ? side : -side) * h;
      bounds(cx, cy + side * ry);
      if (large) {
        bounds(cx - rx, cy);
        bounds(cx + rx, cy);
      }
      const angle = 2 * Math.asin(Math.abs(dx) / rx);
      const delta = (sweep ? 1 : -1) * (large ? 2 * Math.PI - angle : angle);
      area += rx * ry * (delta - Math.sin(delta));
    } else {
      if (op !== "V") a = X();
      if (op !== "H") b = Y();
    }
    bounds(a, b);
    // Twice signed area via Green's theorem (chord plus curved segment).
    // Positive winding in SVG coordinates prevents cancellation in unions.
    area += x * b - y * a;
    if (filled && !open)
      assert(Number.isFinite(area) && area > 1e-6, "Empty or reversed mask");
    x = a;
    y = b;
  }
  assert(!filled || !open, "Unclosed mask");
}

export function checkArtwork(art, packs, coreCodes) {
  const used = new Set();
  for (const { areas, rows, art: refs } of packs) {
    for (const [iso] of areas) assert(Object.hasOwn(refs, iso), iso);
    for (const [code, area] of rows) {
      const iso = areas[area][0];
      const [id] = refs[code] ?? refs[iso];
      if (Object.hasOwn(art, id)) used.add(id);
      else
        assert(reuse[iso] === id && coreCodes.has(id), "Unknown artwork " + id);
    }
  }
  assert.deepEqual(used, new Set(Object.keys(art)));
  for (const [id, drawing] of Object.entries(art)) {
    try {
      checkPath(drawing.path);
      if (drawing.detailPath !== undefined) checkPath(drawing.detailPath);
      checkPath(drawing.maskPath, true);
    } catch (error) {
      throw Error(id + ": " + error.message, { cause: error });
    }
  }
  for (const [region, name] of Object.entries(aliases)) {
    assert(art[region], region);
    assert.deepEqual(art[region], art["town-" + name], region);
  }
}
