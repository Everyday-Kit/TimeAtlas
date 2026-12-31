"""Generate offline PUBLIC calendars. Run from repository root."""

import argparse
import gzip
import json
import re
from datetime import date, timedelta
from importlib.metadata import distribution
from pathlib import Path

import holidays
from holiday_inventory import Inventory
from holiday_names import normalize, source_names

ROOT = Path("public/holidays")
VERSION = "0.111"
UPDATED = "2026-12-31"
FIRST, LAST = 2020, 2035
WORK = ("Adjusted Workday", "调休上班", "work")
OFFICIAL = json.loads(Path("scripts/holiday-official.json").read_text())
CORRECTIONS = json.loads(Path("scripts/holiday-corrections.json").read_text())
PARTIAL = {
    "UA",
    "NP",
    "AF",
    "MM",
    "IR",
    "MY",
    "SA",
    "QA",
    "EG",
    "MA",
    "PK",
    "BD",
    "LK",
    "ID",
    "KZ",
    "IN",
    "AE",
    "RU",
    "TW",
    "VN",
    "TH",
    "PH",
    "HU",
    "PT",
}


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


def dataset(area, inventory):
    cc, _, sub = area.partition("-")

    def calendar(lang):
        return holidays.country_holidays(
            cc,
            subdiv=sub or None,
            years=range(FIRST - 1, LAST + 2),
            language=lang,
            observed=True,
            categories="public",
            expand=False,
        )

    en = calendar("en_US")
    zh = calendar("zh_CN") if "zh_CN" in en.supported_languages else {}
    labels, years = [], {}
    for year in range(FIRST, LAST + 1):
        spec = OFFICIAL.get(area, {}).get(str(year))
        quality = "partial" if cc in PARTIAL or cc == "CN" and not spec and year > 2027 else "rules"
        records = {}
        for day, name in en.items():
            if day.year != year:
                continue
            records[day] = (name, zh.get(day, ""), "public")
        for day in en.weekend_workdays:
            if day.year == year:
                if day in records:
                    raise ValueError((area, day, records[day]))
                records[day] = WORK
        patch = CORRECTIONS.get(area, {}).get(str(year))
        corrected = set()
        if patch:
            if spec or not patch["source"].startswith("https://"):
                raise ValueError((area, year, "Review conflicting notices"))
            for md, expected in patch["remove"].items():
                day = date(year, int(md[:2]), int(md[2:]))
                if records.pop(day)[0] != expected:
                    raise ValueError((area, day, "Recheck upstream change"))
            for md, name in patch["add"].items():
                day = date(year, int(md[:2]), int(md[2:]))
                if day in records:
                    raise ValueError((area, day, "Duplicate correction"))
                records[day] = WORK if name == WORK[0] else (name, "", "public")
                corrected.add(day)
        if spec:
            records = announced(year, spec)
            quality = "confirmed"
        if not records:
            quality = "unknown"
        inventory.coverage[quality] += 1
        days = {}
        for day, source in sorted(records.items()):
            language = (
                "notice"
                if spec or day in corrected
                else (
                    "work"
                    if source == WORK
                    else ("en_US" if "en_US" in en.supported_languages else en.default_language)
                )
            )
            inventory.record(area, day.isoformat(), source, language)
            if inventory.unresolved:
                continue  # Collect every unmapped component before failing the build.
            label = normalize(area, day.isoformat(), source)
            if label not in labels:
                labels.append(label)
            days[day.isoformat()] = labels.index(label)
        years[str(year)] = dict(quality=quality, days=days)
        if patch:
            years[str(year)].update(correction=patch["source"], corrected=sorted(patch["add"]))
        if spec:
            years[str(year)]["source"] = spec["source"]
    return dict(
        area=area,
        labelVersion=2,
        updated=UPDATED,
        source="python-holidays " + VERSION,
        labels=labels,
        years=years,
    )


