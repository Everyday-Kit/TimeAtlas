"""Independent test data only. Run with pyswisseph 2.10.3.2 (Moshier), scipy 1.17."""

import json
from pathlib import Path
import swisseph as s
from scipy.optimize import brentq

flags = s.FLG_MOSEPH


def ms(jd):
    return round((jd - 2440587.5) * 86400000)


def lon(jd, body):
    return s.calc_ut(jd, body, flags)[0][0]


def angles(y, moon):
    def angle(jd):
        sun = lon(jd, s.SUN)
        return (lon(jd, s.MOON) - sun if moon else sun) % 360

    start = s.julday(y, 1, 1, 0)
    end = s.julday(y + 1, 1, 1, 0)
    out = []
    while start < end:
        target = (int(angle(start) / 90) + 1) * 90

        def f(t):
            return (angle(t) - target + 180) % 360 - 180

        root = brentq(f, start, start + (10 if moon else 96))
        if root < end:
            out.append([target // 90 % 4, ms(root)])
        start = root + 0.1
    return out


data = {
    str(y): dict(phase=angles(y, True), season=angles(y, False))
    for y in (1900, 2000, 2024, 2027, 2100)
}
Path(__file__).with_suffix(".json").write_text(
    json.dumps(data, separators=(",", ":")) + "\n"
)
