import csv
import html
import json
import os
import re

ROOT = r"C:\Users\M.MANISHA\Desktop\Zerah Labs\deepresearch"
DOSSIER_DIR = os.path.join(ROOT, "research", "dossiers")
DATA_DIR = os.path.join(ROOT, "data")
OUT_HTML = os.path.join(ROOT, "RUDHO_Global_Export_Command_Center.html")

SLUGS = [
    ("north_america", "North America (US & Canada)"),
    ("anglosphere", "Anglosphere (UK, IE, AU, NZ)"),
    ("gulf_indian_ocean", "Gulf & Indian Ocean (8 Countries)"),
    ("eu_core", "EU Core & Switzerland (9 Countries)"),
    ("apac_africa", "APAC & Africa (6 Countries)"),
    ("diaspora", "Global Tamil & South Indian Diaspora"),
]

# Country quick-reference cards grounded strictly in our 6 dossier findings
COUNTRY_META = [
    {"country":"United States","region":"North America","dossier":"north_america","fta":"No FTA (GSP terminated); Sec. 301 10% + MFN; Interim BTA 17% proposed (Dec 2026)","vat":"State/local sales tax (0%–10%+); no federal VAT","deminimis":"$800 Sec. 321 globally suspended (EO 14324 / EO 14388)","alert":"50% Sec. 232 duty on copperware (HTS 7418/7419) — avoid copper tongue cleaners unless DDP","compliance":"Lacey Act Phase VII (ACE/LAWGS), FTC 'Rayon/Viscose from bamboo', CPSC, FDA food-contact, CA Prop 65, ISPM 15","epr":"OR & CO invoicing live; CA SB 54 regs live (fees 2027); WA/MN 2029","ports":"LA/Long Beach, Savannah, NY/NJ"},
    {"country":"Canada","region":"North America","dossier":"north_america","fta":"CEPA concluded 12 Dec 2026 (97.77% lines duty-free; 2027 target). Copperware 7418.10 currently Free under GPT","vat":"5% GST; 13%–15% HST (ON/Atlantic); PST in BC/SK/MB/QC","deminimis":"CAD $20 (non-CUSMA)","alert":"Strongly favored over US for copper tongue cleaners & towels near-term","compliance":"CFIA D-02-12 (bamboo/wood), D-98-08 (ISPM 15), CCPSA, EN/FR bilingual + Quebec Bill 96","epr":"ON 100% producer-funded Blue Box (1 Jan 2026); BC Recycle BC; QC ÉEQ","ports":"Vancouver, Prince Rupert, Montreal, Halifax"},
    {"country":"United Kingdom","region":"Anglosphere","dossier":"anglosphere","fta":"UK–India CETA in force 15 Jul 2026 (99% lines duty-free incl. HS 6302 towels 12%→0%)","vat":"20% VAT","deminimis":"£135 point-of-sale VAT (customs exemption slated to end by Oct 2028)","alert":"High-priority launch market: 0% CETA + deep P0/P1 diaspora network","compliance":"UKCA/OPSS, FSA bans bamboo-melamine composites, ISPM 15, textile fibre labelling","epr":"UK Packaging EPR + Plastic Packaging Tax (£228.82/t from 1 Apr 2026)","ports":"Felixstowe, Southampton, London Gateway (24–30 days from Chennai)"},
    {"country":"Ireland","region":"Anglosphere","dossier":"anglosphere","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification ~mid-2027); EU CET applies now","vat":"23% VAT","deminimis":"€150 duty exemption abolished 1 Jul 2026 (€3 flat-rate duty/item; IOSS for VAT)","alert":"Gateway to EU English-speaking market; requires EU Responsible Person","compliance":"EU GPSR, CE where applicable, FSAI food-contact (no bamboo-melamine), ISPM 15","epr":"Repak packaging EPR","ports":"Dublin (32–40 days from Chennai)"},
    {"country":"Australia","region":"Anglosphere","dossier":"anglosphere","fta":"AU–India ECTA: 100% of lines 0% duty from 1 Jan 2026 (with CoO)","vat":"10% GST","deminimis":"AUD 1,000 low-value GST rules","alert":"Strict DAFF/BICON biosecurity — park plantable seed calendars/balls without permits","compliance":"ACCC product safety, DAFF/BICON, ISPM 15, textile care/country-of-origin","epr":"APCO packaging framework","ports":"Sydney, Melbourne, Brisbane (22–30 days from Chennai)"},
    {"country":"New Zealand","region":"Anglosphere","dossier":"anglosphere","fta":"NZ–India FTA in force 20 Oct 2026 (100% duty-free Day 1 with RoO)","vat":"15% GST","deminimis":"NZD 1,000 low-value GST","alert":"Extreme MPI biosecurity on seeds/unprocessed wood — park seed SKUs","compliance":"MBIE product safety, MPI biosecurity, ISPM 15","epr":"NZ soft-plastic & container stewardship schemes","ports":"Auckland, Tauranga (30–40 days from Chennai)"},
    {"country":"United Arab Emirates","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta":"India–UAE CEPA (in force 1 May 2022): 0% on HS 6302 towels & HS 4419 wood/bamboo (e-CoO, 40% VA)","vat":"5% VAT","deminimis":"AED 1,000 CIF (Dubai Customs Notice 16/2026, 3 Aug 2026; 5% VAT applies)","alert":"Phase 2 SUP ban (1 Jan 2026) prohibits plastic cups, cutlery, plates, bowls, straws & bags <50µm","compliance":"MoIAT ECAS, pre-market Arabic labels, municipal food-contact checks","epr":"Local SUP bans across emirates","ports":"Jebel Ali (3–7 days from Nhava Sheva/Cochin)"},
    {"country":"Saudi Arabia","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta":"No bilateral FTA; GCC CET 5% CIF (transitioning to 12-digit HS)","vat":"15% VAT","deminimis":"SAR 1,000 (+SAR 15 fee, 15% VAT)","alert":"SFDA eCosma mandatory for personal care; SABER PCoC/SCoC for wooden tableware","compliance":"SABER/SASO, SFDA eCosma, Arabic labelling, G-Mark where applicable","epr":"National waste/packaging regulations evolving","ports":"Jeddah Islamic Port, Dammam (King Abdulaziz)"},
    {"country":"Qatar","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta":"GCC CET 5% CIF","vat":"0% VAT","deminimis":"Standard GCC commercial clearance","alert":"Zero VAT; strong Tamil/Kerala expat consumer base","compliance":"MOCI/QS conformity, Arabic labelling","epr":"Single-use plastic bag restrictions","ports":"Hamad Port (Doha)"},
    {"country":"Kuwait","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta":"GCC CET 5% CIF","vat":"0% VAT","deminimis":"Check courier clearance thresholds","alert":"KUCAS conformity required for regulated items","compliance":"PAI/KUCAS, Arabic labelling","epr":"Plastic bag reduction initiatives","ports":"Shuwaikh, Shuaiba"},
    {"country":"Oman","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta":"GCC CET 5% CIF","vat":"5% VAT","deminimis":"Check Oman Customs updates","alert":"Strong Indian/South Indian trade ties via Sohar & Salalah","compliance":"DGSM conformity, Arabic labelling","epr":"Single-use plastic bag ban phased","ports":"Sohar, Salalah"},
    {"country":"Bahrain","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta":"GCC CET 5% CIF","vat":"10% VAT","deminimis":"Check Bahrain Customs thresholds","alert":"Ramez Group regional HQ buyer access","compliance":"MOIC conformity, Arabic labelling","epr":"Single-use plastic bag bans","ports":"Khalifa bin Salman Port"},
    {"country":"Maldives","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta":"SAFTA preferential framework","vat":"8% GST (17% TGST on tourism sector)","deminimis":"Low-value import duties apply","alert":"Bans small plastic toiletries (50–200ml), straws, cutlery; up to 400% bag duties — massive resort demand for bamboo/eco kits","compliance":"Maldives FDA (MFDA) for personal care/food-contact","epr":"Strict single-use plastic import bans","ports":"Malé (1–3 days short-sea from Tuticorin)"},
    {"country":"Sri Lanka","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta":"India–Sri Lanka ISFTA (0%/preferential ex-negative list)","vat":"18% VAT","deminimis":"Strict import controls; verify current exemptions","alert":"1-day short-sea from Tuticorin; banned free LDPE bags (Nov 2025) & state-sector plastic bottles (May 2026)","compliance":"SLSI standards, free NPQS Advance Import Permit for wood/bamboo/seed paper","epr":"Plastic bag & bottle bans active","ports":"Colombo (1 day from Tuticorin)"},
    {"country":"Germany","region":"EU Core & CH","dossier":"eu_core","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); GSP graduated Ch 50–63 textiles (MFN applies)","vat":"19% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee 1 Nov 2026)","alert":"Largest EU eco-retail market (BioFach/Ambiente); B2B hub beats direct parcels","compliance":"GPSR (EU RP), PPWR (12 Aug 2026), EUDR (30 Dec 2026 large), LFGB food-contact, Reg. 1007/2011 (viscose/lyocell not bamboo)","epr":"LUCID / VerpackG mandatory before first sale","ports":"Hamburg, Bremerhaven"},
    {"country":"France","region":"EU Core & CH","dossier":"eu_core","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); MFN on Ch 50–63","vat":"20% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee)","alert":"Strict Triman logo & French-language labelling","compliance":"GPSR, PPWR, EUDR, French labelling, Reg. 1007/2011","epr":"SYDEREP / CITEO / Triman mandatory","ports":"Le Havre, Marseille"},
    {"country":"Netherlands","region":"EU Core & CH","dossier":"eu_core","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); MFN on Ch 50–63","vat":"21% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee)","alert":"Prime EU distribution/3PL gateway via Rotterdam","compliance":"GPSR, PPWR, EUDR, Reg. 1007/2011","epr":"Verpact packaging EPR","ports":"Rotterdam (main EU hub)"},
    {"country":"Italy","region":"EU Core & CH","dossier":"eu_core","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); MFN on Ch 50–63","vat":"22% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee)","alert":"Cosmoprof Bologna & NaturaSì eco-retail channel","compliance":"GPSR, PPWR, EUDR, Italian environmental labelling","epr":"CONAI packaging EPR","ports":"Genoa, La Spezia"},
    {"country":"Spain","region":"EU Core & CH","dossier":"eu_core","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); MFN on Ch 50–63","vat":"21% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee)","alert":"Strong zero-waste / Veritas retail network","compliance":"GPSR, PPWR, EUDR, Spanish labelling","epr":"MITECO / Ecoembes","ports":"Valencia, Barcelona"},
    {"country":"Poland","region":"EU Core & CH","dossier":"eu_core","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); MFN on Ch 50–63","vat":"23% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee)","alert":"Fast-growing Central EU market via Allegro & Hebe/Rossmann","compliance":"GPSR, PPWR, EUDR, Polish labelling","epr":"BDO registration mandatory","ports":"Gdansk"},
    {"country":"Sweden","region":"EU Core & CH","dossier":"eu_core","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); MFN on Ch 50–63","vat":"25% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee)","alert":"High eco-consumer willingness-to-pay","compliance":"GPSR, PPWR, EUDR, Swedish labelling","epr":"NPA (Naturvårdsverket) EPR","ports":"Gothenburg"},
    {"country":"Denmark","region":"EU Core & CH","dossier":"eu_core","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); MFN on Ch 50–63","vat":"25% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee)","alert":"Matas & Nordic eco channels","compliance":"GPSR, PPWR, EUDR, Danish labelling","epr":"DPA / VANA EPR","ports":"Copenhagen, Aarhus"},
    {"country":"Switzerland","region":"EU Core & CH","dossier":"eu_core","fta":"Industrial tariffs (Ch 25–97) abolished 1 Jan 2024; EFTA–India TEPA in force 1 Oct 2025","vat":"8.1% VAT","deminimis":"Low-value import VAT threshold CHF 62 (at 8.1%)","alert":"Duty-free industrial goods + low 8.1% VAT; strong Tamil community","compliance":"German/French/Italian labelling, Swiss product safety","epr":"VerpV packaging regs effective 1 Jan 2027","ports":"Inland via Rotterdam/Hamburg/Genoa"},
    {"country":"Japan","region":"APAC & Africa","dossier":"apac_africa","fta":"India–Japan CEPA: 0%/preferential rates on bamboo/wood kitchenware","vat":"10% JCT","deminimis":"Standard ¥10,000 rule (verify 2026 updates)","alert":"MHLW Food Sanitation Act mandatory for food-contact tableware; TIGS key show","compliance":"Finished bamboo/wood exempt from MAFF plant checks (ISPM 15 pallets still required); MHLW; CAA labelling","epr":"Containers & Packaging Recycling Law","ports":"Tokyo, Yokohama"},
    {"country":"Singapore","region":"APAC & Africa","dossier":"apac_africa","fta":"CECA / AITIGA (duty-free for most non-excise goods)","vat":"9% GST","deminimis":"S$400 OVR/LVG threshold","alert":"5–7 days from Chennai; Little India & P0 Tamil hub + regional re-export base","compliance":"SFA food-contact, CPSR where applicable","epr":"Resource Sustainability Act / packaging reporting","ports":"Singapore (5–7 days from Chennai)"},
    {"country":"Malaysia","region":"APAC & Africa","dossier":"apac_africa","fta":"MICECA / AITIGA preferential tariffs","vat":"5%–10% SST","deminimis":"MYR 500 LVG (10% tax)","alert":"5–8 days from Tuticorin; deep Tamil & Indian business community","compliance":"MAQIS plant quarantine, JAKIM halal if claimed","epr":"Malaysia Plastics Sustainability Roadmap","ports":"Port Klang (5–8 days from Tuticorin)"},
    {"country":"South Africa","region":"APAC & Africa","dossier":"apac_africa","fta":"No bilateral FTA (MFN 0%–45% — textiles up to 45%)","vat":"15% VAT","deminimis":"Standard SARS clearance","alert":"Active Tamil diaspora (Durban/KZN) & eco-retailers (Faithful to Nature, Wellness Warehouse)","compliance":"DALRRD plant quarantine, NRCS safety","epr":"Mandatory NEMWA EPR","ports":"Durban, Cape Town"},
    {"country":"Mauritius","region":"APAC & Africa","dossier":"apac_africa","fta":"India–Mauritius CECPA (preferential/0% tariff lines)","vat":"15% VAT","deminimis":"Standard MRA clearance","alert":"Strong P0 Tamil chambers + strict plastic-free mandate driving eco-SKU demand","compliance":"NPCS plant quarantine, MSB standards","epr":"National plastic-free bans","ports":"Port Louis"},
    {"country":"Kenya","region":"APAC & Africa","dossier":"apac_africa","fta":"No bilateral FTA (EAC CET up to 25%+, 3.5% IDF, 2% RDL)","vat":"16% VAT (cumulative)","deminimis":"Standard KRA clearance","alert":"Mandatory KEBS PVoC Certificate of Conformity before shipment","compliance":"KEBS PVoC CoC, KEPHIS plant quarantine (strict on seeds)","epr":"NEMA EPR / KEPRO","ports":"Mombasa"},
]

