import csv
import json
import os
import re
from collections import Counter

DOSSIER_DIR = r"C:\Users\M.MANISHA\Desktop\Zerah Labs\deepresearch\research\dossiers"
RESEARCH_DIR = r"C:\Users\M.MANISHA\Desktop\Zerah Labs\deepresearch\research"

CONTACT_FILES = [
    ("north_america", "north_america_contacts.csv"),
    ("anglosphere", "anglosphere_contacts.csv"),
    ("gulf_indian_ocean", "gulf_indian_ocean_contacts.csv"),
    ("eu_core", "eu_core_contacts.csv"),
    ("apac_africa", "apac_africa_contacts.csv"),
    ("diaspora", "diaspora_contacts.csv"),
    ("v2_buyers_eu", "v2_buyers_eu.csv"),
    ("v2_buyers_gulf_apac", "v2_buyers_gulf_apac.csv"),
    ("v2_emerging", "v2_emerging_contacts.csv"),
]

PLATFORM_FILES = [
    ("north_america", "north_america_platforms.csv"),
    ("anglosphere", "anglosphere_platforms.csv"),
    ("gulf_indian_ocean", "gulf_indian_ocean_platforms.csv"),
    ("eu_core", "eu_core_platforms.csv"),
    ("apac_africa", "apac_africa_platforms.csv"),
    ("diaspora", "diaspora_platforms.csv"),
]

SOURCE_FILES = [
    ("north_america", "north_america_sources.csv"),
    ("anglosphere", "anglosphere_sources.csv"),
    ("gulf_indian_ocean", "gulf_indian_ocean_sources.csv"),
    ("eu_core", "eu_core_sources.csv"),
    ("apac_africa", "apac_africa_sources.csv"),
    ("diaspora", "diaspora_sources.csv"),
    ("v2_buyers_eu", "v2_buyers_eu_sources.csv"),
    ("v2_buyers_gulf_apac", "v2_buyers_gulf_apac_sources.csv"),
    ("v2_emerging", "v2_emerging_sources.csv"),
    ("v2_economics", "v2_economics_sources.csv"),
]

CONTACT_COLS = ["country","org_name","org_type","priority_tier","community_basis","city","email","phone","website","contact_page_url","direct_source_url","grade","notes"]
PLATFORM_COLS = ["country","category","name","url","what_it_is","notes","source_url","grade"]
SOURCE_COLS = ["url","domain","title","what_it_shows","grade"]

COUNTRY_MAP = {
    "usa": "United States", "us": "United States", "u.s.": "United States",
    "u.s.a.": "United States", "united states of america": "United States",
    "uk": "United Kingdom", "u.k.": "United Kingdom",
    "uae": "United Arab Emirates", "ksa": "Saudi Arabia", "nz": "New Zealand",
    "eu-wide": "EU-Wide", "eu wide": "EU-Wide",
    "czech republic": "Czechia",
}

def norm_country(c):
    c = (c or "").strip()
    return COUNTRY_MAP.get(c.lower(), c)

def norm_tier(t):
    t = (t or "").strip()
    if t.upper() in ("P0", "P1", "P3"):
        return t.upper()
    if t.lower() in ("none", "", "n/a", "mainstream", "p2"):
        return "none"
    return t

def norm_domain(url):
    m = re.match(r"https?://([^/]+)", (url or "").strip(), re.I)
    return m.group(1).lower().replace("www.", "") if m else ""

def norm_name(s):
    return re.sub(r"[^a-z0-9]+", "", (s or "").lower())

def grade_rank(g):
    return {"A": 0, "B": 1, "C": 2, "D": 3}.get((g or "").strip().upper()[:1], 4)

