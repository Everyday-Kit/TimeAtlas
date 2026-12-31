"""Standalone validation only. pyswisseph 2.10.3.2, scipy 1.17.0, no ephemeris files."""

import swisseph as s
import json
from scipy.optimize import brentq
from pathlib import Path

flags = s.FLG_MOSEPH


def ms(t):
    return round((t - 2440587.5) * 86400000)


def horizontal(t, lon, lat, body=s.MOON):
    s.set_topo(lon, lat, 0)
    v = s.calc_ut(t, body, flags | s.FLG_TOPOCTR | s.FLG_EQUATORIAL)[0]
    return s.azalt(t, s.EQU2HOR, (lon, lat, 0), 0, 10, v)[1]


def lunar(t):
    out = []
    for lon, lat in [
        (0, 0),
        (113, 23),
        (-74, 41),
        (151, -34),
        (179.99, -60),
        (-179.99, 65),
        (0, 90),
        (0, -90),
    ]:

        def alt(jd):
            return horizontal(jd, lon, lat)

        a = t[6]
        hits = []
        while a < t[7]:
            b = min(a + 1 / 288, t[7])
            if alt(a) * alt(b) < 0:
                hits.append(ms(brentq(alt, a, b)))
            a = b
        out.append([lon, lat, round(alt(t[0]), 5), hits])
    edges = []
    for lat in (-65, -35, 0, 25, 67):

        def edge(lon):
            return horizontal(t[0], lon, lat)

        for l in range(-180, 180, 15):
            if edge(l) * edge(l + 15) < 0:
                edges.append([lat, round(brentq(edge, l, l + 15), 6)])
    return [out, edges]


def catalog(solar=False):
    d = s.julday(1899, 12, 30)
    rows = []
    while True:
        r, t = (s.sol_eclipse_when_glob if solar else s.lun_eclipse_when)(d, flags)
        if t[0] >= s.julday(2101, 1, 2, 0):
            break
        kind = next(
            k
            for k, v in dict(
                hybrid=s.ECL_HYBRID,
                partial=s.ECL_PARTIAL,
                penumbral=s.ECL_PENUMBRAL,
                total=s.ECL_TOTAL,
                annular=s.ECL_ANNULAR,
            ).items()
            if r & v
        )
        row = [kind, ms(t[0])]
        if not solar:
            row.append([ms(t[i]) for i in [6, 2, 4, 5, 3, 7] if t[i]])
            # Evaluate the global magnitude from a point with the Moon overhead.
            ra, dec, *_ = s.calc_ut(t[0], s.MOON, flags | s.FLG_EQUATORIAL)[0]
            lon = (ra - 15 * s.sidtime(t[0]) + 180) % 360 - 180
            attrs = s.lun_eclipse_how(t[0], (lon, dec, 0), flags)[1]
            row.append(round(attrs[1 if kind == "penumbral" else 0], 6))
            if 2022 <= s.revjul(t[0])[0] <= 2025:
                row.extend(lunar(t))
        rows.append(row)
        d = t[0] + 10
    return rows


def solar_cases():
    for y, m, d, lon, lat in [
        (2024, 4, 8, -96.8, 32.78),
        (2024, 4, 8, -74, 40.7),
        (2024, 4, 8, -21.94, 64.15),
        (2023, 10, 14, -106.65, 35.08),
        (2023, 4, 20, 114.13, -21.93),
        (2026, 8, 12, -21.94, 64.15),
        (2027, 8, 2, 32.64, 25.69),
        (2025, 3, 29, -0.12, 51.5),
        (2025, 3, 29, -71.06, 42.36),
        (2024, 4, 8, 113.3, 23.1),
        (2024, 4, 8, 151, -34),
        (2021, 6, 10, -74, 40.7),
        (2023, 4, 20, 179.99, 3),
    ]:
        jd = s.julday(y, m, d, 0)
        r, t, a = s.sol_eclipse_when_loc(jd - 0.5, (lon, lat, 0), flags)
        peak = s.sol_eclipse_when_glob(jd - 0.5, flags)[1][0]
        assert abs(peak - jd) < 1.2
        if abs(t[0] - peak) > 1:
            yield [ms(peak), lon, lat, "none"]
        else:
            yield [
                ms(peak),
                lon,
                lat,
                (
                    "total"
                    if r & s.ECL_TOTAL
                    else "annular" if r & s.ECL_ANNULAR else "partial"
                ),
                ms(t[0]),
                [ms(i) for i in t[1:5] if i],
                round(a[8], 5),
                bool(t[5] or t[6]),
            ]


Path(__file__).with_suffix(".json").write_text(
    json.dumps(
        dict(lunar=catalog(), solar=catalog(True), local=list(solar_cases())),
        separators=(",", ":"),
    )
    + "\n"
)
