"""Generate offline PUBLIC calendars. Run from repository root."""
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
            if area == "HK" and day == date(2027, 2, 9):
                observed = True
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


if __name__ == "__main__":
    result = generate()
    ROOT.mkdir(parents=True, exist_ok=True)
    for name, data in result.items():
        (ROOT/name).write_bytes(data)
    print(len(result),sum(map(len,result.values())),sum(len(gzip.compress(b,6)) for b in result.values()))
