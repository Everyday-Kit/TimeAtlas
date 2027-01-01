"""Offline review tool for the dated mainland inventory, SIMC and GeoNames dumps.

Run from the project root. No source file or code assignment is rewritten.
"""
import csv
import sys
import zipfile
from collections import Counter
from pathlib import Path

if len(sys.argv) != 6:
    sys.exit("Expected 2025.txt SIMC.csv CN.zip PL.zip TW.zip")
_, divisions, simc, *dumps = sys.argv
# Article 3 of Dz.U. 2026 poz. 1023, matched by name, province, powiat and gmina
# against the July 2026 reference. Review the entire bridge at every refresh.
promotions = set("0860234 0386488 0519558 0648385 0791496 0666727 0667750 0753231 0757074 0034980 0285860 0200035".split())
official = {}
with open(divisions, encoding="utf-8-sig") as f:
    for line in f:
        code, name = line.split()
        if code[:2] < "70" and (not code.endswith("0000") or code[:2] in ("11","12","31","50")):
            assert code not in official
            official[code] = name
with open(simc, encoding="utf-8-sig") as f:
    for r in csv.DictReader(f, delimiter=";"):
        code = r["SYM"]
        if r["RM"] == "96" or code in promotions:
            assert code not in official
            official[code] = (r["NAZWA"], r["WOJ"] + r["POW"] + r["GMI"])
assert promotions <= official.keys()
points = {}
for country, path in zip(("CN","PL","TW"), dumps):
    with zipfile.ZipFile(path) as z, z.open(country + ".txt") as f:
        for line in f:
            row = line.decode().split("\t")
            points[row[0]] = tuple(f"{float(n):.4f}" for n in row[4:6])
sources = Counter()
for cc in ("cn","pl"):
    for line in Path(f"data/cities/{cc}.tsv").read_text(encoding="utf8").splitlines():
        row = line.split("\t")
        identifier, ref = row[0], row[9]
        expected = official.pop(identifier)
        assert expected == (row[5] if cc == "cn" else (row[6], row[11])), (row, expected)
        source, _, key = ref.partition(":")
        sources[source] += 1
        if source in ("gn", "seat"):
            assert points[key] == tuple(row[7:9]), (row, points[key])
        else:
            assert source in ("legacy","zh","en"), row
            print("Manual point review", identifier, ref, *row[7:9])
assert not official, official
print("Reconciled",sum(sources.values()),dict(sources))