def generate(report=None):
    inventory = Inventory()
    if holidays.__version__ != VERSION:
        raise ValueError("Install scripts/holiday-requirements.txt")
    index, files = {}, {}
    for line in Path("scripts/holiday-areas.txt").read_text().splitlines():
        area, *ids = line.split()
        for city in ids:
            if city in index:
                raise ValueError(city)
            index[city] = area
        if area in files:
            raise ValueError(area)
        files[area] = dataset(area, inventory)
    inventory.finish(report)
    cities = set(re.findall(r'id: "([^"]+)"', Path("src/data/cities.ts").read_text()))
    if index.keys() != cities:
        raise ValueError(index.keys() ^ cities)
    files["index"] = index
    result = {
        k + ".json": (json.dumps(v, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
        for k, v in files.items()
    }
    dist = distribution("holidays")
    for file in dist.files:
        if file.name in ("LICENSE", "CONTRIBUTORS"):
            result[file.name + ".txt"] = file.locate().read_bytes()
    return result


def validate_label(area, iso, label):
    en, zh, kind, *rest = label
    raw, original = source_names(label)
    parts = raw.split("; ")
    meta = rest[0] if rest else {}
    flags = meta.get("flags", "o" if kind == "observed" else "p")
    if (
        len(rest) > 1
        or not raw.strip()
        or not isinstance(original, str)
        or len(flags) != len(parts)
        or set(flags) - set("poeb")
        or any(f in "ob" for f in flags) != (kind == "observed")
        or (kind == "work") != (raw == WORK[0])
    ):
        raise ValueError((area, iso, label))
    for left, right in [(en, zh)] + ([meta["short"]] if "short" in meta else []):
        english, chinese = left.split(" · "), right.split(" · ")
        if len(english) != len(parts) or len(chinese) != len(parts):
            raise ValueError((area, iso, label))
        for a, b, f, text in zip(english, chinese, flags, parts):
            if (
                not re.search("[A-Za-z]", a)
                or not re.search("[一-鿿]", b)
                or ("estimated" in text) != (f in "eb")
                or ("推定" in b) != (f in "eb")
                or (b.startswith("补假") or "（补假" in b or b == "调休休息日") != (f in "ob")
            ):
                raise ValueError((area, iso, label))


def unpack(files, strict=False):
    dates, coverage = {}, {}
    for name, raw in files.items():
        if not name.endswith(".json") or name == "index.json":
            continue
        data = json.loads(raw)
        area = data["area"]
        if name != area + ".json" or not data["source"]:
            raise ValueError(name)
        date.fromisoformat(data["updated"])
        if strict and data.get("labelVersion") != 2:
            raise ValueError(area)
        if strict and set(data["years"]) != {str(y) for y in range(FIRST, LAST + 1)}:
            raise ValueError(area)
        seen = set()
        for year, annual in data["years"].items():
            quality = annual["quality"]
            if quality not in {"confirmed", "rules", "partial", "unknown"}:
                raise ValueError(quality)
            if quality == "confirmed" and not annual.get("source", "").startswith("https://"):
                raise ValueError((area, year))
            if (quality == "unknown") != (not annual["days"]):
                raise ValueError((area, year))
            coverage[area, year] = (quality, annual.get("source", data["source"]))
            for iso, idx in annual["days"].items():
                day = date.fromisoformat(iso)
                if type(idx) is not int or not 0 <= idx < len(data["labels"]):
                    raise ValueError((name, iso, idx))
                label = data["labels"][idx]
                en, zh, kind = label[:3]
                if (
                    iso != str(day)
                    or str(day.year) != year
                    or not en.strip()
                    or not isinstance(zh, str)
                    or kind not in {"observed", "public", "work"}
                ):
                    raise ValueError((name, iso, idx))
                if strict and idx not in seen:
                    validate_label(area, iso, label)
                seen.add(idx)
                dates[area, iso] = label
        if strict and len(seen) != len(data["labels"]):
            raise ValueError("Unused labels: " + area)
    return dates, coverage


def check_names_only(before, after, old, new, old_coverage, coverage):
    if (
        before["index.json"] != after["index.json"]
        or coverage != old_coverage
        or old.keys() != new.keys()
    ):
        raise ValueError(
            "Names-only review requires identical jurisdictions, dates, quality and sources"
        )
    legacy = {
        name[:-5]
        for name, raw in before.items()
        if name.endswith(".json") and "labelVersion" not in json.loads(raw)
    }
    for key, label in old.items():
        revised = new[key]
        if (label[2] == "work") != (revised[2] == "work"):
            raise ValueError(f"Work/rest change {key}")
        # Legacy triples stored the source pair directly. Modern labels keep it in metadata.
        previous = tuple(label[:2]) if key[0] in legacy else source_names(label)
        if source_names(revised) != previous:
            raise ValueError(f"Source text change {key}")
        if label[2] != revised[2]:
            print("Classification", *key, label[2], "->", revised[2], source_names(revised)[0])
    print(
        "Verified identical work/rest and sources for",
        len(new),
        "dates and",
        len(coverage),
        "area-years",
    )


def review(before, after, corrections, names_only=False):
    old, old_coverage = unpack(before)
    new, coverage = unpack(after, strict=True)
    if names_only:
        check_names_only(before, after, old, new, old_coverage, coverage)
    for area, specs in OFFICIAL.items():
        for year in specs:
            if coverage[area, year][0] != "confirmed":
                raise ValueError("Unapplied announcement")
    for area, iso, kind in [
        ("CN", "2026-01-04", "work"),
        ("CN", "2027-02-14", "work"),
        ("CN", "2027-02-13", "public"),
        ("HK", "2027-02-09", "observed"),
    ]:
        if new[area, iso][2] != kind:
            raise ValueError(f"Check official source: {area} {iso}")
    for key, previous in old_coverage.items():
        if key not in coverage or previous[0] == "confirmed" and coverage[key][0] != "confirmed":
            raise ValueError(f"Lost coverage or confirmation {key}")
    for title, a, b in [("Coverage", old_coverage, coverage), ("Date", old, new)]:
        for key in sorted(a.keys() | b.keys()):
            if a.get(key) == b.get(key):
                continue
            area, when = key
            action = "added" if key not in a else "removed" if key not in b else "changed"
            print(title, action, area, when, a.get(key), "->", b.get(key))
            if (
                not names_only
                and not corrections
                and old_coverage.get((area, when[:4]), ("",))[0] == "confirmed"
            ):
                raise ValueError("Review confirmed correction before --correct-confirmed")
    for key, (quality, _) in coverage.items():
        if quality == "unknown":
            print("Unknown", *key)
    for label, files in [("Before", before), ("After", after)]:
        print(
            label,
            len(files),
            "files,",
            sum(map(len, files.values())),
            "cache bytes,",
            sum(len(gzip.compress(b, 6)) for b in files.values()),
            "gzip bytes",
        )
    today = date.today()
    if LAST <= today.year + 2 or (today - date.fromisoformat(UPDATED)).days > 185:
        print("WARNING: stale data or approaching end of coverage")
    if str(today.year + 1) not in OFFICIAL["CN"]:
        print("WARNING: check the next China announcement")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--check", action="store_true")
    review_mode = parser.add_mutually_exclusive_group()
    review_mode.add_argument("--correct-confirmed", action="store_true")
    review_mode.add_argument("--names-only", action="store_true")
    parser.add_argument("--inventory", type=Path)
    args = parser.parse_args()
    previous = {p.name: p.read_bytes() for p in ROOT.glob("*") if p.is_file()}
    result = generate(args.inventory)
    review(previous, result, args.correct_confirmed, args.names_only)
    changed = sorted(k for k in previous.keys() | result.keys() if previous.get(k) != result.get(k))
    print("Changed files:", changed)
    if args.check and changed:
        raise SystemExit("Generated calendars differ")
    if args.write:
        ROOT.mkdir(parents=True, exist_ok=True)
        for name in changed:
            (ROOT / name).write_bytes(result[name])
