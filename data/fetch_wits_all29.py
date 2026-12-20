import io
import json
import os
import time
from concurrent.futures import ThreadPoolExecutor
import pandas as pd
import requests

DATA_DIR = r"C:\Users\M.MANISHA\Desktop\Zerah Labs\deepresearch\data"
EXISTING_2025 = os.path.join(DATA_DIR, "wits_market_imports_2025.json")
EXISTING_ARE = os.path.join(DATA_DIR, "wits_uae_imports_2024.json")
OUT_PATH = os.path.join(DATA_DIR, "wits_all29_imports.json")

HS_CODES = [
    "961519", "960321", "741810", "960329", "4602", "140490", "560900",
    "630260", "630293", "630291", "481810", "481820", "481830", "481890",
    "560121", "960810", "491000", "120999", "4419", "961700", "732393",
]

ISO3_LIST = [
    "USA", "CAN", "GBR", "IRL", "AUS", "NZL",
    "ARE", "SAU", "QAT", "KWT", "OMN", "BHR", "MDV", "LKA",
    "DEU", "FRA", "NLD", "ITA", "ESP", "POL", "SWE", "DNK", "CHE",
    "JPN", "SGP", "MYS", "ZAF", "MUS", "KEN",
]

# Seed from existing verified caches
out = {}
if os.path.exists(EXISTING_2025):
    old = json.load(open(EXISTING_2025, encoding="utf-8-sig"))
    for hs, cmap in old.items():
        for iso3, rec in cmap.items():
            if isinstance(rec, dict) and "world_imports_kusd" in rec:
                rec_copy = dict(rec)
                rec_copy.setdefault("year", "2025")
                out.setdefault(hs, {})[iso3] = rec_copy

if os.path.exists(EXISTING_ARE):
    are = json.load(open(EXISTING_ARE, encoding="utf-8-sig"))
    for hs, ymap in are.items():
        if hs in HS_CODES and isinstance(ymap, dict):
            for yr in ("2025", "2024", "2023"):
                rec = ymap.get(yr, {})
                if isinstance(rec, dict) and "world_imports_kusd" in rec and "ARE" not in out.get(hs, {}):
                    rec_copy = dict(rec)
                    rec_copy["year"] = yr
                    out.setdefault(hs, {})["ARE"] = rec_copy
                    break

session = requests.Session()
session.headers.update({"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) ResearchBot/1.0"})

def fetch_pair(job):
    hs, iso3 = job
    for yr in ("2025", "2024", "2023"):
        url = f"https://wits.worldbank.org/trade/comtrade/en/country/{iso3}/year/{yr}/tradeflow/Imports/partner/ALL/product/{hs}"
        for attempt in range(2):
            try:
                r = session.get(url, timeout=35)
                if r.status_code != 200:
                    time.sleep(1)
                    continue
                tabs = pd.read_html(io.StringIO(r.text), flavor="lxml")
                if not tabs or tabs[0].shape[1] < 7 or len(tabs[0]) <= 1:
                    break  # try earlier year
                t = tabs[0].iloc[1:].copy()
                t.columns = ["reporter", "flow", "product", "desc", "year", "partner", "value_kusd", "qty", "qty_unit"][:t.shape[1]]
                t["value_kusd"] = pd.to_numeric(t["value_kusd"], errors="coerce")
                world = t[t["partner"] == "World"]
                if world.empty or pd.isna(world["value_kusd"].iloc[0]):
                    break
                wval = float(world["value_kusd"].iloc[0])
                if wval <= 0:
                    break
                partners = t[t["partner"] != "World"].dropna(subset=["value_kusd"]).sort_values("value_kusd", ascending=False)
                india = t[t["partner"] == "India"]
                ival = float(india["value_kusd"].iloc[0]) if len(india) and not pd.isna(india["value_kusd"].iloc[0]) else 0.0
                return hs, iso3, {
                    "year": yr,
                    "desc": str(t["desc"].iloc[0]),
                    "world_imports_kusd": wval,
                    "from_india_kusd": ival,
                    "india_share_pct": round(ival / wval * 100.0, 2) if wval else 0.0,
                    "top_sources": [
                        {
                            "country": str(p["partner"]),
                            "value_kusd": float(p["value_kusd"]),
                            "share_pct": round(float(p["value_kusd"]) / wval * 100.0, 2) if wval else 0.0,
                        }
                        for _, p in partners.head(8).iterrows()
                    ],
                }
            except Exception:
                time.sleep(1)
    return hs, iso3, None

jobs = [(hs, iso3) for hs in HS_CODES for iso3 in ISO3_LIST if iso3 not in out.get(hs, {})]
print(f"Cached cells: {sum(len(v) for v in out.values())} | Missing jobs to fetch: {len(jobs)}", flush=True)

ok_new = 0
with ThreadPoolExecutor(max_workers=10) as ex:
    for idx, (hs, iso3, rec) in enumerate(ex.map(fetch_pair, jobs), 1):
        if rec:
            out.setdefault(hs, {})[iso3] = rec
            ok_new += 1
        if idx % 40 == 0 or idx == len(jobs):
            print(f"  Progress {idx}/{len(jobs)} | New valid cells: {ok_new}", flush=True)

with open(OUT_PATH, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))

total_cells = sum(len(v) for v in out.values())
covered_countries = sorted({c for cmap in out.values() for c in cmap.keys()})
print(f"DONE: {total_cells} total WITS cells across {len(covered_countries)}/29 countries -> {OUT_PATH}")
