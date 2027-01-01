"""Independent physical edges for the New York eastern Venus window.
Run with pyswisseph 2.10.3.2 / Moshier. UTC is approximated by UT1.
"""

from pathlib import Path
import json
import swisseph as swe

site = (-74.0, 40.7, 0)
swe.set_topo(*site)


def altitude(at, body):
    day = 2440587.5 + at / 86400000
    coords = swe.calc_ut(
        day, body, swe.FLG_MOSEPH | swe.FLG_EQUATORIAL | swe.FLG_TOPOCTR
    )[0]
    return swe.azalt(day, swe.EQU2HOR, site, 0, 10, coords[:3])[1]


def descending(body, degrees):
    lo, hi = 1685836800000, 1685851200000  # 04-Jun-2023 00–04 UTC
    assert altitude(lo, body) > degrees > altitude(hi, body)
    while hi - lo > 1:
        mid = (hi + lo) // 2
        if altitude(mid, body) > degrees:
            lo = mid
        else:
            hi = mid
    return hi


edges = [descending(swe.SUN, -4), descending(swe.VENUS, 5)]
Path(__file__).with_suffix(".json").write_text(json.dumps(edges) + "\n")
