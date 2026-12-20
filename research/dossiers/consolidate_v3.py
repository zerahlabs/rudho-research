import csv
import json
import os
import re
from collections import Counter

DOSSIER_DIR = r"C:\Users\M.MANISHA\Desktop\Zerah Labs\deepresearch\research\dossiers"
RESEARCH_DIR = r"C:\Users\M.MANISHA\Desktop\Zerah Labs\deepresearch\research"

VENDOR_FILES = [
    ("oral_grooming", "v3_vendors_oral_grooming.csv"),
    ("bath_home", "v3_vendors_bath_home.csv"),
    ("kitchen_gift", "v3_vendors_kitchen_gift.csv"),
]

VENDOR_COLS = [
    "family_id", "buyer_company", "buyer_country", "supplier_company", "supplier_country",
    "hs_code", "product_desc", "shipments_count", "observation_window", "monthly_import_rate",
    "observed_volume_qty", "observed_value_usd", "unit_price_usd", "source_aggregator",
    "source_url", "grade", "insight",
]

V3_SOURCE_FILES = [
    ("v3_vendors_oral", "v3_vendors_oral_grooming_sources.csv"),
    ("v3_vendors_bath", "v3_vendors_bath_home_sources.csv"),
    ("v3_vendors_kitchen", "v3_vendors_kitchen_gift_sources.csv"),
]

SOURCE_COLS = ["url", "domain", "title", "what_it_shows", "grade"]

COUNTRY_MAP = {
    "usa": "United States", "us": "United States", "u.s.": "United States",
    "u.s.a.": "United States", "united states of america": "United States",
    "uk": "United Kingdom", "u.k.": "United Kingdom",
    "uae": "United Arab Emirates", "ksa": "Saudi Arabia", "nz": "New Zealand",
    "eu-wide": "EU-Wide", "eu wide": "EU-Wide",
    "czech republic": "Czechia",
    "austria / germany": "Austria / Germany",
}

def norm_country(c):
    c = (c or "").strip()
    return COUNTRY_MAP.get(c.lower(), c)

def norm_domain(url):
    m = re.match(r"https?://([^/]+)", (url or "").strip(), re.I)
    return m.group(1).lower().replace("www.", "") if m else ""

def grade_rank(g):
    return {"A": 0, "B": 1, "C": 2, "D": 3}.get((g or "").strip().upper()[:1], 4)

def clean_val(v):
    s = (v or "").strip()
    if s.lower() in ("undisclosed", "n/a", "none", "rate unverified (window undisclosed)"):
        return ""
    return s

