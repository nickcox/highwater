"""Tests for scripts/update-prices.py. Run with:

    python3 -m unittest discover -s scripts/tests
"""

from __future__ import annotations

from contextlib import redirect_stderr, redirect_stdout
import importlib.util
from io import StringIO
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import textwrap
import unittest

# The script's file name has a hyphen, so it is loaded by path. Dataclasses look their
# module up in sys.modules, so it is registered there first.
SCRIPT = Path(__file__).resolve().parent.parent / "update-prices.py"
spec = importlib.util.spec_from_file_location("update_prices", SCRIPT)
prices = importlib.util.module_from_spec(spec)
sys.modules["update_prices"] = prices
spec.loader.exec_module(prices)


class Repository:
    """A throwaway git repository with controlled commit times."""

    def __init__(self, root: Path):
        self.root = root
        root.mkdir(parents=True, exist_ok=True)
        self.git("init", "-q", "-b", "main")

    def git(self, *args: str, when: str = "2026-01-01T00:00:00Z") -> str:
        env = {**os.environ, "GIT_AUTHOR_DATE": when, "GIT_COMMITTER_DATE": when,
               "GIT_AUTHOR_NAME": "test", "GIT_AUTHOR_EMAIL": "test@example.com",
               "GIT_COMMITTER_NAME": "test", "GIT_COMMITTER_EMAIL": "test@example.com"}
        return subprocess.run(["git", "-C", str(self.root), *args], check=True,
                              capture_output=True, text=True, env=env).stdout

    def commit(self, when: str, files: dict[str, str | None], links: dict[str, str] = {}) -> None:
        for path, content in files.items():
            target = self.root / path
            if content is None:
                target.unlink()
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(textwrap.dedent(content))
        for path, destination in links.items():
            target = self.root / path
            target.parent.mkdir(parents=True, exist_ok=True)
            if target.is_symlink() or target.exists():
                target.unlink()
            target.symlink_to(destination)
        self.git("add", "-A", when=when)
        self.git("commit", "-q", "-m", f"change at {when}", when=when)


def cost(input_rate: float, output_rate: float, extra: str = "") -> str:
    return f"[cost]\ninput = {input_rate}\noutput = {output_rate}\n{extra}"


V2_COST = """\
schema = 2
[cost.text.input]
unit = "token"
price = 5
cache = { read = 0.5, explicit = { write = { "5m" = 6, "1h" = 10 } } }
[[cost.text.input.overrides]]
when = { context = { gt = 272_000 } }
price = 10
cache = { read = 1 }
[[cost.text.input.overrides]]
when = { context = { gt = 272_000 }, batch = true }
price = 0.05
[cost.text.output]
price = 30
[[cost.text.output.overrides]]
when = { context = { gte = 272_001 } }
price = 45
[[cost.multipliers]]
when = { service_tier = "flex" }
factor = 0.5
"""


