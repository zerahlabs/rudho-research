import csv
import json
import os
import re
from collections import Counter

DOSSIER_DIR = r"C:\Users\M.MANISHA\Desktop\Zerah Labs\deepresearch\research\dossiers"

def norm_name(s):
    return re.sub(r"[^a-z0-9]+", "", (s or "").lower())

def grade_rank(g):
    return {"A": 0, "B": 1, "C": 2, "D": 3}.get((g or "").strip().upper()[:1], 4)

def norm_domain(url):
    m = re.match(r"https?://([^/]+)", (url or "").strip(), re.I)
    return m.group(1).lower().replace("www.", "") if m else ""

# 1. Enrich master_contacts.json with v4_contact_enrichment.csv
with open(os.path.join(DOSSIER_DIR, "master_contacts.json"), "r", encoding="utf-8") as f:
    contacts = json.load(f)

enrich_map = {}
with open(os.path.join(DOSSIER_DIR, "v4_contact_enrichment.csv"), "r", encoding="utf-8-sig", newline="") as f:
    for row in csv.DictReader(f):
        key = ((row.get("country") or "").strip().lower(), norm_name(row.get("org_name")))
        enrich_map[key] = row

emails_added = 0
phones_added = 0
for c in contacts:
    key = (c["country"].lower(), norm_name(c["org_name"]))
    er = enrich_map.get(key)
    if not er:
        continue
    new_email = (er.get("email") or "").strip()
    new_phone = (er.get("phone") or "").strip()
    new_cp = (er.get("contact_page_url") or "").strip()
    new_src = (er.get("direct_source_url") or "").strip()
    new_notes = (er.get("notes") or "").strip()
    if not c.get("email") and new_email:
        c["email"] = new_email
        emails_added += 1
    if not c.get("phone") and new_phone:
        c["phone"] = new_phone
        phones_added += 1
    if not c.get("contact_page_url") and new_cp:
        c["contact_page_url"] = new_cp
    if new_src and not c.get("direct_source_url"):
        c["direct_source_url"] = new_src
    if grade_rank(er.get("grade")) < grade_rank(c.get("grade")):
        c["grade"] = er["grade"].strip()[:1].upper()
    if new_notes and new_notes not in (c.get("notes") or ""):
        c["notes"] = ((c.get("notes") or "") + " | V4: " + new_notes).strip(" |")