# Load JSON data
with open(os.path.join(DOSSIER_DIR, "master_contacts.json"), "r", encoding="utf-8") as f:
    contacts = json.load(f)
with open(os.path.join(DOSSIER_DIR, "master_platforms.json"), "r", encoding="utf-8") as f:
    platforms = json.load(f)
with open(os.path.join(DOSSIER_DIR, "master_sources.json"), "r", encoding="utf-8") as f:
    sources = json.load(f)
with open(os.path.join(DOSSIER_DIR, "master_summary.json"), "r", encoding="utf-8") as f:
    summary = json.load(f)
with open(os.path.join(DATA_DIR, "rudho_family_demand_summary.csv"), "r", encoding="utf-8-sig") as f:
    families = list(csv.DictReader(f))

# Load raw markdown dossiers for expandable reader inside the interface
dossiers_md = {}
for slug, label in SLUGS:
    p = os.path.join(DOSSIER_DIR, f"{slug}_findings.md")
    if os.path.exists(p):
        with open(p, "r", encoding="utf-8-sig") as f:
            dossiers_md[slug] = {"label": label, "text": f.read()}

# Safely escape JSON for embedding inside <script>
def safe_json(obj):
    return json.dumps(obj, ensure_ascii=False).replace("</", "<\\/")

page = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>RUDHO Global Export Intelligence Command Center — Dec 2026</title>
<style>
:root {{
  --bg: #f6f7f5;
  --surface: #ffffff;
  --surface-2: #f0f2ee;
  --text: #151c17;
  --muted: #56635b;
  --border: #d9dfd9;
  --accent: #1b5e3c;
  --accent-2: #0f766e;
  --accent-soft: #e6f2eb;
  --p0: #9a3412; --p0-bg: #ffedd5;
  --p1: #1e40af; --p1-bg: #dbeafe;
  --p3: #6b21a8; --p3-bg: #f3e8ff;
  --none: #374151; --none-bg: #e5e7eb;
  --go: #166534; --go-bg: #dcfce7;
  --caution: #854d0e; --caution-bg: #fef9c3;
  --park: #991b1b; --park-bg: #fee2e2;
  --shadow: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04);
  --radius: 10px;
}}
body.dark {{
  --bg: #0f1411;
  --surface: #171e1a;
  --surface-2: #1f2923;
  --text: #eaf0ec;
  --muted: #98a89f;
  --border: #2a3730;
  --accent: #34d399;
  --accent-2: #2dd4bf;
  --accent-soft: #132a20;
  --p0: #fdba74; --p0-bg: #431407;
  --p1: #93c5fd; --p1-bg: #172554;
  --p3: #d8b4fe; --p3-bg: #3b0764;
  --none: #d1d5db; --none-bg: #27272a;
  --go: #86efac; --go-bg: #052e16;
  --caution: #fde047; --caution-bg: #422006;
  --park: #fca5a5; --park-bg: #450a0a;
  --shadow: 0 2px 6px rgba(0,0,0,0.35);
}}
* {{ box-sizing: border-box; }}
body {{
  margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
  background: var(--bg); color: var(--text); line-height: 1.5; font-size: 14px;
}}
a {{ color: var(--accent); text-decoration: none; }}
a:hover {{ text-decoration: underline; }}
.topbar {{
  position: sticky; top: 0; z-index: 40;
  background: var(--surface); border-bottom: 1px solid var(--border);
  padding: 12px 20px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;
  box-shadow: var(--shadow);
}}
.brand {{ display: flex; align-items: center; gap: 12px; }}
.brand-badge {{
  background: var(--accent); color: #fff; font-weight: 800; font-size: 13px;
  padding: 6px 10px; border-radius: 8px; letter-spacing: 0.04em;
}}
body.dark .brand-badge {{ color: #052e16; }}
.brand h1 {{ margin: 0; font-size: 16px; font-weight: 700; }}
.brand .sub {{ font-size: 12px; color: var(--muted); }}
.nav-tabs {{ display: flex; flex-wrap: wrap; gap: 6px; }}
.tab-btn {{
  background: transparent; border: 1px solid transparent; color: var(--muted);
  padding: 7px 12px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 13px;
  transition: all 0.15s;
}}
.tab-btn:hover {{ background: var(--surface-2); color: var(--text); }}
.tab-btn.active {{ background: var(--accent-soft); color: var(--accent); border-color: var(--accent); }}
.btn {{
  background: var(--surface-2); border: 1px solid var(--border); color: var(--text);
  padding: 6px 11px; border-radius: 7px; cursor: pointer; font-size: 12px; font-weight: 600;
}}
.btn:hover {{ border-color: var(--accent); color: var(--accent); }}
.btn-primary {{ background: var(--accent); border-color: var(--accent); color: #fff; }}
body.dark .btn-primary {{ color: #052e16; }}
.container {{ max-width: 1460px; margin: 0 auto; padding: 20px; }}
.tab-panel {{ display: none; }}
.tab-panel.active {{ display: block; }}
.kpi-grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 12px; margin-bottom: 18px; }}
.kpi {{
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  padding: 14px 16px; box-shadow: var(--shadow);
}}
.kpi .label {{ font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); font-weight: 700; }}
.kpi .val {{ font-size: 26px; font-weight: 800; margin: 4px 0 2px; color: var(--text); }}
.kpi .hint {{ font-size: 11px; color: var(--muted); }}
.grid-2 {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(420px, 1fr)); gap: 16px; margin-bottom: 16px; }}
.card {{
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  padding: 16px 18px; box-shadow: var(--shadow); margin-bottom: 16px;
}}
.card h2 {{ margin: 0 0 10px; font-size: 15px; font-weight: 700; }}
.card h3 {{ margin: 12px 0 6px; font-size: 13px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }}
.toolbar {{
  display: flex; flex-wrap: wrap; gap: 8px; align-items: center;
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  padding: 12px; margin-bottom: 12px; box-shadow: var(--shadow);
}}
.toolbar input[type="text"], .toolbar select {{
  background: var(--surface-2); border: 1px solid var(--border); color: var(--text);
  padding: 7px 10px; border-radius: 7px; font-size: 13px; min-width: 140px;
}}
.toolbar input[type="text"] {{ flex: 1; min-width: 220px; }}
.table-wrap {{
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  overflow: auto; max-height: 68vh; box-shadow: var(--shadow);
}}
table {{ width: 100%; border-collapse: collapse; font-size: 12.5px; }}
th {{
  position: sticky; top: 0; background: var(--surface-2); color: var(--text);
  text-align: left; padding: 9px 10px; border-bottom: 2px solid var(--border);
  font-weight: 700; white-space: nowrap; z-index: 2;
}}
td {{ padding: 8px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }}
tr:hover td {{ background: var(--surface-2); }}
.badge {{
  display: inline-block; padding: 2px 7px; border-radius: 999px;
  font-size: 11px; font-weight: 700; white-space: nowrap;
}}
.b-P0 {{ background: var(--p0-bg); color: var(--p0); }}
.b-P1 {{ background: var(--p1-bg); color: var(--p1); }}
.b-P3 {{ background: var(--p3-bg); color: var(--p3); }}
.b-none {{ background: var(--none-bg); color: var(--none); }}
.b-go {{ background: var(--go-bg); color: var(--go); }}
.b-caution {{ background: var(--caution-bg); color: var(--caution); }}
.b-park {{ background: var(--park-bg); color: var(--park); }}
.b-grade {{ background: var(--accent-soft); color: var(--accent); }}
.copy-btn {{
  background: var(--surface-2); border: 1px solid var(--border); color: var(--text);
  border-radius: 5px; padding: 1px 5px; font-size: 10px; cursor: pointer; margin-left: 4px;
}}
.copy-btn:hover {{ border-color: var(--accent); color: var(--accent); }}
.bar-row {{ display: flex; align-items: center; gap: 10px; margin-bottom: 7px; font-size: 12px; }}
.bar-lbl {{ width: 150px; flex-shrink: 0; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }}
.bar-track {{ flex: 1; background: var(--surface-2); height: 14px; border-radius: 4px; overflow: hidden; }}
.bar-fill {{ height: 100%; background: var(--accent); border-radius: 4px; }}
.bar-val {{ width: 42px; text-align: right; font-weight: 700; }}
.country-grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 12px; }}
.country-card {{
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  padding: 14px 16px; box-shadow: var(--shadow); display: flex; flex-direction: column; gap: 6px;
}}
.country-card .head {{ display: flex; justify-content: space-between; align-items: center; }}
.country-card .name {{ font-size: 15px; font-weight: 800; }}
.country-card .reg {{ font-size: 11px; color: var(--muted); }}
.country-card .kv {{ font-size: 12px; }}
.country-card .kv b {{ color: var(--text); }}
.country-card .alert-box {{
  background: var(--caution-bg); color: var(--caution); padding: 6px 8px;
  border-radius: 6px; font-size: 11.5px; font-weight: 600;
}}
.country-card .actions {{ display: flex; gap: 6px; margin-top: auto; padding-top: 6px; flex-wrap: wrap; }}
.family-grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 12px; }}
.md-box {{
  white-space: pre-wrap; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px; background: var(--surface-2); padding: 14px; border-radius: 8px;
  max-height: 60vh; overflow: auto; border: 1px solid var(--border);
}}
.pagination {{ display: flex; align-items: center; gap: 8px; margin-top: 10px; font-size: 12px; color: var(--muted); }}
.pill-note {{ font-size: 12px; color: var(--muted); margin-bottom: 10px; }}
@media (max-width: 768px) {{
  .grid-2 {{ grid-template-columns: 1fr; }}
  .country-grid, .family-grid {{ grid-template-columns: 1fr; }}
}}
</style>
</head>
<body>
<header class="topbar">
  <div class="brand">
    <div class="brand-badge">RUDHO</div>
    <div>
      <h1>Global Export Intelligence Command Center</h1>
      <div class="sub">Salem, Tamil Nadu · 29 Countries + India · Verified Dec 2026 · Factual &amp; Sourced Only</div>
    </div>
  </div>
  <nav class="nav-tabs" id="navTabs">
    <button class="tab-btn active" data-tab="overview">Overview</button>
    <button class="tab-btn" data-tab="contacts">Contacts (391)</button>
    <button class="tab-btn" data-tab="countries">Country Playbooks (29)</button>
    <button class="tab-btn" data-tab="platforms">Marketplaces &amp; Retail (256)</button>
    <button class="tab-btn" data-tab="families">14 Product Families</button>
    <button class="tab-btn" data-tab="sources">Sources (980)</button>
    <button class="tab-btn" data-tab="dossiers">Full Dossier Reader</button>
    <button class="btn" id="themeBtn" title="Toggle Dark/Light">Theme</button>
  </nav>
