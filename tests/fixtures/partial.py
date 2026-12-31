"""Solve independent geometric partial limits at fixed meridians using Moshier."""

import json, math
import swisseph as s
from pathlib import Path
from scipy.optimize import minimize_scalar, brentq


def clearance(t, lat, lon):
    s.set_topo(lon, lat, 0)

    def coords(body):
        ra, dec, r, *_ = s.calc_ut(
            t, body, s.FLG_MOSEPH | s.FLG_EQUATORIAL | s.FLG_TOPOCTR
        )[0]
        return math.radians(ra), math.radians(dec), r * 149597870.7

    a, b, r = coords(s.SUN)
    x, y, d = coords(s.MOON)
    alt = math.sin(b) * math.sin(math.radians(lat)) + math.cos(b) * math.cos(
        math.radians(lat)
    ) * math.cos(a - math.radians(15 * s.sidtime(t) + lon))
    dist = math.acos(
        math.sin(b) * math.sin(y) + math.cos(b) * math.cos(y) * math.cos(x - a)
    )
    return max(dist - math.asin(695700 / r) - math.asin(1737.4 / d), -alt)


def roots(date):
    t = s.sol_eclipse_when_glob(s.julday(*map(int, date.split("-")), 0), s.FLG_MOSEPH)[
        1
    ][0]
    for lon in range(-170, 180, 45):

        def f(lat):
            return min(
                minimize_scalar(
                    lambda u: clearance(t + u, lat, lon),
                    bounds=(a, a + 0.075),
                    method="bounded",
                    options={"xatol": 1e-8},
                ).fun
                for a in (-0.15, -0.075, 0, 0.075)
            )

        sign = f(-85) > 0
        for lat in range(-70, 86, 15):
            if (f(lat) > 0) != sign:
                yield [lon, round(brentq(f, lat - 15, lat, xtol=1e-5), 6), bool(sign)]
                sign = not sign


catalog = json.loads(Path("src/data/bessel.json").read_text())
Path(__file__).with_suffix(".json").write_text(
    json.dumps({key: list(roots(key)) for key in catalog}) + "\n"
)
