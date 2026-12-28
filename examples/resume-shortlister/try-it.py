"""Runs the shortlister's own scoring and ranking on 300 made-up people. No AI, no installs: python try-it.py"""
import random
import sys
import types
from pathlib import Path

sys.modules["anthropic"] = types.ModuleType("anthropic")  # the AI part isn't needed here
sys.path.insert(0, str(Path(__file__).parent / "app"))
sys.dont_write_bytecode = True
import shortlist

MUST = ["5+ years in sales", "Managed a team", "Uses a CRM", "Hit targets"]
NICE = ["Knows the industry", "Second language", "Degree"]
criteria = [{"name": n, "must_have": n in MUST} for n in MUST + NICE]


def person(name, levels):
    ratings = [{"criterion_number": i, "level": l, "evidence": ""} for i, l in enumerate(levels, 1)]
    return {"file": name, **shortlist.score({"ratings": ratings}, criteria)}


random.seed(1)
people = [person("The strongest", ["partial"] + ["strong"] * 6)]                    # nearly 5 years, great at the rest
people += [person(f"Just enough {i}", ["met"] * 4 + ["none"] * 3) for i in range(12)]  # every must-have, nothing more
people += [person(f"Weak {i}", random.choices(["none", "partial"], k=7)) for i in range(287)]
people.sort(key=shortlist.rank_key)

print(f"{len(people)} people. The shortlist:")
for i, p in enumerate(people[:10], 1):
    print(f"  {i:>2}. {p['file']:<16} {p['score']}/100")
best = max(people, key=lambda p: p["score"])
print(f"\nHighest score of all: {best['file']}, {best['score']}/100. Ranked number {people.index(best) + 1}.")
