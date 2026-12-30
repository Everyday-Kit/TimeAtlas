"""Generate offline PUBLIC calendars. Run from repository root."""
import argparse
import gzip
import json
import re
from datetime import date, timedelta
from importlib.metadata import distribution
from pathlib import Path

import holidays

ROOT = Path("public/holidays")
VERSION = "0.111"
UPDATED = "2026-12-31"
FIRST, LAST = 2020, 2035
WORK = ("Adjusted Workday", "调休上班", "work")
OFFICIAL = json.loads(Path("scripts/holiday-official.json").read_text())
PARTIAL = {"UA", "NP", "AF", "MM", "IR", "MY", "SA", "QA", "EG", "MA", "PK", "BD", "LK", "ID", "KZ", "IN", "AE", "RU", "TW", "VN", "TH", "PH", "HU", "PT"}


def announced(year, spec):
    records = {}
    def parse(md):
        return date.fromisoformat(f"{year}-{md[:2]}-{md[2:]}")

    def put(day, value):
        if day in records or not value[0].strip():
            raise ValueError(f"Duplicate or invalid official record {day}")
        records[day] = value

    for start, end, en, zh in spec["periods"]:
        day, stop = parse(start), parse(end)
        if day > stop:
            raise ValueError(start)
        while day <= stop:
            put(day, (en, zh, "public"))
            day += timedelta(days=1)
    for md in spec.get("observed", []):
        d = parse(md)
        records[d] = (*records[d][:2], "observed")
    for md in spec["work"]:
        put(parse(md), WORK)
    return records


def dataset(area):
    cc, _, sub = area.partition("-")
    def calendar(lang):
        return holidays.country_holidays(cc, subdiv=sub or None, years=range(FIRST-1, LAST+2),
                                         language=lang, observed=True, categories="public", expand=False)
    en = calendar("en_US")
    zh = calendar("zh_CN") if "zh_CN" in en.supported_languages else {}
    labels, years = [], {}
    for year in range(FIRST, LAST+1):
        spec = OFFICIAL.get(area, {}).get(str(year))
        quality = "partial" if cc in PARTIAL or cc == "CN" and not spec and year > 2027 else "rules"
        records = {}
        for day, name in en.items():
            if day.year != year:
                continue
            observed = re.search("observed|substitut|in lieu", name, re.I)
            records[day] = (name, zh.get(day, ""), "observed" if observed else "public")
        for day in en.weekend_workdays:
            if day.year == year:
                if day in records:
                    raise ValueError((area, day, records[day]))
                records[day] = WORK
        if spec:
            records = announced(year, spec)
            quality = "confirmed"
        if not records:
            quality = "unknown"
        days = {}
        for day, label in sorted(records.items()):
            if label not in labels:
                labels.append(label)
            days[day.isoformat()] = labels.index(label)
        years[str(year)] = dict(quality=quality, days=days)
        if spec:
            years[str(year)]["source"] = spec["source"]
    return dict(area=area, updated=UPDATED, source="python-holidays "+VERSION, labels=labels, years=years)


def generate():
    if holidays.__version__ != VERSION:
        raise ValueError("Install scripts/holiday-requirements.txt")
    index, files = {}, {}
    for line in Path("scripts/holiday-areas.txt").read_text().splitlines():
        area, *ids = line.split()
        for city in ids:
            if city in index:
                raise ValueError(city)
            index[city] = area
        files[area] = dataset(area)
    cities = set(re.findall(r'id: "([^"]+)"', Path("src/data/cities.ts").read_text()))
    if index.keys() != cities:
        raise ValueError(index.keys() ^ cities)
    files["index"] = index
    result = {k+".json": (json.dumps(v, ensure_ascii=False, separators=(",", ":"))+"\n").encode()
              for k,v in files.items()}
    dist = distribution("holidays")
    for file in dist.files:
        if file.name in ("LICENSE", "CONTRIBUTORS"):
            result[file.name+".txt"] = file.locate().read_bytes()
    return result


def unpack(files):
    dates, coverage = {}, {}
    for name, raw in files.items():
        if not name.endswith(".json") or name == "index.json":
            continue
        data = json.loads(raw)
        area = data["area"]
        if name != area+".json" or not data["source"]:
            raise ValueError(name)
        date.fromisoformat(data["updated"])
        for year, annual in data["years"].items():
            quality = annual["quality"]
            if quality not in {"confirmed","rules","partial","unknown"}:
                raise ValueError(quality)
            if quality == "confirmed" and not annual.get("source","").startswith("https://"):
                raise ValueError((area,year))
            coverage[area,year] = (quality,annual.get("source",data["source"]))
            for iso, idx in annual["days"].items():
                day = date.fromisoformat(iso)
                en, zh, kind = data["labels"][idx]
                if (iso != str(day) or str(day.year)!=year or idx<0 or not en.strip()
                    or not isinstance(zh,str) or kind not in {"observed","public","work"}):
                    raise ValueError((name, iso, idx))
                dates[area,iso] = (en, zh, kind)
    return dates, coverage


def review(before, after, corrections):
    old, old_coverage = unpack(before)
    new, coverage = unpack(after)
    for area, specs in OFFICIAL.items():
        for year in specs:
            if coverage[area,year][0] != "confirmed":
                raise ValueError("Unapplied announcement")
    for area, iso, kind in [("CN","2026-01-04","work"),("CN","2027-02-14","work"),
                            ("CN","2027-02-13","public"),("HK","2027-02-09","observed")]:
        if new[area,iso][2] != kind:
            raise ValueError(f"Check official source: {area} {iso}")
    for key, previous in old_coverage.items():
        if key not in coverage or previous[0]=="confirmed" and coverage[key][0]!="confirmed":
            raise ValueError(f"Lost coverage or confirmation {key}")
    for title, a, b in [("Coverage",old_coverage,coverage),("Date",old,new)]:
        for key in sorted(a.keys() | b.keys()):
            if a.get(key)==b.get(key):
                continue
            area, when = key
            action = "added" if key not in a else "removed" if key not in b else "changed"
            print(title, action, area, when, a.get(key), "->", b.get(key))
            if not corrections and old_coverage.get((area,when[:4]),("",))[0]=="confirmed":
                raise ValueError("Review confirmed correction before --correct-confirmed")
    for key, (quality, _) in coverage.items():
        if quality == "unknown":
            print("Unknown", *key)
    for label, files in [("Before",before),("After",after)]:
        print(label,len(files),"files,",sum(map(len,files.values())),"cache bytes,",
              sum(len(gzip.compress(b,6)) for b in files.values()),"gzip bytes")
    today = date.today()
    if LAST <= today.year+2 or (today-date.fromisoformat(UPDATED)).days>185:
        print("WARNING: stale data or approaching end of coverage")
    if str(today.year+1) not in OFFICIAL["CN"]:
        print("WARNING: check the next China announcement")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--write",action="store_true")
    parser.add_argument("--check",action="store_true")
    parser.add_argument("--correct-confirmed",action="store_true")
    args = parser.parse_args()
    previous = {p.name:p.read_bytes() for p in ROOT.glob("*") if p.is_file()}
    result = generate()
    review(previous,result,args.correct_confirmed)
    changed = sorted(k for k in previous.keys() | result.keys() if previous.get(k)!=result.get(k))
    print("Changed files:", changed)
    if args.check and changed:
        raise SystemExit("Generated calendars differ")
    if args.write:
        ROOT.mkdir(parents=True,exist_ok=True)
        for name in changed:
            (ROOT/name).write_bytes(result[name])