# 1. Consolidate & normalize V3 Vendor Flows
vendors_raw = []
for batch, fname in VENDOR_FILES:
    p = os.path.join(DOSSIER_DIR, fname)
    with open(p, "r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            d = {k: (row.get(k) or "").strip() for k in VENDOR_COLS}
            if not d["buyer_company"] or not d["family_id"]:
                continue
            d["buyer_country"] = norm_country(d["buyer_country"])
            d["batch"] = batch
            # Preserve exact monthly_import_rate text, plus derive booleans cleanly
            raw_rate = d["monthly_import_rate"]
            if raw_rate.lower().startswith("rate unverified"):
                d["monthly_import_rate"] = ""
                d["rate_note"] = raw_rate
            else:
                d["rate_note"] = ""
            d["observed_volume_qty"] = clean_val(d["observed_volume_qty"])
            d["observed_value_usd"] = clean_val(d["observed_value_usd"])
            d["unit_price_usd"] = clean_val(d["unit_price_usd"])
            # Flag key highlights for UI filtering
            d["has_bill_price"] = bool(d["observed_volume_qty"] or d["observed_value_usd"] or d["unit_price_usd"])
            d["has_monthly_rate"] = bool(d["monthly_import_rate"])
            d["sources_china"] = "china" in d["supplier_country"].lower()
            d["sources_india"] = "india" in d["supplier_country"].lower()
            vendors_raw.append(d)

vendors = sorted(
    vendors_raw,
    key=lambda x: (
        grade_rank(x["grade"]),
        0 if x["has_monthly_rate"] else 1,
        0 if x["has_bill_price"] else 1,
        x["family_id"],
        x["buyer_country"],
        x["buyer_company"].lower(),
    ),
)

with open(os.path.join(DOSSIER_DIR, "master_vendors.csv"), "w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, fieldnames=VENDOR_COLS + ["batch", "rate_note", "has_bill_price", "has_monthly_rate", "sources_china", "sources_india"])
    w.writeheader()
    w.writerows(vendors)

with open(os.path.join(DOSSIER_DIR, "master_vendors.json"), "w", encoding="utf-8") as f:
    json.dump(vendors, f, ensure_ascii=False, indent=1)

# 2. Merge V3 sources into existing master_sources.json / master_sources.csv
with open(os.path.join(DOSSIER_DIR, "master_sources.json"), "r", encoding="utf-8") as f:
    existing_sources = json.load(f)

sources_map = {}
for s in existing_sources:
    k = s["url"].rstrip("/").lower()
    sources_map[k] = s

v3_raw_src = 0
for origin, fname in V3_SOURCE_FILES:
    p = os.path.join(DOSSIER_DIR, fname)
    with open(p, "r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            url = (row.get("url") or "").strip()
            if not url:
                continue
            v3_raw_src += 1
            k = url.rstrip("/").lower()
            entry = {
                "url": url,
                "domain": (row.get("domain") or norm_domain(url)).strip(),
                "title": (row.get("title") or "").strip(),
                "what_it_shows": (row.get("what_it_shows") or "").strip(),
                "grade": (row.get("grade") or "").strip()[:1].upper(),
                "origin": origin,
            }
            if k not in sources_map:
                sources_map[k] = entry
            else:
                ex = sources_map[k]
                if grade_rank(entry["grade"]) < grade_rank(ex["grade"]):
                    ex["grade"] = entry["grade"]
                if not ex["title"] and entry["title"]:
                    ex["title"] = entry["title"]
                if not ex["what_it_shows"] and entry["what_it_shows"]:
                    ex["what_it_shows"] = entry["what_it_shows"]
                if origin not in ex["origin"]:
                    ex["origin"] += f",{origin}"

sources = sorted(sources_map.values(), key=lambda x: (grade_rank(x["grade"]), x["domain"], x["url"]))

with open(os.path.join(DOSSIER_DIR, "master_sources.csv"), "w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, fieldnames=SOURCE_COLS + ["origin"])
    w.writeheader()
    w.writerows(sources)

with open(os.path.join(DOSSIER_DIR, "master_sources.json"), "w", encoding="utf-8") as f:
    json.dump(sources, f, ensure_ascii=False, indent=1)

# 3. Update master_summary.json
with open(os.path.join(DOSSIER_DIR, "master_summary.json"), "r", encoding="utf-8") as f:
    summary = json.load(f)

summary.update({
    "vendors_total": len(vendors),
    "vendors_with_monthly_rate": sum(1 for v in vendors if v["has_monthly_rate"]),
    "vendors_with_bill_price": sum(1 for v in vendors if v["has_bill_price"]),
    "vendors_sourcing_china": sum(1 for v in vendors if v["sources_china"]),
    "vendors_sourcing_india": sum(1 for v in vendors if v["sources_india"]),
    "vendors_by_family": dict(Counter(v["family_id"] for v in vendors).most_common()),
    "vendors_by_grade": dict(Counter(v["grade"] or "?" for v in vendors)),
    "sources_v3_vendors_raw": v3_raw_src,
    "sources_combined_unique": len(sources),
    "sources_unique_domains": len({s["domain"].lower() for s in sources if s["domain"]}),
    "sources_by_grade": dict(Counter(s["grade"] or "?" for s in sources)),
})

with open(os.path.join(DOSSIER_DIR, "master_summary.json"), "w", encoding="utf-8") as f:
    json.dump(summary, f, ensure_ascii=False, indent=2)

print(f"master_vendors: {len(vendors)} rows | monthly_rate={summary['vendors_with_monthly_rate']} | bill_price={summary['vendors_with_bill_price']} | china={summary['vendors_sourcing_china']} | india={summary['vendors_sourcing_india']}")
print(f"by family: {summary['vendors_by_family']}")
print(f"master_sources updated: {len(sources)} unique URLs across {summary['sources_unique_domains']} domains")