</header>

<main class="container">
  <!-- OVERVIEW -->
  <section id="tab-overview" class="tab-panel active">
    <div class="kpi-grid" id="kpiGrid"></div>
    <div class="grid-2">
      <div class="card">
        <h2>Contacts by Priority Tier (Tamil-first Strategy)</h2>
        <div id="chartTiers"></div>
        <p class="pill-note"><b>P0</b> = Explicitly Tamil (Sangams, Tamil chambers, TN-origin) · <b>P1</b> = South Indian (Kerala/Telugu/Kannada/South Indian) · <b>P3</b> = Indian / bilateral chambers · <b>none</b> = Mainstream eco/retail/importers.</p>
      </div>
      <div class="card">
        <h2>Top Countries by Verified Organisations</h2>
        <div id="chartCountries"></div>
      </div>
    </div>
    <div class="grid-2">
      <div class="card">
        <h2>Platforms &amp; Channels by Category (256)</h2>
        <div id="chartPlatforms"></div>
      </div>
      <div class="card">
        <h2>Evidence Register by Source Grade (980 Unique URLs)</h2>
        <div id="chartGrades"></div>
        <p class="pill-note">Combined across Phase 2 (507 sources) + all 6 market &amp; diaspora dossiers (520 rows → 980 unique URLs across <b>619 domains</b>). Grade <b>A</b> = official primary regulator, treaty, customs, or org's own site.</p>
      </div>
    </div>
    <div class="card">
      <h2>Strategic 2026 Headlines for RUDHO Exporters</h2>
      <div class="grid-2" style="margin-bottom:0">
        <div>
          <h3>0% Duty &amp; Fast-Track Markets (Lead Now)</h3>
          <ul>
            <li><b>United Kingdom (UK–India CETA, EIF 15 Jul 2026):</b> 99% of lines duty-free incl. HS 6302 towels (12%→0%); 24–30 days from Chennai.</li>
            <li><b>Australia (ECTA):</b> 100% of lines hit 0% on 1 Jan 2026. Park plantable seed SKUs due to BICON biosecurity.</li>
            <li><b>New Zealand (NZ–India FTA, EIF 20 Oct 2026):</b> 100% duty-free Day 1 (RoO); park seeds (MPI).</li>
            <li><b>Canada (CEPA concluded 12 Dec 2026):</b> 97.77% tariff lines eliminated (target 2027). Copperware 7418.10 currently <b>Free under GPT</b>.</li>
            <li><b>UAE (CEPA) &amp; Sri Lanka (ISFTA):</b> 0% on core lines; UAE Phase 2 SUP ban (1 Jan 2026) and Sri Lanka bag/bottle bans create urgent plastic-free pull; Malé 1–3 days &amp; Colombo 1 day from Tuticorin.</li>
            <li><b>Switzerland:</b> Industrial tariffs (Ch 25–97) abolished 1 Jan 2024; 8.1% VAT; EFTA–India TEPA in force 1 Oct 2025.</li>
          </ul>
        </div>
        <div>
          <h3>Key Blockers &amp; 2026 Rule Changes (Avoid Surprises)</h3>
          <ul>
            <li><b>US Copperware Blocker:</b> Proclamation 11021 imposes <b>50% Section 232 duty</b> on full customs value of HTS 7418/7419 copperware, plus base MFN + 10% Sec. 301.</li>
            <li><b>US &amp; EU De Minimis Ended:</b> US $800 Sec. 321 globally suspended (EO 14324/14388); EU €150 duty exemption abolished 1 Jul 2026 (€3/item + €2 fee). B2B pallet/hub shipping beats direct D2C parcels.</li>
            <li><b>EU–India FTA (Signed 16 Dec 2026):</b> Pending ratification (~mid-2027); currently GSP graduated Ch 50–63 textiles pay MFN.</li>
            <li><b>Plantable Seed SKUs:</b> Strict phytosanitary permits/bans across AU, NZ, JP, SG, MY, ZA, MU, KE, LK, CA — hold seeds out of trial shipments.</li>
            <li><b>Bamboo Textile Claims:</b> US FTC &amp; EU Reg. 1007/2011 require labelling regenerated bamboo yarn as <i>viscose / rayon / lyocell made from bamboo</i>.</li>
          </ul>
        </div>
      </div>
    </div>
    <div class="card">
      <h2>Companion Deep Reports in This Workspace</h2>
      <p style="margin:0">
        <a href="RUDHO_Export_Demand_Evidence_Report.html" target="_blank"><b>RUDHO_Export_Demand_Evidence_Report.html</b></a> (Phase 1: SKU/HS audit, 137-cell heatmap, WITS data) ·
        <a href="Gemini_Deep_Research_and_RUDHO_500_Source_Report.html" target="_blank"><b>Gemini_Deep_Research_and_RUDHO_500_Source_Report.html</b></a> (Phase 2: 507-source audit &amp; contradiction register) ·
        <a href="research/dossiers/master_contacts.csv" target="_blank">master_contacts.csv</a> ·
        <a href="research/dossiers/master_platforms.csv" target="_blank">master_platforms.csv</a> ·
        <a href="research/dossiers/master_sources.csv" target="_blank">master_sources.csv</a>
      </p>
    </div>
  </section>

  <!-- CONTACTS -->
  <section id="tab-contacts" class="tab-panel">
    <div class="toolbar">
      <input type="text" id="cSearch" placeholder="Search org name, city, email, community basis, notes...">
      <select id="cCountry"><option value="">All Countries</option></select>
      <select id="cTier">
        <option value="">All Tiers</option>
        <option value="P0">P0 — Tamil</option>
        <option value="P1">P1 — South Indian</option>
        <option value="P3">P3 — Indian / Bilateral</option>
        <option value="none">Mainstream (none)</option>
      </select>
      <select id="cType"><option value="">All Org Types</option></select>
      <select id="cHasContact">
        <option value="">Any Contact Info</option>
        <option value="email">Has Email</option>
        <option value="phone">Has Phone</option>
        <option value="either">Has Email or Phone</option>
      </select>
      <button class="btn btn-primary" id="exportContactsBtn">Export Filtered CSV</button>
    </div>
    <div class="pill-note" id="cCount"></div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Tier</th><th>Country</th><th>Organisation</th><th>Type</th><th>City</th>
            <th>Email / Phone</th><th>Website / Source</th><th>Community Basis &amp; Notes</th><th>Grade</th>
          </tr>
        </thead>
        <tbody id="cBody"></tbody>
      </table>
    </div>
  </section>

  <!-- COUNTRY PLAYBOOKS -->
  <section id="tab-countries" class="tab-panel">
    <div class="toolbar">
      <input type="text" id="coSearch" placeholder="Filter countries by name, FTA, VAT, EPR, port, rule...">
      <select id="coRegion">
        <option value="">All Regions (29)</option>
        <option value="North America">North America (2)</option>
        <option value="Anglosphere">Anglosphere (4)</option>
        <option value="Gulf & Indian Ocean">Gulf & Indian Ocean (8)</option>
        <option value="EU Core & CH">EU Core & CH (9)</option>
        <option value="APAC & Africa">APAC & Africa (6)</option>
      </select>
    </div>
    <div class="country-grid" id="coGrid"></div>
  </section>

  <!-- PLATFORMS -->
  <section id="tab-platforms" class="tab-panel">
    <div class="toolbar">
      <input type="text" id="pSearch" placeholder="Search marketplace, eco chain, trade show, notes...">
      <select id="pCountry"><option value="">All Countries</option></select>
      <select id="pCat"><option value="">All Categories</option></select>
      <button class="btn btn-primary" id="exportPlatformsBtn">Export Filtered CSV</button>
    </div>
    <div class="pill-note" id="pCount"></div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr><th>Country</th><th>Category</th><th>Name</th><th>What It Is</th><th>Notes</th><th>Source</th><th>Grade</th></tr>
        </thead>
        <tbody id="pBody"></tbody>
      </table>
    </div>
  </section>

  <!-- 14 PRODUCT FAMILIES -->
  <section id="tab-families" class="tab-panel">
    <p class="pill-note">Grounded in <code>data/rudho_family_demand_summary.csv</code> (India 2025 exports, WITS market shares, and evidence-backed GO / CAUTION / PARK verdicts). Note: verify copper tongue cleaner US note (50% Sec. 232 duty on HTS 7418/7419) and Phase 2 claim corrections in the companion reports.</p>
    <div class="family-grid" id="famGrid"></div>
  </section>

  <!-- SOURCES -->
  <section id="tab-sources" class="tab-panel">
    <div class="toolbar">
      <input type="text" id="sSearch" placeholder="Search URL, domain, title, claim...">
      <select id="sGrade">
        <option value="">All Grades</option>
        <option value="A">Grade A (Official Primary)</option>
        <option value="B">Grade B (Reputable Secondary)</option>
        <option value="C">Grade C (Consultancy / Snippet)</option>
        <option value="D">Grade D (Weak)</option>
      </select>
      <select id="sOrigin">
        <option value="">All Origins</option>
        <option value="phase2_500_source">Phase 2 (507-source run)</option>
        <option value="north_america">north_america</option>
        <option value="anglosphere">anglosphere</option>
        <option value="gulf_indian_ocean">gulf_indian_ocean</option>
        <option value="eu_core">eu_core</option>
        <option value="apac_africa">apac_africa</option>
        <option value="diaspora">diaspora</option>
      </select>
    </div>
    <div class="pill-note" id="sCount"></div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr><th>Grade</th><th>Domain</th><th>Title / What It Shows</th><th>URL</th><th>Origin</th></tr>
        </thead>
        <tbody id="sBody"></tbody>
      </table>
    </div>
    <div class="pagination" id="sPager"></div>
  </section>

  <!-- FULL DOSSIER READER -->
  <section id="tab-dossiers" class="tab-panel">
    <div class="toolbar">
      <select id="dSelect"></select>
      <span class="pill-note" style="margin:0">Full verbatim markdown notes compiled by each research agent (with inline URLs, logistics, trade shows, and open gaps).</span>
    </div>
    <div class="card">
      <div class="md-box" id="dText"></div>
    </div>
  </section>
