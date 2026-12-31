"""Eclipse Predictions by Fred Espenak, NASA's GSFC. Offline generation only."""

import re, json, datetime, urllib.request, sys
from pathlib import Path

elements = {}
points = {}
for ident in [
    "2023Apr20H",
    "2023Oct14A",
    "2024Apr08T",
    "2025Mar29P",
    "2026Aug12T",
    "2027Aug02T",
    "2027Feb06A",
    "2026Feb17A",
    "2028Jan26A",
    "2028Jul22T",
    "2024Oct02A",
    "2025Sep21P",
]:

    def read(kind):
        path = Path(sys.argv[1]) / (kind[0] + ident) if len(sys.argv) > 1 else None
        if path and path.is_file():
            return path.read_text()
        url = (
            f"https://eclipse.gsfc.nasa.gov/SE{kind}/SE{kind}2001/SE{ident}{kind}.html"
        )
        return urllib.request.urlopen(url).read().decode()

    date = str(datetime.datetime.strptime(ident[:-1], "%Y%b%d").date())
    s = read("beselm")

    def num(expr):
        return float(re.search(expr, s)[1])

    dt = num(r"&Delta;T =\s+([\d.]+)")
    t0 = num(r"t0 =\s+([\d.]+)")
    values = [t0, dt, num(r"402;1 = ([\d.]+)"), num(r"402;2 = ([\d.]+)")]
    for i in range(4):
        values += list(
            map(float, re.search(r"^ +" + str(i) + r" +(-?0\..+)$", s, re.M)[1].split())
        )
    assert len(values) == 23
    elements[date] = values
    if ident.endswith("P"):
        continue
    points[date] = []
    for line in read("path").splitlines():
        if not re.match(r"^ \d\d:\d\d", line):
            continue
        coords = re.findall(r"(\d+) (\d+\.\d)([NSEW])", line)
        if len(coords) != 6:
            continue
        hh, mm = map(int, line[1:6].split(":"))
        points[date].append(
            [
                hh * 60 + mm,
                *[
                    round((int(d) + float(m) / 60) * (-1 if sign in "SW" else 1), 6)
                    for d, m, sign in coords
                ],
            ]
        )
Path("src/data/bessel.json").write_text(
    json.dumps(elements, separators=(",", ":")) + "\n"
)
Path("tests/fixtures/solar-path.json").write_text(
    json.dumps(points, separators=(",", ":")) + "\n"
)