# 1. Contacts
contacts_raw = []
for origin, fname in CONTACT_FILES:
    p = os.path.join(DOSSIER_DIR, fname)
    with open(p, "r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            d = {k: (row.get(k) or "").strip() for k in CONTACT_COLS}
            d["country"] = norm_country(d["country"])
            d["priority_tier"] = norm_tier(d["priority_tier"])
            d["source_dossier"] = origin
            contacts_raw.append(d)

tier_rank = {"P0": 0, "P1": 1, "P3": 2, "none": 3}
contacts_map = {}
for c in contacts_raw:
    key = (c["country"].lower(), norm_name(c["org_name"]))
    if not key[1]:
        continue
    if key not in contacts_map:
        contacts_map[key] = c
    else:
        ex = contacts_map[key]
        for fld in ("email", "phone", "website", "contact_page_url", "city", "direct_source_url"):
            if not ex[fld] and c[fld]:
                ex[fld] = c[fld]
        if tier_rank.get(c["priority_tier"], 9) < tier_rank.get(ex["priority_tier"], 9):
            ex["priority_tier"] = c["priority_tier"]
            if c["community_basis"]:
                ex["community_basis"] = c["community_basis"]
        if grade_rank(c["grade"]) < grade_rank(ex["grade"]):
            ex["grade"] = c["grade"]
        if c["notes"] and c["notes"] not in ex["notes"]:
            ex["notes"] = (ex["notes"] + " | " + c["notes"]).strip(" |")
        if c["source_dossier"] not in ex["source_dossier"]:
            ex["source_dossier"] += "," + c["source_dossier"]

contacts = sorted(
    contacts_map.values(),
    key=lambda x: (tier_rank.get(x["priority_tier"], 9), x["country"], x["org_name"].lower())
)

# 2. Platforms
platforms_raw = []
for origin, fname in PLATFORM_FILES:
    p = os.path.join(DOSSIER_DIR, fname)
    with open(p, "r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            d = {k: (row.get(k) or "").strip() for k in PLATFORM_COLS}
            d["country"] = norm_country(d["country"])
            d["source_dossier"] = origin
            platforms_raw.append(d)

plat_map = {}
for p in platforms_raw:
    key = (p["country"].lower(), norm_name(p["name"]), p["category"].lower())
    if not key[1]:
        continue
    if key not in plat_map:
        plat_map[key] = p
    else:
        ex = plat_map[key]
        for fld in ("url", "what_it_is", "notes", "source_url"):
            if not ex[fld] and p[fld]:
                ex[fld] = p[fld]
        if grade_rank(p["grade"]) < grade_rank(ex["grade"]):
            ex["grade"] = p["grade"]

platforms = sorted(plat_map.values(), key=lambda x: (x["country"], x["category"], x["name"].lower()))

# 3. Sources
sources_map = {}
sm_path = os.path.join(RESEARCH_DIR, "sources_master.csv")
existing_count = 0
if os.path.exists(sm_path):
    with open(sm_path, "r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            url = (row.get("url") or row.get("URL") or "").strip()
            if not url:
                continue
            existing_count += 1
            sources_map[url.rstrip("/").lower()] = {
                "url": url,
                "domain": (row.get("domain") or norm_domain(url)).strip(),
                "title": (row.get("title") or "").strip(),
                "what_it_shows": (row.get("what_it_shows") or row.get("claim") or row.get("summary") or "").strip(),
                "grade": (row.get("grade") or row.get("confidence") or "").strip()[:1].upper(),
                "origin": "phase2_500_source",
            }

dossier_src_raw = 0
for origin, fname in SOURCE_FILES:
    p = os.path.join(DOSSIER_DIR, fname)
    with open(p, "r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            url = (row.get("url") or "").strip()
            if not url:
                continue
            dossier_src_raw += 1
            key = url.rstrip("/").lower()
            entry = {
                "url": url,
                "domain": (row.get("domain") or norm_domain(url)).strip(),
                "title": (row.get("title") or "").strip(),
                "what_it_shows": (row.get("what_it_shows") or "").strip(),
                "grade": (row.get("grade") or "").strip()[:1].upper(),
                "origin": origin,
            }
            if key not in sources_map:
                sources_map[key] = entry
            else:
                ex = sources_map[key]
                if grade_rank(entry["grade"]) < grade_rank(ex["grade"]):
                    ex["grade"] = entry["grade"]
                if not ex["title"] and entry["title"]:
                    ex["title"] = entry["title"]
                if not ex["what_it_shows"] and entry["what_it_shows"]:
                    ex["what_it_shows"] = entry["what_it_shows"]
                if origin not in ex["origin"]:
                    ex["origin"] += f",{origin}"

sources = sorted(sources_map.values(), key=lambda x: (grade_rank(x["grade"]), x["domain"], x["url"]))

# Write outputs
with open(os.path.join(DOSSIER_DIR, "master_contacts.csv"), "w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, fieldnames=CONTACT_COLS + ["source_dossier"])
    w.writeheader()
    w.writerows(contacts)
with open(os.path.join(DOSSIER_DIR, "master_contacts.json"), "w", encoding="utf-8") as f:
    json.dump(contacts, f, ensure_ascii=False, indent=1)

with open(os.path.join(DOSSIER_DIR, "master_platforms.csv"), "w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, fieldnames=PLATFORM_COLS + ["source_dossier"])
    w.writeheader()
    w.writerows(platforms)
with open(os.path.join(DOSSIER_DIR, "master_platforms.json"), "w", encoding="utf-8") as f:
    json.dump(platforms, f, ensure_ascii=False, indent=1)

with open(os.path.join(DOSSIER_DIR, "master_sources.csv"), "w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, fieldnames=SOURCE_COLS + ["origin"])
    w.writeheader()
    w.writerows(sources)
with open(os.path.join(DOSSIER_DIR, "master_sources.json"), "w", encoding="utf-8") as f:
    json.dump(sources, f, ensure_ascii=False, indent=1)

commercial_types = {"importer","distributor","wholesaler","retailer","eco_retail","ecommerce","marketplace","sourcing_agent"}
summary = {
    "contacts_raw": len(contacts_raw),
    "contacts_unique": len(contacts),
    "contacts_commercial": sum(1 for c in contacts if c["org_type"] in commercial_types),
    "contacts_with_email": sum(1 for c in contacts if c["email"]),
    "contacts_with_phone": sum(1 for c in contacts if c["phone"]),
    "contacts_with_email_or_phone": sum(1 for c in contacts if c["email"] or c["phone"]),
    "contacts_by_tier": dict(Counter(c["priority_tier"] for c in contacts)),
    "contacts_by_country": dict(Counter(c["country"] for c in contacts).most_common()),
    "contacts_by_type": dict(Counter(c["org_type"] for c in contacts).most_common()),
    "platforms_raw": len(platforms_raw),
    "platforms_unique": len(platforms),
    "platforms_by_category": dict(Counter(p["category"] for p in platforms).most_common()),
    "sources_phase2": existing_count,
    "sources_dossiers_raw": dossier_src_raw,
    "sources_combined_unique": len(sources),
    "sources_unique_domains": len({s["domain"].lower() for s in sources if s["domain"]}),
    "sources_by_grade": dict(Counter(s["grade"] or "?" for s in sources)),
}
with open(os.path.join(DOSSIER_DIR, "master_summary.json"), "w", encoding="utf-8") as f:
    json.dump(summary, f, ensure_ascii=False, indent=2)

print(json.dumps(summary, indent=2))
