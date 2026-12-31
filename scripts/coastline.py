"""Generate public/coast.bin with Shapely 2.1.2, world-atlas 2.0.2 and topojson-client 3.1.0."""
import json
from pathlib import Path
import subprocess
import shapely as geo
from shapely.affinity import translate

source = json.loads(subprocess.check_output(["node", "-e", """
const atlas = require('world-atlas/land-50m.json');
const land = require('topojson-client').feature(atlas, atlas.objects.land);
process.stdout.write(JSON.stringify(land.features[0].geometry.coordinates));
"""]))


def unwrap(ring):
    last = ring[0][0]
    points = []
    for x, y in ring:
        last = x + 360 * round((last - x) / 360)
        points.append((last, y))
    if abs(last - ring[0][0]) > 180:
        # Antarctica winds around the south pole.
        points.extend([(last, -90), (points[0][0], -90)])
    return points


world = geo.box(-180, -90, 180, 90)
parts = []
for outer, *holes in source:
    shell = geo.Polygon(unwrap(outer))
    # Align the Caspian hole with Eurasia's unwrapped longitude range.
    for hole in holes:
        lake = geo.Polygon(unwrap(hole))
        shift = 360 * round((shell.centroid.x - lake.centroid.x) / 360)
        shell = geo.difference(shell, translate(lake, xoff=shift))
    shape = geo.set_precision(geo.simplify(shell, 0.035), 0.01)
    if shape.is_empty:
        continue
    for offset in (-360, 0, 360):
        if shape.bounds[2] + offset <= -180 or shape.bounds[0] + offset >= 180:
            continue
        parts.append(geo.intersection(translate(shape, xoff=offset), world))

land = geo.union_all(parts, grid_size=0.01)
assert land.is_valid and not land.contains(geo.Point(51, 42))
polygons = list(geo.get_parts(land))
# Reuse the zone database's delta format with a single land class.
data = bytearray(b"TZ1")


def write(value):
    while value >= 128:
        data.append(128 | (value & 127))
        value >>= 7
    data.append(value)


write(100)
write(1)
write(4)
data.extend(b"land")
write(len(polygons))
for polygon in polygons:
    write(1 + len(polygon.interiors))
    for ring in [polygon.exterior, *polygon.interiors]:
        write(len(ring.coords) - 1)
        a = b = 0
        for lon, lat in ring.coords[:-1]:
            x, y = round(lon * 100), round(lat * 100)
            for delta in (x - a, y - b):
                write(2 * delta if delta >= 0 else -2 * delta - 1)
            a, b = x, y
Path("public/coast.bin").write_bytes(data)
print(len(polygons), len(data))