class BuildTest(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        root = Path(self.directory.name)
        self.models_dev = Repository(root / "models.dev")
        self.data = root / "data"
        (self.data / "amendments").mkdir(parents=True)
        (self.data / "billing-modes.toml").write_text("")

    def tearDown(self):
        self.directory.cleanup()

    def amend(self, name: str, text: str) -> None:
        (self.data / "amendments" / name).write_text(textwrap.dedent(text))

    def model(self, provider: str, model: str) -> dict:
        return prices.build(self.models_dev.root, self.data)["providers"][provider][model]

    def test_history_records_each_price_change_by_commit_time(self):
        path = "providers/lab/models/m.toml"
        self.models_dev.commit("2026-01-01T00:00:00Z", {path: cost(1, 2)})
        self.models_dev.commit("2026-02-01T00:00:00Z", {path: cost(1, 2, "cache_read = 0.1\n")})
        self.models_dev.commit("2026-03-01T00:00:00Z", {path: 'name = "metadata only"\n' + cost(1, 2, "cache_read = 0.1\n")})
        timeline = self.model("lab", "m")["prices"]
        self.assertEqual([interval["start"] for interval in timeline],
                         [None, "2026-02-01T00:00:00Z"])
        self.assertEqual(timeline[1]["rates"], {"input": 1.0, "output": 2.0, "cacheRead": 0.1})
        self.assertNotIn("basis", timeline[1])
        self.assertEqual(len(timeline[1]["commit"]), 12)

    def test_schema_2_text_prices_and_context_boundary(self):
        self.models_dev.commit("2026-01-01T00:00:00Z", {"providers/lab/models/m.toml": V2_COST})
        rates = self.model("lab", "m")["prices"][0]["rates"]
        self.assertEqual(rates, {
            "input": 5.0, "output": 30.0, "cacheRead": 0.5, "cacheWrite": 6.0,
            "tiers": [{"above": 272_000, "input": 10.0, "output": 45.0, "cacheRead": 1.0}],
        })
        tiers = rates.pop("tiers")
        for prompt, expected in ((272_000, (5, 30, 0.5, 6)), (272_001, (10, 45, 1, 6))):
            tier = max((t for t in tiers if prompt > t["above"]),
                       key=lambda t: t["above"], default={})
            effective = rates | tier
            self.assertEqual(tuple(effective[k] for k in ("input", "output", "cacheRead", "cacheWrite")),
                             expected)

    def test_schema_2_combines_overrides_at_different_boundaries(self):
        path = "providers/lab/models/m.toml"
        self.models_dev.commit("2026-01-01T00:00:00Z", {
            path: V2_COST.replace("gte = 272_001", "gt = 300_000"),
        })
        self.assertEqual(self.model("lab", "m")["prices"][0]["rates"]["tiers"], [
            {"above": 272_000, "input": 10.0, "cacheRead": 1.0},
            {"above": 300_000, "input": 10.0, "cacheRead": 1.0, "output": 45.0},
        ])

    def test_dated_factors_scale_only_selected_text_fields_and_tiers(self):
        path = "providers/lab/models/m.toml"
        promo = V2_COST + """
[[cost.multipliers]]
when = { date = { lt = "2027-05-17" } }
factor = { text = { input = { price = 0.5, cache = { read = 0.5 } }, output = 0.5 }, audio = 2 }
[[cost.multipliers]]
when = { date = { gte = "2027-05-18" } }
factor = 0.8
"""
        self.models_dev.commit("2026-12-18T00:00:00Z", {path: promo},
                               links={"providers/lab/models/alias.toml": "m.toml"})
        timeline = self.model("lab", "alias")["prices"]
        self.assertEqual([p["start"] for p in timeline],
                         [None, "2027-05-17T00:00:00Z", "2027-05-18T00:00:00Z"])
        self.assertEqual(timeline[0]["rates"], {
            "input": 2.5, "output": 15, "cacheRead": 0.25, "cacheWrite": 6,
            "tiers": [{"above": 272000, "input": 5, "output": 22.5, "cacheRead": 0.5}],
        })
        self.assertEqual(timeline[1]["rates"]["input"], 5)
        self.assertEqual(timeline[2]["rates"]["cacheWrite"], 4.8)
        self.assertEqual(timeline[2]["rates"]["tiers"][0]["output"], 36)
        self.models_dev.commit("2027-01-01T00:00:00Z", {path: cost(3, 9)})
        self.assertEqual([p["rates"]["input"] for p in self.model("lab", "alias")["prices"]], [2.5, 3])

    def test_factor_for_selected_explicit_write_ttl_does_not_change_other_prices(self):
        cost_table = prices.tomllib.loads(V2_COST + """
[[cost.multipliers]]
when = { date = { equals = "2027-01-01" } }
factor = { text = { input = { cache = { explicit = { write = { "5m" = 0.5, "1h" = 2 } } } } } }
""")["cost"]
        for day, write in (("2026-12-31", 6), ("2027-01-01", 3), ("2027-01-02", 6)):
            at = prices.parse_time(f"{day}T00:00:00Z")
            rates = prices.rates_from_v2_cost(cost_table, at)
            self.assertEqual((rates["input"], rates["cache_read"], rates["cache_write"]), (5, 0.5, write))

    def test_late_precise_cutover_and_amendment_are_not_discounted_twice(self):
        path = "providers/lab/models/m.toml"
        self.models_dev.commit("2026-11-30T00:00:00Z", {path: cost(3, 9)})
        self.models_dev.commit("2026-12-17T00:00:00Z", {path: V2_COST + """
[[cost.multipliers]]
when = { any = [{ date = { gt = "2026-12-02" } }, { date = { equals = "2026-12-02" }, utc_hours = { gte = "11:15" } }] }
factor = { text = 0.25 }
"""})
        self.amend("manual.toml", """
            [[amendment]]
            provider = "lab"
            model = "m"
            valid_from = "2026-12-03T00:00:00Z"
            valid_until = "2026-12-04T00:00:00Z"
            input = 1.25
            output = 7.5
            source = "https://example.com"
            basis = "documented"
            """)
        timeline = self.model("lab", "m")["prices"]
        self.assertEqual([(p["start"], p["rates"]["input"]) for p in timeline], [
            (None, 3), ("2026-12-02T11:15:00Z", 1.25), ("2026-12-03T00:00:00Z", 1.25),
            ("2026-12-04T00:00:00Z", 1.25)])
        self.assertEqual(timeline[1]["rates"]["cacheWrite"], 1.5)

    def test_replacement_cancels_scheduled_change_before_applying_late_offer(self):
        folder = "providers/lab/models/"
        base = "schema = 2\n[cost.text.input]\nprice = 10\n[cost.text.output]\nprice = 30\n"

        def scheduled(day, factor=2):
            return base + f"[[cost.multipliers]]\nwhen = {{ date = {{ gte = '{day}' }} }}\nfactor = {factor}\n"

        bounded = base + """
[[cost.multipliers]]
when = { all = [{ date = { gte = '2026-12-08' } }, { date = { lt = '2026-12-13' } }] }
factor = 0.5
"""
        self.models_dev.commit("2026-12-01T00:00:00Z", {
            folder + "bounded.toml": scheduled("2027-02-01"),
            folder + "ongoing.toml": scheduled("2027-02-01"),
            folder + "coincident.toml": scheduled("2026-12-15"),
        }, links={folder + "alias.toml": "bounded.toml"})
        original = self.models_dev.git("rev-parse", "--short=12", "HEAD").strip()
        self.models_dev.commit("2026-12-15T00:00:00Z", {
            folder + "bounded.toml": bounded,
            folder + "ongoing.toml": scheduled("2026-12-08", 0.5),
            folder + "coincident.toml": bounded,
        })
        replacement = self.models_dev.git("rev-parse", "--short=12", "HEAD").strip()
        models = prices.build(self.models_dev.root, self.data)["providers"]["lab"]
        expected = [(None, 10, original), ("2026-12-08T00:00:00Z", 5, replacement),
                    ("2026-12-13T00:00:00Z", 10, replacement)]
        for model in ("bounded", "alias", "coincident", "ongoing"):
            with self.subTest(model=model):
                self.assertEqual([(p["start"], p["rates"]["input"], p["commit"])
                                  for p in models[model]["prices"]],
                                 expected[:2] if model == "ongoing" else expected)

    def test_expired_offer_reported_late_survives_removal_of_the_rule(self):
        path = "providers/lab/models/m.toml"
        self.models_dev.commit("2026-12-07T00:00:00Z", {path: V2_COST})
        self.models_dev.commit("2026-12-17T00:00:00Z", {path: V2_COST + """
[[cost.multipliers]]
when = { all = [
  { any = [{ date = { gt = "2026-12-02" } }, { date = { equals = "2026-12-02" }, utc_hours = { gte = "04:00" } }] },
  { any = [{ date = { lt = "2026-12-15" } }, { date = { equals = "2026-12-15" }, utc_hours = { lt = "21:59" } }] },
] }
factor = { text = 0.7 }
"""})
        self.models_dev.commit("2026-12-21T00:00:00Z", {path: V2_COST})
        self.assertEqual([(p["start"], p["rates"]["input"]) for p in self.model("lab", "m")["prices"]],
                         [(None, 5), ("2026-12-02T04:00:00Z", 3.5), ("2026-12-15T21:59:00Z", 5)])

    def test_precise_end_inclusive_day_and_standard_non_batch_override(self):
        cost_table = prices.tomllib.loads(V2_COST + """
[[cost.multipliers]]
when = { any = [{ date = { lt = "2027-01-04" } }, { date = { equals = "2027-01-04" }, utc_hours = { lt = "21:59" } }] }
factor = { text = 0.95 }
[[cost.text.input.overrides]]
when = { date = { gte = "2027-01-12" }, not = { batch = { equals = true } } }
cache = { write = 7 }
[[cost.text.output.overrides]]
when = { date = { lte = "2027-01-11" } }
price = 20
""")["cost"]

        def at(stamp):
            return prices.rates_from_v2_cost(cost_table, prices.parse_time(stamp))

        self.assertEqual(at("2027-01-04T21:58:59.999Z")["input"], 4.75)
        self.assertEqual(at("2027-01-04T21:59:00Z")["input"], 5)
        self.assertEqual(at("2027-01-04T22:00:00Z")["input"], 5)
        self.assertEqual(at("2027-01-11T23:59:59Z")["output"], 20)
        self.assertEqual(at("2027-01-12T00:00:00Z")["output"], 30)
        self.assertEqual(at("2027-01-12T00:00:00Z")["cache_write"], 7)

    def test_recurring_and_conditional_dates_are_reported_not_applied(self):
        self.models_dev.commit("2026-01-01T00:00:00Z", {"providers/lab/models/m.toml": V2_COST + """
[[cost.multipliers]]
when = { all = [{ utc_hours = { gte = "01:00" } }, { utc_hours = { lt = "15:00" } }] }
factor = 2
[[cost.text.output.overrides]]
when = { date = { lt = "2027-01-01" }, service_tier = { equals = "fast" } }
price = 99
"""})
        warnings = set()
        model = prices.build(self.models_dev.root, self.data, warnings)["providers"]["lab"]["m"]
        self.assertEqual(len(warnings), 2)
        self.assertTrue(all("lab/m" in w for w in warnings))
        self.assertTrue(any("utc_hours" in w for w in warnings))
        self.assertEqual([p["rates"]["output"] for p in model["prices"]], [30])

    def test_nested_overrides_merge_before_selecting_write_price(self):
        text = V2_COST.replace("explicit = { write = { \"5m\" = 6, \"1h\" = 10 } }",
                               "write = { \"5m\" = 6, \"1h\" = 10 }") + """
[[cost.text.input.overrides]]
when = { date = { gte = "2026-12-08" } }
cache = { write = { "1h" = 20 }, explicit = { write = 99 } }
[[cost.text.input.overrides]]
when = { context = { gt = 272000 } }
cache = { write = { "1h" = 40 }, explicit = { write = 100 } }
[[cost.text.input.overrides]]
when = { context = { gt = 300000 } }
cache = { write = { "5m" = 8 } }
[[cost.multipliers]]
when = { date = { gte = "2026-12-10" } }
factor = { text = { input = { cache = { write = { "5m" = 0.5, "1h" = 2 } } } } }
"""
        self.models_dev.commit("2026-12-01T00:00:00Z", {"providers/lab/models/m.toml": text})
        timeline = self.model("lab", "m")["prices"]
        self.assertEqual([p["start"] for p in timeline], [None, "2026-12-10T00:00:00Z"])
        for period, (short, long) in zip(timeline, [(6, 8), (3, 4)]):
            rates = period["rates"]
            self.assertEqual(rates["cacheWrite"], short)
            self.assertNotIn("cacheWrite", rates["tiers"][0])
            self.assertEqual(rates["tiers"][1]["cacheWrite"], long)

    def test_late_rule_changes_only_affected_prices_until_commit(self):
        folder = "providers/lab/models/"
        original = V2_COST.replace("price = 30", "price = 25").replace("price = 45", "price = 35")
        self.models_dev.commit("2026-12-01T00:00:00Z", {folder + name: original
                                                       for name in ("audio.toml", "input.toml")})
        dated = V2_COST + """
[[cost.multipliers]]
when = { date = { gte = "2026-12-08" } }
factor = { audio = 0.5 }
"""
        self.models_dev.commit("2026-12-15T00:00:00Z", {
            folder + "audio.toml": dated,
            folder + "input.toml": dated.replace("audio = 0.5", "text = { input = { price = 0.5 } }"),
        })
        models = prices.build(self.models_dev.root, self.data)["providers"]["lab"]
        self.assertEqual([p["start"] for p in models["audio"]["prices"]], [None, "2026-12-15T00:00:00Z"])
        inputs = models["input"]["prices"]
        self.assertEqual([p["start"] for p in inputs], [None, "2026-12-08T00:00:00Z", "2026-12-15T00:00:00Z"])
        self.assertEqual([(r["input"], r["output"], r["tiers"][0]["input"], r["tiers"][0]["output"])
                          for r in (p["rates"] for p in inputs)],
                         [(5, 25, 10, 35), (2.5, 25, 5, 35), (2.5, 30, 5, 45)])

    def test_late_standard_cache_prices_do_not_change_long_prompt_fallback(self):
        path = "providers/lab/models/m.toml"
        base = """schema = 2
[cost.text.input]
price = 5
[cost.text.output]
price = 30
"""
        long = """[[cost.text.input.overrides]]
when = { context = { gt = 200000 } }
price = 10
"""
        inherited = "providers/lab/models/inherited.toml"
        self.models_dev.commit("2026-12-01T00:00:00Z", {path: base + long, inherited: base + long})
        dated = """[[cost.text.input.overrides]]
when = { date = { gte = "2026-12-08" } }
cache = { read = 1, write = 6 }
"""
        self.models_dev.commit("2026-12-15T00:00:00Z", {
            path: base + dated + long + "cache = { read = 2, write = 12 }\n",
            inherited: base + dated.replace(", write = 6", "") + long.replace("10", "12"),
        })
        models = prices.build(self.models_dev.root, self.data)["providers"]["lab"]
        periods = models["m"]["prices"]
        self.assertEqual([p["start"] for p in periods], [None, "2026-12-08T00:00:00Z", "2026-12-15T00:00:00Z"])
        for period, short, large in zip(periods, [(5, 5), (1, 6), (1, 6)], [(10, 10), (10, 10), (2, 12)]):
            rates = period["rates"]
            for row, expected in ((rates, short), (rates | rates["tiers"][0], large)):
                self.assertEqual((row.get("cacheRead", row["input"]), row.get("cacheWrite", row["input"])),
                                 expected)
        self.assertNotIn("cacheWrite", periods[0]["rates"]["tiers"][0])
        # When the tier inherits the dated read, the write still uses tier input.
        self.assertEqual(models["inherited"]["prices"][1]["rates"], {
            "input": 5, "output": 30, "cacheRead": 1, "tiers": [{"above": 200000, "input": 10}],
        })

    def test_manual_window_only_corrects_matching_existing_multiplier(self):
        self.amend("manual.toml", """
            [[promotion]]
            provider = "lab"
            models = ["m", "other", "absent", "replaced"]
            listed_until = "2026-12-31T00:00:00Z"
            valid_from = "2026-12-21T04:00:00Z"
            valid_until = "2026-12-31T04:00:00Z"
            source = "https://example.com"
            """)
        folder = "providers/lab/models/"
        self.models_dev.commit("2026-12-01T00:00:00Z", {folder + name: V2_COST
                                                       for name in ("m.toml", "replaced.toml")})
        promo = V2_COST + """
[[cost.multipliers]]
when = { date = { lt = "2026-12-31" } }
factor = 0.5
"""
        self.models_dev.commit("2026-12-22T00:00:00Z", {
            folder + "m.toml": promo, folder + "replaced.toml": promo,
            folder + "other.toml": promo.replace("2026-12-31", "2027-01-01"),
        })
        self.models_dev.commit("2026-12-25T00:00:00Z", {folder + "replaced.toml": cost(9, 12)})
        models = prices.build(self.models_dev.root, self.data)["providers"]["lab"]
        self.assertNotIn("absent", models)
        self.assertEqual([p["start"] for p in models["other"]["prices"]], [None, "2027-01-01T00:00:00Z"])
        self.assertEqual([p["start"] for p in models["m"]["prices"]],
                         [None, "2026-12-21T04:00:00Z", "2026-12-31T04:00:00Z"])
        self.assertEqual([p["rates"]["input"] for p in models["replaced"]["prices"]], [5, 2.5, 9])
        self.assertEqual(models["m"]["prices"][1]["rates"]["tiers"][0]["cacheRead"], 0.5)

    def test_schema_migration_with_equal_rates_does_not_start_a_new_period(self):
        path = "providers/lab/models/m.toml"
        self.models_dev.commit("2026-01-01T00:00:00Z", {path: cost(5, 30, textwrap.dedent("""\
            cache_read = 0.5
            cache_write = 6
            [[cost.tiers]]
            tier = { type = "context", size = 272_000 }
            input = 10
            output = 45
            cache_read = 1
            """))})
        before = self.model("lab", "m")
        self.models_dev.commit("2026-02-01T00:00:00Z", {path: V2_COST})
        self.assertEqual(self.model("lab", "m"), before)

    def test_schema_2_without_usable_text_prices_records_null(self):
        for replacement in ('schema = 2\n[cost.image.output]\nprice = 30\n',
                            V2_COST.replace('unit = "token"', 'unit = "character"'),
                            'schema = 2\n[cost.text.input\n'):
            with self.subTest(replacement=replacement):
                path = "providers/lab/models/m.toml"
                self.models_dev.commit("2026-01-01T00:00:00Z", {path: cost(5, 30)})
                self.models_dev.commit("2026-02-01T00:00:00Z", {path: replacement})
                self.assertIsNone(self.model("lab", "m")["prices"][-1]["rates"])

    def test_build_reports_and_guards_price_losses_even_if_prices_return(self):
        paths = [f"providers/{provider}/models/m{index}.toml"
                 for provider in ("a", "b") for index in range(13)]
        self.models_dev.commit("2026-01-01T00:00:00Z", {path: cost(0, 0) for path in paths})
        args = ["build", "--models-dev", str(self.models_dev.root), "--data", str(self.data)]
        with redirect_stdout(StringIO()):
            self.assertEqual(prices.main(args), 0)
        output = self.data / "prices.json"
        before = output.read_bytes()
        self.models_dev.commit("2026-02-01T00:00:00Z", {path: 'schema = 2\n' for path in paths})
        commit = self.models_dev.git("rev-parse", "--short=12", "HEAD").strip()
        self.models_dev.commit("2026-03-01T00:00:00Z", {path: V2_COST for path in paths})
        with redirect_stdout(StringIO()) as stdout, redirect_stderr(StringIO()) as stderr:
            self.assertEqual(prices.main(args), 2)
        self.assertEqual(output.read_bytes(), before)
        self.assertIn("26 previously priced provider/model IDs lost rates", stdout.getvalue())
        self.assertIn(f"a / {commit}: 13", stdout.getvalue())
        self.assertIn(f"b / {commit}: 13", stdout.getvalue())
        self.assertIn("--allow-price-loss", stderr.getvalue())
        with redirect_stdout(StringIO()) as stdout:
            self.assertEqual(prices.main(args + ["--allow-price-loss"]), 0)
            self.assertEqual(prices.main(args + ["--check"]), 0)
        self.assertIn("0 previously priced provider/model IDs lost rates", stdout.getvalue())

    def test_tiers_and_free_listings_are_kept(self):
        self.models_dev.commit("2026-01-01T00:00:00Z", {
            "providers/lab/models/tiered.toml": cost(2, 10) + textwrap.dedent("""
                [[cost.tiers]]
                tier = { type = "context", size = 272_000 }
                input = 4
                output = 15
                """),
            "providers/reseller/models/free.toml": cost(0, 0),
            "providers/reseller/models/unpriced.toml": 'name = "no cost table"\n',
        })
        built = prices.build(self.models_dev.root, self.data)["providers"]
        self.assertEqual(built["lab"]["tiered"]["prices"][0]["rates"]["tiers"],
                         [{"above": 272000, "input": 4.0, "output": 15.0}])
        self.assertEqual(built["reseller"]["free"]["prices"][0]["rates"],
                         {"input": 0.0, "output": 0.0})
        self.assertNotIn("unpriced", built["reseller"])

    def test_extends_takes_the_extended_files_cost_and_follows_its_changes(self):
        lab = "providers/lab/models/m.toml"
        reseller = "providers/reseller/models/m.toml"
        self.models_dev.commit("2026-01-01T00:00:00Z", {lab: cost(1, 2), reseller: cost(0, 0)})
        self.models_dev.commit("2026-06-01T00:00:00Z",
                               {reseller: '[extends]\nfrom = "lab/m"\n'})
        self.models_dev.commit("2026-06-02T00:00:00Z", {lab: cost(3, 4)})
        model = self.model("reseller", "m")
        self.assertEqual([(interval["start"], interval["rates"]) for interval in model["prices"]], [
            (None, {"input": 0.0, "output": 0.0}),
            ("2026-06-01T00:00:00Z", {"input": 1.0, "output": 2.0}),
            ("2026-06-02T00:00:00Z", {"input": 3.0, "output": 4.0}),
        ])
        self.assertEqual(model["labEquivalent"], "lab/m")

    def test_extends_can_omit_the_cost(self):
        self.models_dev.commit("2026-01-01T00:00:00Z", {
            "providers/lab/models/m.toml": cost(1, 2),
            "providers/reseller/models/m.toml": '[extends]\nfrom = "lab/m"\nomit = ["cost"]\n',
        })
        self.assertNotIn("reseller", prices.build(self.models_dev.root, self.data)["providers"])

    def test_base_model_links_to_the_labs_own_entry(self):
        self.models_dev.commit("2026-01-01T00:00:00Z", {
            "providers/zai/models/glm-5.toml": cost(1, 2),
            "providers/cloud/models/glm-5.toml": 'base_model = "zhipuai/glm-5"\n' + cost(1, 2),
            "providers/openai/models/gpt-x.toml": 'base_model = "openai/gpt-x-sol"\n' + cost(5, 6),
            "providers/copilot/models/gpt-x-sol.toml": 'base_model = "openai/gpt-x-sol"\n' + cost(5, 6),
            "providers/nvidia/models/nvidia/own.toml": 'base_model = "nvidia/own"\n' + cost(1, 1),
        })
        built = prices.build(self.models_dev.root, self.data)["providers"]
        self.assertEqual(built["cloud"]["glm-5"]["labEquivalent"], "zai/glm-5")
        # The lab's own provider lists the lab model under another ID.
        self.assertEqual(built["copilot"]["gpt-x-sol"]["labEquivalent"], "openai/gpt-x")
        # A lab's own entry is not its own equivalent.
        self.assertNotIn("labEquivalent", built["nvidia"]["nvidia/own"])
        self.assertNotIn("labEquivalent", built["openai"]["gpt-x"])

    def test_alias_follows_its_target_until_it_has_its_own_price(self):
        self.models_dev.commit("2026-01-01T00:00:00Z",
                               {"providers/lab/models/m.toml": cost(1, 2)},
                               links={"providers/lab/models/alias.toml": "m.toml"})
        self.models_dev.commit("2026-02-01T00:00:00Z", {"providers/lab/models/m.toml": cost(3, 4)})
        self.assertEqual([(interval["start"], interval["rates"]["input"])
                          for interval in self.model("lab", "alias")["prices"]],
                         [(None, 1.0), ("2026-02-01T00:00:00Z", 3.0)])

    def test_retarget_file_transitions_and_comments_keep_prior_alias_periods(self):
        folder = "providers/lab/models/"
        alias = folder + "alias.toml"
        self.models_dev.commit("2026-01-01T00:00:00Z", {
            folder + "a.toml": cost(1, 2), folder + "b.toml": cost(3, 4),
            folder + "extended.toml": '[extends]\nfrom = "lab/alias"\n',
        }, links={alias: "a.toml"})
        self.models_dev.commit("2026-02-01T00:00:00Z", {folder + "a.toml": cost(2, 2)})
        self.models_dev.commit("2026-03-01T00:00:00Z", {}, links={alias: "b.toml"})
        (self.models_dev.root / alias).unlink()
        self.models_dev.commit("2026-04-01T00:00:00Z", {alias: cost(4, 4)})
        self.models_dev.commit("2026-05-01T00:00:00Z", {alias: "# comment\n" + cost(4, 4),
                                                        folder + "b.toml": cost(9, 9)})
        self.models_dev.commit("2026-06-01T00:00:00Z", {}, links={alias: "a.toml"})
        self.amend("manual.toml", """
            [[amendment]]
            provider = "lab"
            model = "a"
            valid_from = "2026-02-15T00:00:00Z"
            valid_until = "2026-05-15T00:00:00Z"
            input = 8
            output = 9
            source = "https://example.com"
            basis = "documented"
            """)
        built = prices.build(self.models_dev.root, self.data)["providers"]["lab"]
        self.assertEqual([(p["start"], p["rates"]["input"]) for p in built["alias"]["prices"]], [
            (None, 1), ("2026-02-01T00:00:00Z", 2), ("2026-02-15T00:00:00Z", 8),
            ("2026-03-01T00:00:00Z", 3), ("2026-04-01T00:00:00Z", 4), ("2026-06-01T00:00:00Z", 2)])
        self.assertEqual([p["rates"]["input"] for p in built["extended"]["prices"]], [1, 2, 3, 4, 2])

    def test_missing_targets_cycles_and_unpriced_labs(self):
        folder = "providers/lab/models/"
        alias = folder + "alias.toml"
        self.models_dev.commit("2026-01-01T00:00:00Z", {
            alias: cost(1, 2), folder + "empty.toml": 'name = "empty"',
            "providers/cloud/models/m.toml": 'base_model = "lab/empty"\n' + cost(2, 3),
        })
        self.models_dev.commit("2026-02-01T00:00:00Z", {}, links={alias: "later.toml"})
        self.models_dev.commit("2026-03-01T00:00:00Z", {folder + "later.toml": cost(5, 6)})
        self.models_dev.commit("2026-04-01T00:00:00Z", {}, links={folder + "later.toml": "alias.toml"})
        built = prices.build(self.models_dev.root, self.data)["providers"]
        self.assertEqual([p["rates"] and p["rates"]["input"] for p in built["lab"]["alias"]["prices"]],
                         [1, None, 5, None])
        self.assertNotIn("labEquivalent", built["cloud"]["m"])

    def test_initial_broken_links_retain_gaps_but_placeholders_allow_fallback(self):
        folder = "providers/lab/models/"
        self.models_dev.commit("2026-12-01T00:00:00Z", {
            folder + "target.toml": cost(1, 2), folder + "placeholder.toml": 'name = "pending"',
        }, links={folder + "missing.toml": "absent.toml", folder + "cycle.toml": "cycle.toml",
                  folder + "pending.toml": "placeholder.toml", folder + "broken.toml": "absent.toml"})
        self.models_dev.commit("2026-12-15T00:00:00Z", {folder + "placeholder.toml": cost(1, 2)},
                               links={folder + name: "target.toml" for name in ("missing.toml", "cycle.toml")})
        models = prices.build(self.models_dev.root, self.data)["providers"]["lab"]
        for model in ("missing", "cycle"):
            periods = models[model]["prices"]
            self.assertEqual([p["start"] for p in periods], [None, "2026-12-15T00:00:00Z"])
            self.assertIsNone(periods[0]["rates"])
            self.assertIn("commit", periods[0])
            self.assertEqual(periods[1]["rates"]["input"], 1)
        self.assertNotIn("broken", models)
        for model in ("pending", "placeholder"):
            self.assertEqual(len(models[model]["prices"]), 1)
            self.assertEqual(models[model]["prices"][0]["rates"]["input"], 1)

    def test_intermediate_alias_does_not_exist_before_its_creation(self):
        folder = "providers/lab/models/"
        self.models_dev.commit("2026-12-01T00:00:00Z", {
            folder + "outer.toml": cost(1, 2), folder + "target.toml": cost(10, 20),
        })
        self.models_dev.commit("2026-12-08T00:00:00Z", {}, links={folder + "outer.toml": "inner.toml"})
        self.models_dev.commit("2026-12-15T00:00:00Z", {}, links={folder + "inner.toml": "target.toml"})
        self.amend("manual.toml", """
            [[amendment]]
            provider = "lab"
            model = "target"
            valid_from = "2026-12-05T00:00:00Z"
            valid_until = "2026-12-12T00:00:00Z"
            input = 9
            output = 18
            basis = "documented"
            source = "https://example.com"
            """)
        models = prices.build(self.models_dev.root, self.data)["providers"]["lab"]
        self.assertEqual([(p["start"], p["rates"] and p["rates"]["input"]) for p in models["outer"]["prices"]],
                         [(None, 1), ("2026-12-08T00:00:00Z", None), ("2026-12-15T00:00:00Z", 10)])
        self.assertEqual(models["inner"], models["target"])
        table = prices.Table(prices.read_history(self.models_dev.root), [])
        at = prices.parse_time("2026-12-10T00:00:00Z")
        self.assertIsNone(table._recorded(("lab", "outer"), at, frozenset()))
        self.assertEqual(table._recorded(("lab", "inner"), at, frozenset()).rates["input"], 10)

    def test_alias_can_point_into_another_providers_folder(self):
        self.models_dev.commit("2026-01-01T00:00:00Z",
                               {"providers/china/models/m.toml": cost(1, 2)},
                               links={"providers/global/models/m.toml": "../../china/models/m.toml"})
        self.assertEqual(self.model("global", "m")["prices"][0]["rates"]["input"], 1.0)

    def test_open_ended_amendment_for_an_alias_compares_the_followed_price(self):
        self.models_dev.commit("2026-01-01T00:00:00Z",
                               {"providers/china/models/m.toml": cost(1, 2)},
                               links={"providers/global/models/m.toml": "../../china/models/m.toml"})
        self.amend("manual.toml", """
            [[amendment]]
            provider = "global"
            model = "m"
            valid_from = "2026-02-01T00:00:00Z"
            replaces = { input = 1.0, output = 2.0 }
            input = 1.1
            output = 2.2
            source = "https://example.com/global-pricing"
            basis = "documented"
            """)
        self.assertEqual([(interval["start"], interval["rates"]["input"])
                          for interval in self.model("global", "m")["prices"]],
                         [(None, 1.0), ("2026-02-01T00:00:00Z", 1.1)])

    def test_deleted_files_keep_their_history(self):
        path = "providers/lab/models/retired.toml"
        self.models_dev.commit("2026-01-01T00:00:00Z", {path: cost(1, 2)})
        self.models_dev.commit("2026-02-01T00:00:00Z", {path: None})
        self.assertEqual(self.model("lab", "retired")["prices"][0]["rates"]["input"], 1.0)

    def test_inferred_standard_rate_does_not_displace_observations_or_fill_gaps(self):
        self.check_first_dated_offer()

    def test_placeholder_does_not_block_first_dated_offer(self):
        self.models_dev.commit("2026-12-01T00:00:00Z", {
            f"providers/lab/models/{model}.toml": 'name = "pending"' for model in ("observed", "bounded", "plain")
        })
        self.check_first_dated_offer()

    def check_first_dated_offer(self):
        promo = V2_COST.replace("price = 5\n", "price = 10\n") + """
[[cost.multipliers]]
when = { date = { gte = "2026-12-08" } }
factor = 0.5
"""
        self.models_dev.commit("2026-12-15T00:00:00Z", {
            f"providers/lab/models/{model}.toml": promo for model in ("observed", "bounded", "plain")
        }, links={"providers/lab/models/alias.toml": "plain.toml"})
        self.amend("manual.toml", "".join(textwrap.dedent(f"""
            [[amendment]]
            provider = "lab"
            model = "{model}"
            valid_from = "2026-12-01T00:00:00Z"
            {condition}
            input = 2
            output = 3
            source = "https://example.com"
            basis = "firstObserved"
            """) for model, condition in [("observed", "until_listed = true"),
                                           ("bounded", 'valid_until = "2026-12-04T00:00:00Z"')]))
        models = prices.build(self.models_dev.root, self.data)["providers"]["lab"]

        def timeline(name):
            return [(p["start"], p["rates"] and p["rates"]["input"]) for p in models[name]["prices"]]

        effective = ("2026-12-08T00:00:00Z", 5)
        self.assertEqual(timeline("plain"), [(None, 10), effective])
        self.assertEqual(timeline("alias"), timeline("plain"))
        self.assertEqual(timeline("observed"), [(None, 2), effective])
        self.assertEqual(timeline("bounded"), [(None, 2), ("2026-12-04T00:00:00Z", None), effective])

    def test_late_offer_preserves_prior_price_gaps_and_broken_links(self):
        folder = "providers/lab/models/"
        self.models_dev.commit("2026-12-01T00:00:00Z", {folder + "gap.toml": cost(1, 2)},
                               links={folder + "broken.toml": "absent.toml"})
        self.models_dev.commit("2026-12-04T00:00:00Z", {folder + "gap.toml": 'name = "unpriced"'})
        (self.models_dev.root / folder / "broken.toml").unlink()
        promo = V2_COST + """
[[cost.multipliers]]
when = { date = { gte = "2026-12-08" } }
factor = 0.5
"""
        self.models_dev.commit("2026-12-15T00:00:00Z", {folder + "gap.toml": promo, folder + "broken.toml": promo})
        models = prices.build(self.models_dev.root, self.data)["providers"]["lab"]
        for model in ("gap", "broken"):
            periods = models[model]["prices"]
            self.assertIsNone(periods[-2]["rates"])
            self.assertEqual(periods[-1]["start"], "2026-12-15T00:00:00Z")

    def test_bounded_price_expires_even_if_a_listing_arrives_later(self):
        self.models_dev.commit("2026-03-01T00:00:00Z", {"providers/lab/models/later.toml": cost(5, 6)})
        self.amend("manual.toml", "".join(textwrap.dedent(f"""
            [[amendment]]
            provider = "lab"
            model = "{model}"
            valid_from = "2026-01-01T00:00:00Z"
            valid_until = "2026-02-01T00:00:00Z"
            input = 1
            output = 2
            source = "https://example.com"
            basis = "documented"
            """) for model in ("absent", "later")))
        lab = prices.build(self.models_dev.root, self.data)["providers"]["lab"]
        self.assertEqual(lab["absent"]["prices"][1], {
            "start": "2026-02-01T00:00:00Z", "rates": None,
            "basis": "documented", "source": "https://example.com"})
        self.assertEqual(lab["later"]["prices"][:2], lab["absent"]["prices"])
        self.assertEqual(lab["later"]["prices"][2]["start"], "2026-03-01T00:00:00Z")

    def test_dated_amendment_applies_for_its_period(self):
        self.models_dev.commit("2026-01-01T00:00:00Z", {"providers/openai/models/m.toml": cost(5, 30)})
        self.models_dev.commit("2026-08-25T04:37:24Z", {"providers/openai/models/m.toml": cost(4, 20)})
        self.amend("manual.toml", """
            [[amendment]]
            provider = "openai"
            model = "m"
            valid_from = "2026-08-21T00:00:00Z"
            valid_until = "2026-08-25T04:37:24Z"
            input = 4.0
            output = 20.0
            source = "https://example.com/announcement"
            basis = "documented"
            """)
        timeline = self.model("openai", "m")["prices"]
        self.assertEqual([(interval["start"], interval["rates"]["input"], interval.get("basis"))
                          for interval in timeline], [
            (None, 5.0, None),
            ("2026-08-21T00:00:00Z", 4.0, "documented"),
            ("2026-08-25T04:37:24Z", 4.0, None),
        ])
        self.assertEqual(timeline[1]["source"], "https://example.com/announcement")

    def test_open_ended_amendment_stops_when_models_dev_changes(self):
        path = "providers/lab/models/m.toml"
        self.models_dev.commit("2026-01-01T00:00:00Z", {path: cost(1, 2)})
        self.models_dev.commit("2026-03-01T00:00:00Z", {path: cost(7, 8)})
        self.models_dev.commit("2026-04-01T00:00:00Z", {path: cost(1, 2)})
        self.amend("manual.toml", """
            [[amendment]]
            provider = "lab"
            model = "m"
            valid_from = "2026-02-01T00:00:00Z"
            replaces = { input = 1.0, output = 2.0 }
            input = 1.5
            output = 2.5
            source = "https://example.com/page"
            basis = "documented"
            """)
        self.assertEqual([(interval["start"], interval["rates"]["input"])
                          for interval in self.model("lab", "m")["prices"]],
                         [(None, 1.0), ("2026-02-01T00:00:00Z", 1.5),
                          ("2026-03-01T00:00:00Z", 7.0), ("2026-04-01T00:00:00Z", 1.0)])

    def test_until_listed_amendment_adds_a_model_until_models_dev_lists_it(self):
        self.models_dev.commit("2026-03-01T00:00:00Z", {"providers/lab/models/new.toml": cost(2, 3)})
        self.amend("manual.toml", """
            [[amendment]]
            provider = "lab"
            model = "new"
            valid_from = "2026-01-15T00:00:00Z"
            until_listed = true
            input = 1.0
            output = 3.0
            source = "https://example.com/pricing"
            basis = "firstObserved"
            [[amendment]]
            provider = "lab"
            model = "unlisted"
            valid_from = "2026-01-15T00:00:00Z"
            until_listed = true
            input = 9.0
            output = 9.0
            source = "https://example.com/pricing"
            basis = "firstObserved"
            """)
        built = prices.build(self.models_dev.root, self.data)["providers"]["lab"]
        self.assertEqual([(interval["start"], interval["rates"]["input"])
                          for interval in built["new"]["prices"]],
                         [(None, 1.0), ("2026-03-01T00:00:00Z", 2.0)])
        self.assertEqual(built["unlisted"]["prices"][0]["rates"]["input"], 9.0)

    def test_until_listed_ignores_a_listing_without_a_price(self):
        path = "providers/lab/models/new.toml"
        self.models_dev.commit("2026-01-01T00:00:00Z", {path: 'name = "announced"\n'})
        self.models_dev.commit("2026-03-01T00:00:00Z", {path: cost(2, 3)})
        self.amend("manual.toml", """
            [[amendment]]
            provider = "lab"
            model = "new"
            valid_from = "2026-02-01T00:00:00Z"
            until_listed = true
            input = 1.0
            output = 3.0
            source = "https://example.com/pricing"
            basis = "firstObserved"
            """)
        self.assertEqual([(interval["start"], interval["rates"]["input"])
                          for interval in self.model("lab", "new")["prices"]],
                         [(None, 1.0), ("2026-03-01T00:00:00Z", 2.0)])

    def test_earlier_amendment_in_a_file_wins_and_unknown_files_come_last(self):
        self.models_dev.commit("2026-01-01T00:00:00Z", {"providers/lab/models/m.toml": cost(1, 2)})
        entry = """
            [[amendment]]
            provider = "lab"
            model = "m"
            valid_from = "{start}"
            valid_until = "2026-03-01T00:00:00Z"
            input = {rate}
            output = 2.0
            source = "https://example.com"
            basis = "documented"
            """
        self.amend("manual.toml", entry.format(start="2026-02-10T00:00:00Z", rate=3.0)
                   + entry.format(start="2026-02-01T00:00:00Z", rate=4.0))
        self.amend("other.toml", entry.format(start="2026-01-15T00:00:00Z", rate=9.0))
        self.assertEqual([(interval["start"], interval["rates"]["input"])
                          for interval in self.model("lab", "m")["prices"]], [
            (None, 1.0), ("2026-01-15T00:00:00Z", 9.0), ("2026-02-01T00:00:00Z", 4.0),
            ("2026-02-10T00:00:00Z", 3.0), ("2026-03-01T00:00:00Z", 1.0)])

    def test_manual_amendments_take_precedence_over_imported_ones(self):
        self.models_dev.commit("2026-01-01T00:00:00Z", {"providers/lab/models/m.toml": cost(1, 2)})
        imported = """
            [[amendment]]
            provider = "lab"
            model = "m"
            valid_from = "2026-02-01T00:00:00Z"
            valid_until = "2026-03-01T00:00:00Z"
            input = {rate}
            output = 2.0
            source = "https://example.com/{name}"
            basis = "documented"
            origin = "model-prices@abc:data/{name}"
            """
        self.amend("imported-model-prices.toml",
                   imported.format(rate=3.0, name="research_corrections.toml")
                   + imported.format(rate=4.0, name="corrections.toml"))
        self.assertEqual(self.model("lab", "m")["prices"][1]["rates"]["input"], 4.0)
        self.amend("manual.toml", imported.format(rate=5.0, name="x").replace(
            'origin = "model-prices@abc:data/x"', ""))
        self.assertEqual(self.model("lab", "m")["prices"][1]["rates"]["input"], 5.0)

    def test_invalid_amendments_are_rejected(self):
        self.models_dev.commit("2026-01-01T00:00:00Z", {"providers/lab/models/m.toml": cost(1, 2)})
        base = """
            [[amendment]]
            provider = "lab"
            model = "m"
            valid_from = "2026-02-01T00:00:00Z"
            input = 1.0
            output = 2.0
            basis = "documented"
            """
        cases = {
            "without an end or replaces": base + 'source = "https://example.com"\n',
            "without a source": base + 'valid_until = "2026-03-01T00:00:00Z"\n',
            "with an unknown basis": base.replace('"documented"', '"guessed"')
            + 'source = "x"\nvalid_until = "2026-03-01T00:00:00Z"\n',
            "ending before it starts": base + 'source = "x"\nvalid_until = "2026-01-01T00:00:00Z"\n',
        }
        for name, text in cases.items():
            with self.subTest(name):
                self.amend("manual.toml", text)
                with self.assertRaises(prices.PriceDataError):
                    prices.build(self.models_dev.root, self.data)

    def test_billing_modes_are_validated_and_copied(self):
        self.models_dev.commit("2026-01-01T00:00:00Z", {"providers/lab/models/m.toml": cost(1, 2)})
        (self.data / "billing-modes.toml").write_text(textwrap.dedent("""
            [[mode]]
            harness = "pi"
            provider = "openai-codex"
            price_provider = "openai"
            billing = "subscription"
            valid_until = "2026-06-01T00:00:00Z"
            source = "https://example.com"
            """))
        self.assertEqual(prices.build(self.models_dev.root, self.data)["billingModes"], [{
            "provider": "openai-codex", "billing": "subscription", "harness": "pi",
            "priceProvider": "openai", "validUntil": "2026-06-01T00:00:00Z",
            "source": "https://example.com",
        }])
        (self.data / "billing-modes.toml").write_text(
            '[[mode]]\nprovider = "x"\nbilling = "monthly"\nsource = "y"\n')
        with self.assertRaises(prices.PriceDataError):
            prices.build(self.models_dev.root, self.data)

    def test_serialized_table_is_deterministic_json(self):
        self.models_dev.commit("2026-01-01T00:00:00Z", {
            "providers/b/models/m.toml": cost(1, 2), "providers/a/models/m.toml": cost(1, 2)})
        first = prices.serialize(prices.build(self.models_dev.root, self.data))
        second = prices.serialize(prices.build(self.models_dev.root, self.data))
        self.assertEqual(first, second)
        self.assertEqual(list(json.loads(first)["providers"]), ["a", "b"])


class ImportTest(unittest.TestCase):
    def test_model_prices_files_convert_to_amendments_that_load(self):
        with tempfile.TemporaryDirectory() as directory:
            repository = Repository(Path(directory) / "model-prices")
            # Real entries from wakamex/model-prices, shortened.
            repository.commit("2026-10-10T00:00:00Z", {
                "data/corrections.toml": """
                    [[correction]]
                    provider = "openai"
                    model = "gpt-5.6-sol"
                    valid_from = "2026-08-21T00:00:00Z"
                    valid_until = "2026-08-25T04:37:24Z"
                    input = 4.0
                    output = 20.0
                    cache_read = 0.4
                    cache_write = 5.0
                    tiers = [{ above = 272000, input = 8.0, output = 30.0, cache_read = 0.8, cache_write = 10.0 }]
                    source = "https://openai.com/index/gpt-5-6/"
                    note = "OpenAI dropped the API pricing of GPT-5.6 Sol."

                    [[correction]]
                    provider = "deepseek"
                    model = "deepseek-v4-pro"
                    valid_from = "2026-08-16T16:00:00Z"
                    input = 0.87
                    output = 1.74
                    replaces = { input = 0.435, output = 0.87, cache_read = 0.003625 }
                    modes = { thinking = { output = 4.0 } }
                    source = "https://api-docs.deepseek.com/quick_start/pricing"
                    """,
                "data/research_corrections.toml": """
                    [[correction]]
                    provider = "google"
                    model = "gemini-4-carbon"
                    valid_from = "2026-12-01T00:00:00Z"
                    input = 4.0
                    output = 20.0
                    replaces = {}
                    source = "https://ai.google.dev/gemini-api/docs/pricing#gemini-4-carbon"
                    """,
                "data/observed.json": json.dumps({"providers": {"alibaba": {"qwen-mt-flash": [
                    {"rates": {"input": 0.16, "output": 0.49}, "valid_from": "2026-01-16T07:29:01Z",
                     "source": "https://web.archive.org/web/20260116072901/https://example.com"},
                    {"rates": {"input": 0.2, "output": 0.5}, "valid_from": "2026-04-01T00:00:00Z",
                     "source": "https://www.alibabacloud.com/help/en/model-studio/model-pricing"},
                ]}}}),
            })
            amendments, commit = prices.convert_model_prices(repository.root)
            output = Path(directory) / "imported-model-prices.toml"
            output.write_text(prices.write_amendments(amendments, "header"))
            loaded = prices.load_amendments(output)

        sol, deepseek, unlisted, first, second = loaded
        self.assertTrue(unlisted.until_listed)
        self.assertIsNone(unlisted.replaces)
        self.assertEqual((sol.provider, sol.model, sol.basis, sol.file),
                         ("openai", "gpt-5.6-sol", "documented", "corrections.toml"))
        self.assertEqual(sol.rates["tiers"], [{"above": 272000, "input": 8.0, "output": 30.0,
                                               "cache_read": 0.8, "cache_write": 10.0}])
        self.assertEqual(deepseek.replaces, {"input": 0.435, "output": 0.87, "cache_read": 0.003625})
        self.assertIsNone(deepseek.end)
        self.assertEqual((first.basis, first.file, first.end, first.until_listed),
                         ("firstObserved", "observed.json", second.start, False))
        self.assertTrue(second.until_listed)
        self.assertIn(f"model-prices@{commit[:12]}", amendments[0]["origin"])
        # Modes are not imported.
        self.assertNotIn("modes", amendments[1])


if __name__ == "__main__":
    unittest.main()
