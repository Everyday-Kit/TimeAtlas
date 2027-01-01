"""Offline reference generation only. Swiss Ephemeris 2.10.3.2 Moshier."""

import json, math, swisseph as s
from pathlib import Path

s.set_topo(-74, 40.7, 0)


def frame(year):
    jd = s.julday(year, 6, 4, 1)

    def calc(body, extra=0):
        return s.calc_ut(jd, body, s.FLG_MOSEPH | extra)[0]

    def eq(body):
        a, b = calc(body, s.FLG_TOPOCTR | s.FLG_EQUATORIAL)[:2]
        return math.radians(a), math.radians(b)

    def separation(a, b):
        x, y = eq(a)
        u, v = eq(b)
        return math.degrees(
            math.acos(
                math.sin(y) * math.sin(v) + math.cos(y) * math.cos(v) * math.cos(u - x)
            )
        )

    return dict(
        year=year,
        moon=calc(s.MOON)[2] * 149597870.7,
        light=s.pheno_ut(jd, s.MOON, s.FLG_MOSEPH)[1],
        venus=separation(s.SUN, s.VENUS),
        pair=separation(s.VENUS, s.JUPITER),
        orbit={
            s.get_planet_name(b): calc(
                b, s.FLG_J2000 | s.FLG_HELCTR | s.FLG_TRUEPOS | s.FLG_XYZ
            )[:3]
            for b in (s.EARTH, *range(s.MERCURY, s.NEPTUNE + 1))
        },
    )


Path(__file__).with_suffix(".json").write_text(
    json.dumps(
        [frame(y) for y in (1900, 2000, 2023, 2025, 2100)], separators=(",", ":")
    )
)
