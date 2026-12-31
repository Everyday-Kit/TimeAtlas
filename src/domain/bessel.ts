// Eclipse Predictions by Fred Espenak, NASA's GSFC.
// Coefficients are in Earth equatorial radii and hours from t0 TT.
import catalog from "../data/bessel.json";
import type { Site } from "./types";
const rad = Math.PI / 180,
  k = 1 / (1 - 0.00669437999);
export function bessel(key: string) {
  const record = (catalog as Record<string, number[]>)[key];
  if (!record) return;
  const [
    t0,
    dt,
    f1,
    f2,
    x,
    y,
    d,
    l1,
    l2,
    mu,
    a,
    b,
    c,
    p,
    q,
    h,
    i,
    j,
    g,
    r,
    s,
    u,
    v,
  ] = record as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  function frame(t: number) {
    const dec = (d + t * (c + t * g)) * rad;
    return {
      x: x + t * (a + t * (i + t * u)),
      y: y + t * (b + t * (j + t * v)),
      sin: Math.sin(dec),
      cos: Math.cos(dec),
      hour: mu + t * h - dt / 239.345,
      outer: l1 + t * (p + t * r),
      inner: l2 + t * (q + t * s),
    };
  }
  // Intersect the shadow axis with the near side of the WGS84 ellipsoid.
  function axis(t: number) {
    const m = frame(t),
      w = k - 1;
    const A = 1 + w * m.sin * m.sin,
      B = w * m.y * m.sin * m.cos,
      C = m.x * m.x + m.y * m.y * (1 + w * m.cos * m.cos) - 1;
    const delta = B * B - A * C;
    if (delta < 0) return;
    const z = (Math.sqrt(delta) - B) / A,
      xx = z * m.cos - m.y * m.sin,
      zz = z * m.sin + m.y * m.cos;
    return {
      lat: Math.atan2(k * zz, Math.hypot(xx, m.x)) / rad,
      lon: Math.atan2(m.x, xx) / rad - m.hour,
      annular: m.inner - z * f2 > 0,
    };
  }
  function observer({ lat, lon }: Site) {
    const phi = lat * rad,
      sy = Math.sin(phi),
      cx = Math.cos(phi),
      R = 1 / Math.sqrt(1 - (1 - 1 / k) * sy * sy);
    const north = (sy * R) / k,
      east = cx * R;
    function at(t: number) {
      const m = frame(t),
        H = (m.hour + lon) * rad,
        S = Math.sin(H),
        C = Math.cos(H);
      const xi = east * S,
        eta = north * m.cos - east * C * m.sin,
        z = north * m.sin + east * C * m.cos;
      const dx = m.x - xi,
        dy = m.y - eta;
      const vx = a + t * (2 * i + 3 * u * t) - east * C * h * rad,
        vy =
          b +
          t * (2 * j + 3 * v * t) -
          xi * m.sin * h * rad +
          z * (c + 2 * t * g) * rad;
      return {
        step: (dx * vx + dy * vy) / (vx * vx + vy * vy),
        dist: Math.sqrt(dx * dx + dy * dy),
        alt: sy * m.sin + cx * C * m.cos,
        inner: m.inner - z * f2,
        outer: m.outer - z * f1,
      };
    }
    let t = 0;
    for (let n = 0; n < 7; n++) {
      const step = at(t).step;
      t = Math.max(-3.5, Math.min(3.5, t - step));
      if (Math.abs(step) < 0.00001) break;
    }
    const best = at(t);
    // If even the unconstrained closest approach misses by over 0.02
    // Earth radii, neither horizon can restore contact.
    if (best.alt >= 0 || best.dist > best.outer + 0.02) return best;
    // A below-horizon maximum can leave a visible segment at sunrise/set.
    // Compare both ends in polar regions where the Sun dips briefly.
    let result: ReturnType<typeof at> | undefined;
    const noon =
      (Math.round((mu + lon) / 360) * 360 - mu - lon + dt / 239.345) / h;
    for (const side of Math.abs(noon) < 3.5 ? [noon, -3.5, 3.5] : [-3.5, 3.5]) {
      let lo = t,
        hi = side;
      if (at(hi).alt < 0) continue;
      for (let n = 0; n < 17; n++) {
        const mid = (lo + hi) / 2;
        if (at(mid).alt < 0) lo = mid;
        else hi = mid;
      }
      const hit = at(hi);
      if (!result || hit.dist - hit.outer < result.dist - result.outer)
        result = hit;
    }
    return result;
  }
  return { axis, observer, t0, dt };
}
