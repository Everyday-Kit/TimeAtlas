"""Geocentric apparent positions with Swiss Ephemeris 2.10.3.2 / Moshier."""

import json, math
import swisseph as s
from scipy.optimize import minimize_scalar, brentq
from pathlib import Path


def coord(t, body):
    lon, lat, *_ = s.calc_ut(t, body, s.FLG_MOSEPH)[0]
    return math.radians(lon), math.radians(lat)


def separation(t, a, b):
    x, y = coord(t, a)
    u, v = coord(t, b)
    return math.degrees(
        math.acos(
            math.cos(x - u) * math.cos(y) * math.cos(v) + math.sin(y) * math.sin(v)
        )
    )


def events(year):
    start = s.julday(year, 1, 1, 0)
    end = s.julday(year + 1, 1, 1, 0)
    for body in range(s.MERCURY, s.NEPTUNE + 1):

        def opposition(t):
            return (coord(t, body)[0] - coord(t, s.SUN)[0]) % (2 * math.pi) - math.pi

        def dist(t):
            return separation(t, body, s.SUN)

        for i in range(int(end - start)):
            t = start + i
            if body >= s.MARS:
                if opposition(t) > 0 and opposition(t + 1) <= 0:
                    yield s.get_planet_name(body), brentq(opposition, t, t + 1), None
            elif dist(t - 1) < dist(t) > dist(t + 1):
                x = minimize_scalar(
                    lambda x: -dist(t + x), bounds=(-1, 1), method="bounded"
                )
                yield s.get_planet_name(body), t + x.x, -x.fun

    def pair(t):
        return separation(t, s.VENUS, s.JUPITER)

    for i in range(int(end - start)):
        t = start + i
        if pair(t - 1) > pair(t) < pair(t + 1):
            x = minimize_scalar(lambda x: pair(t + x), bounds=(-1, 1), method="bounded")
            if x.fun <= 3:
                yield "Venus-Jupiter", t + x.x, x.fun


data = {
    y: [
        [name, round((jd - 2440587.5) * 86400000), round(sep, 5) if sep else None]
        for name, jd, sep in events(y)
    ]
    for y in [2000, 2023, 2025, 2027, 2035]
}
Path(__file__).with_suffix(".json").write_text(
    json.dumps(data, separators=(",", ":")) + "\n"
)