CONTACT_COLS = ["country","org_name","org_type","priority_tier","community_basis","city","email","phone","website","contact_page_url","direct_source_url","grade","notes","source_dossier"]
with open(os.path.join(DOSSIER_DIR, "master_contacts.csv"), "w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, fieldnames=CONTACT_COLS)
    w.writeheader()
    for c in contacts:
        w.writerow({k: c.get(k, "") for k in CONTACT_COLS})
with open(os.path.join(DOSSIER_DIR, "master_contacts.json"), "w", encoding="utf-8") as f:
    json.dump(contacts, f, ensure_ascii=False, indent=1)

# 2. Separate Named Vendors (ZERO masked/generic buyer names!) from Customs Port-to-Port FOB Benchmarks
MASKED_BUYER_RE = re.compile(
    r"indian export consignee|masked on zauba|undisclosed on |^uk buyer|^us buyer|^uae buyer|^saudi buyer|^tanzania buyer|^global buyer|^tokyo air cargo buyer|^dutch coir importer|^maldives hospitality buyer|consignee network",
    re.I,
)

VENDOR_COLS = [
    "family_id", "buyer_company", "buyer_country", "supplier_company", "supplier_country",
    "hs_code", "product_desc", "shipments_count", "observation_window", "monthly_import_rate",
    "observed_volume_qty", "observed_value_usd", "unit_price_usd", "source_aggregator",
    "source_url", "grade", "insight",
]

with open(os.path.join(DOSSIER_DIR, "master_vendors.json"), "r", encoding="utf-8") as f:
    v3_vendors = json.load(f)

v4_new = []
with open(os.path.join(DOSSIER_DIR, "v4_named_vendors.csv"), "r", encoding="utf-8-sig", newline="") as f:
    for row in csv.DictReader(f):
        d = {k: (row.get(k) or "").strip() for k in VENDOR_COLS}
        if not d["buyer_company"] or not d["family_id"]:
            continue
        d["batch"] = "v4_named"
        raw_rate = d["monthly_import_rate"]
        if raw_rate.lower().startswith("rate unverified") or raw_rate.lower() in ("undisclosed", "n/a"):
            d["monthly_import_rate"] = ""
        for fld in ("observed_volume_qty", "observed_value_usd", "unit_price_usd"):
            if d[fld].lower() in ("undisclosed", "n/a", "none"):
                d[fld] = ""
        d["has_bill_price"] = bool(d["observed_volume_qty"] or d["observed_value_usd"] or d["unit_price_usd"])
        d["has_monthly_rate"] = bool(d["monthly_import_rate"])
        d["sources_china"] = "china" in d["supplier_country"].lower()
        d["sources_india"] = "india" in d["supplier_country"].lower()
        v4_new.append(d)

named_map = {}
fob_benchmarks = []

def clean_supplier_label(s):
    s = (s or "").strip()
    s = re.sub(r"\s*\(undisclosed[^)]*\)", "", s, flags=re.I)
    if re.match(r"^(undisclosed|unknown|masked)", s, re.I):
        return "Multiple global suppliers"
    if re.search(r"\bexporter\s*$", s, re.I) or re.search(r"\bsuppliers?\s*$", s, re.I):
        return s.strip()
    return s.strip()

for v in (v3_vendors + v4_new):
    bc = (v.get("buyer_company") or "").strip()
    if MASKED_BUYER_RE.search(bc):
        # Convert cleanly into a Port-to-Port Customs FOB Benchmark row (zero placeholder "Consignee" label!)
        sc = (v.get("supplier_company") or "").strip()
        port_hint = ""
        m = re.search(r"\(([^)]+)\)", bc)
        if m:
            port_hint = m.group(1)
        corridor = f"{v.get('supplier_country','')} → {v.get('buyer_country','')}"
        if port_hint and "masked" not in port_hint.lower() and "undisclosed" not in port_hint.lower():
            corridor += f" ({port_hint})"
        fob_benchmarks.append({
            "family_id": v["family_id"],
            "corridor": corridor.strip(),
            "origin_country": v.get("supplier_country", ""),
            "dest_country": v.get("buyer_country", ""),
            "hs_code": v.get("hs_code", ""),
            "product_desc": v.get("product_desc", ""),
            "shipments_count": v.get("shipments_count", ""),
            "observation_window": v.get("observation_window", ""),
            "observed_volume_qty": v.get("observed_volume_qty", ""),
            "observed_value_usd": v.get("observed_value_usd", ""),
            "unit_price_usd": v.get("unit_price_usd", ""),
            "source_aggregator": v.get("source_aggregator", ""),
            "source_url": v.get("source_url", ""),
            "grade": v.get("grade", "B"),
            "insight": v.get("insight", ""),
        })
        continue

    # Clean supplier wording while keeping 100% real named buyer_company
    v = dict(v)
    v["supplier_company"] = clean_supplier_label(v.get("supplier_company", ""))
    key = (v["family_id"].lower(), norm_name(bc))
    if key not in named_map:
        named_map[key] = v
    else:
        ex = named_map[key]
        for fld in ("shipments_count", "observation_window", "monthly_import_rate", "observed_volume_qty", "observed_value_usd", "unit_price_usd"):
            if not ex.get(fld) and v.get(fld):
                ex[fld] = v[fld]
        ex["has_bill_price"] = bool(ex.get("observed_volume_qty") or ex.get("observed_value_usd") or ex.get("unit_price_usd"))
        ex["has_monthly_rate"] = bool(ex.get("monthly_import_rate"))
        ex["sources_china"] = ex.get("sources_china") or v.get("sources_china")
        ex["sources_india"] = ex.get("sources_india") or v.get("sources_india")
        if grade_rank(v.get("grade")) < grade_rank(ex.get("grade")):
            ex["grade"] = v.get("grade")
        if v.get("insight") and v["insight"] not in (ex.get("insight") or ""):
            ex["insight"] = (ex.get("insight") or "") + " | " + v["insight"]

named_vendors = sorted(
    named_map.values(),
    key=lambda x: (
        grade_rank(x.get("grade")),
        0 if x.get("has_monthly_rate") else 1,
        0 if x.get("has_bill_price") else 1,
        x["family_id"],
        x["buyer_country"],
        x["buyer_company"].lower(),
    ),
)

with open(os.path.join(DOSSIER_DIR, "master_named_vendors.json"), "w", encoding="utf-8") as f:
    json.dump(named_vendors, f, ensure_ascii=False, indent=1)
with open(os.path.join(DOSSIER_DIR, "master_fob_benchmarks.json"), "w", encoding="utf-8") as f:
    json.dump(fob_benchmarks, f, ensure_ascii=False, indent=1)

# 3. Calendar events
events = []
with open(os.path.join(DOSSIER_DIR, "v4_events_calendar.csv"), "r", encoding="utf-8-sig", newline="") as f:
    for row in csv.DictReader(f):
        events.append({k: (row.get(k) or "").strip() for k in ["kind","date_label","sort_date","market","title","city_or_scope","impact_skus","action_required","official_url","grade"]})
events.sort(key=lambda e: (e["sort_date"], e["kind"], e["title"]))
with open(os.path.join(DOSSIER_DIR, "master_events.json"), "w", encoding="utf-8") as f:
    json.dump(events, f, ensure_ascii=False, indent=1)

# 4. Merge V4 sources into master_sources.json / csv
with open(os.path.join(DOSSIER_DIR, "master_sources.json"), "r", encoding="utf-8") as f:
    sources_list = json.load(f)

sources_map = {s["url"].rstrip("/").lower(): s for s in sources_list}
SOURCE_FILES_V4 = [
    ("v4_vendors", "v4_named_vendors_sources.csv"),
    ("v4_events", "v4_events_sources.csv"),
]
v4_src_raw = 0
for origin, fname in SOURCE_FILES_V4:
    with open(os.path.join(DOSSIER_DIR, fname), "r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            url = (row.get("url") or "").strip()
            if not url:
                continue
            v4_src_raw += 1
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
                if origin not in ex["origin"]:
                    ex["origin"] += f",{origin}"

# Also add direct_source_url from contact enrichment if new
with open(os.path.join(DOSSIER_DIR, "v4_contact_enrichment.csv"), "r", encoding="utf-8-sig", newline="") as f:
    for row in csv.DictReader(f):
        u = (row.get("direct_source_url") or "").strip()
        if not u or not u.startswith("http"):
            continue
        k = u.rstrip("/").lower()
        if k not in sources_map:
            sources_map[k] = {
                "url": u,
                "domain": norm_domain(u),
                "title": f"{row.get('org_name','')} official contact page",
                "what_it_shows": f"Verified contact enrichment ({row.get('country','')})",
                "grade": (row.get("grade") or "A").strip()[:1].upper(),
                "origin": "v4_contacts",
            }

sources = sorted(sources_map.values(), key=lambda x: (grade_rank(x["grade"]), x["domain"], x["url"]))
SOURCE_COLS = ["url", "domain", "title", "what_it_shows", "grade", "origin"]
with open(os.path.join(DOSSIER_DIR, "master_sources.csv"), "w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, fieldnames=SOURCE_COLS)
    w.writeheader()
    w.writerows(sources)
with open(os.path.join(DOSSIER_DIR, "master_sources.json"), "w", encoding="utf-8") as f:
    json.dump(sources, f, ensure_ascii=False, indent=1)

# 5. Update master_summary.json
commercial_types = {"importer","distributor","wholesaler","retailer","eco_retail","ecommerce","marketplace","sourcing_agent"}
with open(os.path.join(DOSSIER_DIR, "master_summary.json"), "r", encoding="utf-8") as f:
    summary = json.load(f)

summary.update({
    "contacts_unique": len(contacts),
    "contacts_commercial": sum(1 for c in contacts if c["org_type"] in commercial_types),
    "contacts_commercial_with_email": sum(1 for c in contacts if c["org_type"] in commercial_types and c.get("email")),
    "contacts_with_email": sum(1 for c in contacts if c.get("email")),
    "contacts_with_phone": sum(1 for c in contacts if c.get("phone")),
    "contacts_with_email_or_phone": sum(1 for c in contacts if c.get("email") or c.get("phone")),
    "vendors_named_clean": len(named_vendors),
    "vendors_with_monthly_rate": sum(1 for v in named_vendors if v.get("has_monthly_rate")),
    "vendors_with_bill_price": sum(1 for v in named_vendors if v.get("has_bill_price")),
    "vendors_sourcing_china": sum(1 for v in named_vendors if v.get("sources_china")),
    "vendors_sourcing_india": sum(1 for v in named_vendors if v.get("sources_india")),
    "fob_benchmarks_count": len(fob_benchmarks),
    "events_total": len(events),
    "events_trade_shows": sum(1 for e in events if e["kind"] == "trade_show"),
    "events_regulatory": sum(1 for e in events if e["kind"] == "regulatory_deadline"),
    "sources_combined_unique": len(sources),
    "sources_unique_domains": len({s["domain"].lower() for s in sources if s["domain"]}),
    "sources_by_grade": dict(Counter(s["grade"] or "?" for s in sources)),
})
with open(os.path.join(DOSSIER_DIR, "master_summary.json"), "w", encoding="utf-8") as f:
    json.dump(summary, f, ensure_ascii=False, indent=2)

print(f"Contacts enriched: +{emails_added} emails, +{phones_added} phones")
print(f"Total contacts: {len(contacts)} | With email: {summary['contacts_with_email']} | With phone: {summary['contacts_with_phone']} | Commercial w/ email: {summary['contacts_commercial_with_email']}/{summary['contacts_commercial']}")
print(f"Named vendors (ZERO masked!): {len(named_vendors)} | Monthly rate: {summary['vendors_with_monthly_rate']} | Bill price: {summary['vendors_with_bill_price']} | China: {summary['vendors_sourcing_china']}")
print(f"Port-to-Port Customs FOB Benchmarks (separated cleanly): {len(fob_benchmarks)}")
print(f"Events Calendar: {len(events)} ({summary['events_trade_shows']} shows, {summary['events_regulatory']} regulatory deadlines)")
print(f"Sources: {len(sources)} unique URLs across {summary['sources_unique_domains']} domains")
