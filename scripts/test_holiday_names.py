"""Focused build-time safety checks. Run with the calendar generator environment."""

import unittest
from holiday_names import normalize, source_names
from holiday_inventory import Inventory
from holidays_build import check_names_only, review, generate


class HolidayNames(unittest.TestCase):
    def test_independent_components(self):
        source = ("Christmas Day; New Year's Day (observed, estimated)", "", "public")
        label = normalize("SG", "2027-01-01", source)
        self.assertEqual(
            label[1:], ["圣诞节 · 元旦（补假，推定）", "observed", {"en": source[0], "flags": "pb"}]
        )
        self.assertEqual(source_names(label), source[:2])

    def test_no_guessing(self):
        inventory = Inventory()
        inventory.record(
            "KR", "2030-01-01", ("Christmas Day; New Unreviewed Event", "", "public"), "en_US"
        )
        with self.assertRaisesRegex(ValueError, "New Unreviewed Event"):
            inventory.finish(None)
        label = normalize("CN", "2020-01-24", ("Day off (substituted from 01/19/2020)", "", "public"))
        self.assertEqual(label[1:3], ["调休休息日", "observed"])
        self.assertIn("01/19/2020", source_names(label)[0])

    def test_confirmed_replacement_protection(self):
        import json
        files = generate()
        hk = json.loads(files["HK.json"])
        hk["years"]["2027"]["days"].pop("2027-12-25")
        with self.assertRaisesRegex(ValueError, "confirmed correction"):
            review(files, {**files, "HK.json": json.dumps(hk).encode()}, False)

    def test_window_and_projected_rules(self):
        from datetime import date, timedelta
        import json
        from pathlib import Path
        from dateutil.easter import easter

        files = {p.stem: json.loads(p.read_text()) for p in Path("public/holidays").glob("*.json")}
        index = files.pop("index")
        self.assertEqual((len(index), len(set(index.values())), len(files)), (112, 101, 103))
        for group in (("guangzhou", "chengdu"), ("osaka", "tokyo"), ("warsaw", "krakow")):
            self.assertEqual(len({index[city] for city in group}), 1)
        self.assertNotEqual(index["mumbai"], index["new-delhi"])
        for area, data in files.items():
            self.assertEqual(set(data["years"]), set(map(str, range(2026, 2036))))
            for y, annual in data["years"].items():
                if int(y) < 2028:
                    continue
                self.assertNotIn(annual["quality"], ("verified", "confirmed"), (area, y))
                for iso, i in annual["days"].items():
                    self.assertNotEqual(data["labels"][i][2], "work", (area, iso))
        for year in range(2026, 2036):
            def days(area):
                return files[area]["years"][str(year)]["days"]

            sunday = easter(year)
            for delta, start in [(1, 2026), (-2, 2028), (-1, 2030)]:
                self.assertEqual(str(sunday + timedelta(days=delta)) in days("HK"), year >= start)
            pt = {f"{year}-{md}" for md in (
                "01-01", "04-25", "05-01", "06-10", "08-15",
                "10-05", "11-01", "12-01", "12-08", "12-25",
            )} | {str(sunday + timedelta(days=n)) for n in (-2, 0, 60)}
            self.assertEqual(set(days("PT")), pt)
            self.assertEqual(set(days("PT-20")), pt | {str(sunday + timedelta(days=50))})
            self.assertIn(f"{year}-12-24", days("HU"))
            self.assertEqual(f"{year}-03-15" in days("KZ"), year >= 2027)
            self.assertNotIn(f"{year}-08-30", days("KZ"))
            hi = files["US-HI"]["labels"][days("US-HI")[str(sunday - timedelta(days=2))]]
            self.assertIn("Good Friday", hi[0])
            self.assertEqual("Kuhio" in hi[0], year in (2027, 2032))
            if year < 2028:
                continue
            self.assertFalse(days("LK"))
            self.assertFalse(days("UA"))
            for area in ("BR-PE", "BR-SP", "BR-RJ"):
                elections = [date.fromisoformat(k) for k, v in days(area).items()
                             if "Election Day" in files[area]["labels"][v][0]]
                self.assertEqual(len(elections), int(year % 2 == 0 and
                                 (area != "BR-PE" or year % 4 == 2)))
                for dt in elections:
                    self.assertEqual((dt.month, dt.weekday()), (10, 6))
                    self.assertLessEqual(dt.day, 7)

    def test_confirmed_guard(self):
        files = {"index.json": b"{}", "HK.json": b"{}"}
        key = ("HK", "2027-01-01")
        old = {key: ["New Year's Day", "一月一日", "public"]}
        new = {key: normalize(*key, old[key])}
        coverage = {("HK", "2027"): ("confirmed", "https://example.org")}
        check_names_only(files, files, old, new, coverage, coverage)
        for dates, years in [
            ({}, coverage),
            (new, {}),
            (new, {("HK", "2027"): ("confirmed", "https://other.org")}),
            ({key: ["Changed", "元旦", "public"]}, coverage),
            ({key: [*new[key][:2], "work", new[key][3]]}, coverage),
        ]:
            with self.assertRaises(ValueError):
                check_names_only(files, files, old, dates, coverage, years)


if __name__ == "__main__":
    unittest.main()