</main>

<script>
const SUMMARY = {safe_json(summary)};
const CONTACTS = {safe_json(contacts)};
const PLATFORMS = {safe_json(platforms)};
const SOURCES = {safe_json(sources)};
const FAMILIES = {safe_json(families)};
const COUNTRIES_META = {safe_json(COUNTRY_META)};
const DOSSIERS = {safe_json(dossiers_md)};

function esc(s) {{
  return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}}
function safeUrl(u) {{
  const s = String(u || '').trim();
  return /^https?:\\/\\//i.test(s) ? s : '';
}}
function copyText(txt, btn) {{
  navigator.clipboard?.writeText(txt).then(() => {{
    const old = btn.textContent; btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = old, 1200);
  }});
}}
function downloadCsv(filename, rows, cols) {{
  const header = cols.join(',');
  const body = rows.map(r => cols.map(c => '"' + String(r[c] ?? '').replace(/"/g, '""') + '"').join(',')).join('\\n');
  const blob = new Blob([header + '\\n' + body], {{type: 'text/csv;charset=utf-8;'}});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename; a.click();
}}

// Tabs
document.querySelectorAll('.tab-btn').forEach(btn => {{
  btn.addEventListener('click', () => {{
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
  }});
}});
function jumpToContacts(country) {{
  document.querySelector('[data-tab="contacts"]').click();
  document.getElementById('cCountry').value = country;
  renderContacts();
}}
function jumpToPlatforms(country) {{
  document.querySelector('[data-tab="platforms"]').click();
  document.getElementById('pCountry').value = country;
  renderPlatforms();
}}
function jumpToDossier(slug) {{
  document.querySelector('[data-tab="dossiers"]').click();
  document.getElementById('dSelect').value = slug;
  renderDossier();
}}

// Theme
document.getElementById('themeBtn').addEventListener('click', () => {{
  document.body.classList.toggle('dark');
}});

// Overview KPIs & Charts
(function renderOverview() {{
  const kpis = [
    ['Verified Organisations', SUMMARY.contacts_unique, `${{SUMMARY.contacts_with_email}} with email · ${{SUMMARY.contacts_with_phone}} with phone`],
    ['P0 Tamil Contacts', SUMMARY.contacts_by_tier.P0 || 0, 'Sangams, Tamil chambers, TN-origin'],
    ['P1 South Indian', SUMMARY.contacts_by_tier.P1 || 0, 'Kerala/Telugu/Kannada/S. Indian'],
    ['P3 Indian / Bilateral', SUMMARY.contacts_by_tier.P3 || 0, 'Chambers, ethnic buyers, trade bodies'],
    ['Platforms & Channels', SUMMARY.platforms_unique, 'B2C, B2B, eco retail, trade shows'],
    ['Unique Source URLs', SUMMARY.sources_combined_unique, `${{SUMMARY.sources_by_grade.A || 0}} Grade A · ${{SUMMARY.sources_unique_domains}} domains`],
    ['Target Countries', '29 + IN', '5 regions + global diaspora hunt'],
  ];
  document.getElementById('kpiGrid').innerHTML = kpis.map(k =>
    `<div class="kpi"><div class="label">${{k[0]}}</div><div class="val">${{k[1]}}</div><div class="hint">${{k[2]}}</div></div>`
  ).join('');

  function drawBars(elId, entries, maxVal, color) {{
    document.getElementById(elId).innerHTML = entries.map(([label, val]) => {{
      const pct = Math.max(2, Math.round((val / maxVal) * 100));
      return `<div class="bar-row"><div class="bar-lbl" title="${{esc(label)}}">${{esc(label)}}</div><div class="bar-track"><div class="bar-fill" style="width:${{pct}}%;background:${{color || 'var(--accent)'}}"></div></div><div class="bar-val">${{val}}</div></div>`;
    }}).join('');
  }}

  const tierEntries = [
    ['P0 — Tamil', SUMMARY.contacts_by_tier.P0 || 0],
    ['P1 — South Indian', SUMMARY.contacts_by_tier.P1 || 0],
    ['P3 — Indian/Bilateral', SUMMARY.contacts_by_tier.P3 || 0],
    ['Mainstream (none)', SUMMARY.contacts_by_tier.none || 0],
  ];
  drawBars('chartTiers', tierEntries, Math.max(...tierEntries.map(x=>x[1])));

  const topCountries = Object.entries(SUMMARY.contacts_by_country).slice(0, 12);
  drawBars('chartCountries', topCountries, topCountries[0][1], 'var(--accent-2)');

  const platEntries = Object.entries(SUMMARY.platforms_by_category);
  drawBars('chartPlatforms', platEntries, platEntries[0][1], '#2563eb');

  const gradeEntries = ['A','B','C','D'].map(g => [`Grade ${{g}}`, SUMMARY.sources_by_grade[g] || 0]);
  drawBars('chartGrades', gradeEntries, Math.max(...gradeEntries.map(x=>x[1])), '#15803d');
}})();

// Contacts
const cCountries = [...new Set(CONTACTS.map(c => c.country))].sort();
document.getElementById('cCountry').innerHTML += cCountries.map(c => `<option value="${{esc(c)}}">${{esc(c)}}</option>`).join('');
const cTypes = [...new Set(CONTACTS.map(c => c.org_type).filter(Boolean))].sort();
document.getElementById('cType').innerHTML += cTypes.map(t => `<option value="${{esc(t)}}">${{esc(t)}}</option>`).join('');

let filteredContacts = CONTACTS;
function renderContacts() {{
  const q = document.getElementById('cSearch').value.toLowerCase().trim();
  const co = document.getElementById('cCountry').value;
  const ti = document.getElementById('cTier').value;
  const ty = document.getElementById('cType').value;
  const hc = document.getElementById('cHasContact').value;

  filteredContacts = CONTACTS.filter(c => {{
    if (co && c.country !== co) return false;
    if (ti && c.priority_tier !== ti) return false;
    if (ty && c.org_type !== ty) return false;
    if (hc === 'email' && !c.email) return false;
    if (hc === 'phone' && !c.phone) return false;
    if (hc === 'either' && !c.email && !c.phone) return false;
    if (q) {{
      const hay = (c.org_name + ' ' + c.country + ' ' + c.city + ' ' + c.email + ' ' + c.phone + ' ' + c.community_basis + ' ' + c.notes).toLowerCase();
      if (!hay.includes(q)) return false;
    }}
    return true;
  }});

  document.getElementById('cCount').innerHTML = `Showing <b>${{filteredContacts.length}}</b> of ${{CONTACTS.length}} verified organisations (${{filteredContacts.filter(c=>c.email).length}} with email, ${{filteredContacts.filter(c=>c.phone).length}} with phone).`;
  document.getElementById('cBody').innerHTML = filteredContacts.map(c => {{
    const w = safeUrl(c.website);
    const cp = safeUrl(c.contact_page_url);
    const ds = safeUrl(c.direct_source_url);
    const emailHtml = c.email ? `<div><a href="mailto:${{esc(c.email)}}">${{esc(c.email)}}</a><button class="copy-btn" onclick="copyText('${{esc(c.email).replace(/'/g,"\\\\'")}}',this)">copy</button></div>` : '';
    const phoneHtml = c.phone ? `<div>${{esc(c.phone)}}</div>` : '';
    const links = [
      w ? `<a href="${{esc(w)}}" target="_blank">Website</a>` : '',
      cp ? `<a href="${{esc(cp)}}" target="_blank">Contact</a>` : '',
      ds ? `<a href="${{esc(ds)}}" target="_blank">Source</a>` : ''
    ].filter(Boolean).join(' · ');
    return `<tr>
      <td><span class="badge b-${{esc(c.priority_tier)}}">${{esc(c.priority_tier)}}</span></td>
      <td>${{esc(c.country)}}</td>
      <td><b>${{esc(c.org_name)}}</b></td>
      <td>${{esc(c.org_type)}}</td>
      <td>${{esc(c.city)}}</td>
      <td>${{emailHtml}}${{phoneHtml}}</td>
      <td>${{links}}</td>
      <td style="max-width:340px"><div>${{esc(c.community_basis)}}</div>${{c.notes ? `<div style="color:var(--muted);font-size:11px;margin-top:2px">${{esc(c.notes)}}</div>` : ''}}</td>
      <td><span class="badge b-grade">${{esc(c.grade || '?')}}</span></td>
    </tr>`;
  }}).join('');
}}
['cSearch','cCountry','cTier','cType','cHasContact'].forEach(id => {{
  document.getElementById(id).addEventListener(id==='cSearch'?'input':'change', renderContacts);
}});
document.getElementById('exportContactsBtn').addEventListener('click', () => {{
  downloadCsv('rudho_filtered_contacts.csv', filteredContacts, ['priority_tier','country','org_name','org_type','city','email','phone','website','contact_page_url','direct_source_url','community_basis','grade','notes']);
}});
renderContacts();

// Country Playbooks
function renderCountries() {{
  const q = document.getElementById('coSearch').value.toLowerCase().trim();
  const reg = document.getElementById('coRegion').value;
  const list = COUNTRIES_META.filter(m => {{
    if (reg && m.region !== reg) return false;
    if (q && !JSON.stringify(m).toLowerCase().includes(q)) return false;
    return true;
  }});
  document.getElementById('coGrid').innerHTML = list.map(m => {{
    const cnt = CONTACTS.filter(c => c.country === m.country);
    const p0 = cnt.filter(c => c.priority_tier === 'P0').length;
    const platCnt = PLATFORMS.filter(p => p.country === m.country).length;
    return `<div class="country-card">
      <div class="head">
        <div><div class="name">${{esc(m.country)}}</div><div class="reg">${{esc(m.region)}} · ${{cnt.length}} contacts (${{p0}} P0 Tamil) · ${{platCnt}} platforms</div></div>
      </div>
      <div class="kv"><b>FTA / Tariff:</b> ${{esc(m.fta)}}</div>
      <div class="kv"><b>VAT / GST:</b> ${{esc(m.vat)}}</div>
      <div class="kv"><b>De Minimis:</b> ${{esc(m.deminimis)}}</div>
      <div class="alert-box">${{esc(m.alert)}}</div>
      <div class="kv"><b>Compliance:</b> ${{esc(m.compliance)}}</div>
      <div class="kv"><b>Packaging / EPR:</b> ${{esc(m.epr)}}</div>
      <div class="kv"><b>Ports:</b> ${{esc(m.ports)}}</div>
      <div class="actions">
        <button class="btn" onclick="jumpToContacts('${{esc(m.country)}}')">View Contacts (${{cnt.length}})</button>
        <button class="btn" onclick="jumpToPlatforms('${{esc(m.country)}}')">Platforms (${{platCnt}})</button>
        <button class="btn" onclick="jumpToDossier('${{esc(m.dossier)}}')">Full Notes</button>
      </div>
    </div>`;
  }}).join('');
}}
document.getElementById('coSearch').addEventListener('input', renderCountries);
document.getElementById('coRegion').addEventListener('change', renderCountries);
renderCountries();

// Platforms
const pCountries = [...new Set(PLATFORMS.map(p => p.country))].sort();
document.getElementById('pCountry').innerHTML += pCountries.map(c => `<option value="${{esc(c)}}">${{esc(c)}}</option>`).join('');
const pCats = [...new Set(PLATFORMS.map(p => p.category).filter(Boolean))].sort();
document.getElementById('pCat').innerHTML += pCats.map(c => `<option value="${{esc(c)}}">${{esc(c)}}</option>`).join('');

let filteredPlatforms = PLATFORMS;
function renderPlatforms() {{
  const q = document.getElementById('pSearch').value.toLowerCase().trim();
  const co = document.getElementById('pCountry').value;
  const cat = document.getElementById('pCat').value;
  filteredPlatforms = PLATFORMS.filter(p => {{
    if (co && p.country !== co) return false;
    if (cat && p.category !== cat) return false;
    if (q && !(p.name+' '+p.country+' '+p.category+' '+p.what_it_is+' '+p.notes).toLowerCase().includes(q)) return false;
    return true;
  }});
  document.getElementById('pCount').innerHTML = `Showing <b>${{filteredPlatforms.length}}</b> of ${{PLATFORMS.length}} platforms, chains, trade shows &amp; directories.`;
  document.getElementById('pBody').innerHTML = filteredPlatforms.map(p => {{
    const u = safeUrl(p.url);
    const s = safeUrl(p.source_url);
    return `<tr>
      <td>${{esc(p.country)}}</td>
      <td><span class="badge b-none">${{esc(p.category)}}</span></td>
      <td><b>${{u ? `<a href="${{esc(u)}}" target="_blank">${{esc(p.name)}}</a>` : esc(p.name)}}</b></td>
      <td>${{esc(p.what_it_is)}}</td>
      <td style="max-width:300px;color:var(--muted);font-size:11.5px">${{esc(p.notes)}}</td>
      <td>${{s ? `<a href="${{esc(s)}}" target="_blank">Link</a>` : ''}}</td>
      <td><span class="badge b-grade">${{esc(p.grade || '?')}}</span></td>
    </tr>`;
  }}).join('');
}}
['pSearch','pCountry','pCat'].forEach(id => {{
  document.getElementById(id).addEventListener(id==='pSearch'?'input':'change', renderPlatforms);
}});
document.getElementById('exportPlatformsBtn').addEventListener('click', () => {{
  downloadCsv('rudho_filtered_platforms.csv', filteredPlatforms, ['country','category','name','url','what_it_is','notes','source_url','grade']);
}});
renderPlatforms();

// 14 Product Families
document.getElementById('famGrid').innerHTML = FAMILIES.map(f => {{
  const v = (f.verdict || '').toUpperCase();
  const cls = v.startsWith('GO') ? 'b-go' : (v.includes('PARK') || v.includes('AVOID') ? 'b-park' : 'b-caution');
  return `<div class="country-card">
    <div class="head">
      <div><div class="name">${{esc(f.family)}}</div><div class="reg">HS Proxy: ${{esc(f.hs_proxy)}} · Grade ${{esc(f.evidence_grade)}}</div></div>
      <span class="badge ${{cls}}">${{esc(f.verdict)}}</span>
    </div>
    <div class="kv"><b>India 2025 Exports:</b> US$${{esc(f.india_2025_exports_usdm)}}M (${{esc(f.india_yoy_pct)}}% YoY)</div>
    <div class="kv"><b>Key Market Shares:</b> ${{esc(f.key_market_import_shares)}}</div>
    <div class="kv"><b>Proof:</b> ${{esc(f.proof_headline)}}</div>
    <div class="kv" style="color:var(--muted)"><b>Action:</b> ${{esc(f.recommended_action)}}</div>
  </div>`;
}}).join('');

// Sources (paginated)
let sPage = 1;
const S_PER_PAGE = 80;
function renderSources() {{
  const q = document.getElementById('sSearch').value.toLowerCase().trim();
  const g = document.getElementById('sGrade').value;
  const o = document.getElementById('sOrigin').value;
  const list = SOURCES.filter(s => {{
    if (g && (s.grade || '') !== g) return false;
    if (o && !(s.origin || '').includes(o)) return false;
    if (q && !(s.url+' '+s.domain+' '+s.title+' '+s.what_it_shows).toLowerCase().includes(q)) return false;
    return true;
  }});
  const pages = Math.max(1, Math.ceil(list.length / S_PER_PAGE));
  if (sPage > pages) sPage = pages;
  const slice = list.slice((sPage - 1) * S_PER_PAGE, sPage * S_PER_PAGE);
  document.getElementById('sCount').innerHTML = `Showing <b>${{slice.length}}</b> of <b>${{list.length}}</b> matching sources (total register: ${{SOURCES.length}} unique URLs / ${{SUMMARY.sources_unique_domains}} domains).`;
  document.getElementById('sBody').innerHTML = slice.map(s => {{
    const u = safeUrl(s.url);
    return `<tr>
      <td><span class="badge b-grade">${{esc(s.grade || '?')}}</span></td>
      <td>${{esc(s.domain)}}</td>
      <td style="max-width:440px"><div><b>${{esc(s.title)}}</b></div><div style="color:var(--muted);font-size:11.5px">${{esc(s.what_it_shows)}}</div></td>
      <td style="max-width:260px;word-break:break-all">${{u ? `<a href="${{esc(u)}}" target="_blank">${{esc(u)}}</a>` : esc(s.url)}}</td>
      <td style="font-size:11px;color:var(--muted)">${{esc(s.origin)}}</td>
    </tr>`;
  }}).join('');
  document.getElementById('sPager').innerHTML = `
    <button class="btn" ${{sPage<=1?'disabled':''}} onclick="sPage--;renderSources()">Prev</button>
    <span>Page ${{sPage}} / ${{pages}}</span>
    <button class="btn" ${{sPage>=pages?'disabled':''}} onclick="sPage++;renderSources()">Next</button>
  `;
}}
['sSearch','sGrade','sOrigin'].forEach(id => {{
  document.getElementById(id).addEventListener(id==='sSearch'?'input':'change', () => {{ sPage=1; renderSources(); }});
}});
renderSources();

// Full Dossier Reader
const dSel = document.getElementById('dSelect');
Object.entries(DOSSIERS).forEach(([slug, obj]) => {{
  const opt = document.createElement('option');
  opt.value = slug; opt.textContent = obj.label;
  dSel.appendChild(opt);
}});
function renderDossier() {{
  const slug = dSel.value;
  document.getElementById('dText').textContent = (DOSSIERS[slug] && DOSSIERS[slug].text) || 'No dossier loaded.';
}}
dSel.addEventListener('change', renderDossier);
renderDossier();
</script>
</body>
</html>
"""

with open(OUT_HTML, "w", encoding="utf-8") as f:
    f.write(page)

print(f"Wrote {OUT_HTML} ({os.path.getsize(OUT_HTML):,} bytes)")
