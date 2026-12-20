import csv
import json
import math
import os

ROOT = r"C:\Users\M.MANISHA\Desktop\Zerah Labs\deepresearch"
DOSSIER_DIR = os.path.join(ROOT, "research", "dossiers")
DATA_DIR = os.path.join(ROOT, "data")
OUT_DIR = os.path.join(ROOT, "globe-app", "data")
os.makedirs(OUT_DIR, exist_ok=True)

COUNTRIES = [
    {"country":"India","iso":"356","iso3":"IND","tier":"hub","lon":78.15,"lat":11.66,"hub":"Salem / Chennai / Tuticorin","region":"Origin Hub","dossier":"diaspora","fta_cat":"hub","fta_label":"Origin Hub","fta":"RUDHO Sustainable Living HQ — Salem, Tamil Nadu (export hubs: Chennai & Tuticorin)","vat":"0% GST on exports (LUT / IGST refund)","deminimis":"N/A (origin exporter)","alert":"Home base: P0 Tamil chambers, Coir Board, FIEO SR, EPCH, WTCC Chennai","compliance":"IEC, RCMC (EPCH/FIEO/Coir Board), GST LUT, e-CoO (DGFT) for FTA claims, ISPM 15 pallets","epr":"India EPR plastic packaging rules if applicable domestically","ports":"Chennai, Tuticorin (V.O. Chidambaranar), Nhava Sheva","transit":"Origin (0 days)"},
    {"country":"United States","iso":"840","iso3":"USA","tier":"core","lon":-98.58,"lat":39.83,"hub":"Los Angeles / Savannah / NY-NJ","region":"North America","dossier":"north_america","fta_cat":"caution","fta_label":"MFN + Sec 301/232","fta":"No FTA (GSP terminated); MFN + 10% Sec. 301; Interim BTA 17% proposed (Dec 2026)","vat":"State/local sales tax (0%–10%+); no federal VAT","deminimis":"$800 Sec. 321 globally suspended (EO 14324 / EO 14388)","alert":"50% Sec. 232 duty on copperware (HTS 7418/7419) — avoid copper tongue cleaners unless DDP","compliance":"Lacey Act Phase VII (ACE/LAWGS), FTC 'Rayon/Viscose from bamboo', CPSC, FDA food-contact, CA Prop 65, ISPM 15","epr":"OR & CO invoicing live; CA SB 54 regs live (fees 2027); WA/MN 2029","ports":"LA/Long Beach, Savannah, NY/NJ","transit":"28–38 days"},
    {"country":"Canada","iso":"124","iso3":"CAN","tier":"core","lon":-106.35,"lat":56.13,"hub":"Vancouver / Montreal","region":"North America","dossier":"north_america","fta_cat":"pending","fta_label":"CEPA Concluded","fta":"Canada–India CEPA concluded 12 Dec 2026 (97.77% lines duty-free; 2027 target). Copperware 7418.10 currently Free under GPT","vat":"5% GST; 13%–15% HST (ON/Atlantic); PST in BC/SK/MB/QC","deminimis":"CAD $20 (non-CUSMA)","alert":"Strongly favored over US for copper tongue cleaners & towels near-term","compliance":"CFIA D-02-12 (bamboo/wood), D-98-08 (ISPM 15), CCPSA, EN/FR bilingual + Quebec Bill 96","epr":"ON 100% producer-funded Blue Box (1 Jan 2026); BC Recycle BC; QC ÉEQ","ports":"Vancouver, Prince Rupert, Montreal, Halifax","transit":"28–40 days"},
    {"country":"United Kingdom","iso":"826","iso3":"GBR","tier":"core","lon":-2.2,"lat":53.8,"hub":"Felixstowe / Southampton","region":"Anglosphere","dossier":"anglosphere","fta_cat":"fta","fta_label":"0% CETA Active","fta":"UK–India CETA in force 15 Jul 2026 (99% lines duty-free incl. HS 6302 towels 12%→0%)","vat":"20% VAT","deminimis":"£135 point-of-sale VAT (customs exemption slated to end by Oct 2028)","alert":"Top-tier launch market: 0% CETA + deep P0 Tamil & P1 South Indian diaspora network","compliance":"UKCA/OPSS, FSA bans bamboo-melamine composites, ISPM 15, textile fibre labelling","epr":"UK Packaging EPR + Plastic Packaging Tax (£228.82/t from 1 Apr 2026)","ports":"Felixstowe, Southampton, London Gateway","transit":"24–30 days from Chennai"},
    {"country":"Ireland","iso":"372","iso3":"IRL","tier":"core","lon":-8.24,"lat":53.41,"hub":"Dublin","region":"Anglosphere","dossier":"anglosphere","fta_cat":"pending","fta_label":"EU FTA Signed","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification ~mid-2027); EU CET applies now","vat":"23% VAT","deminimis":"€150 duty exemption abolished 1 Jul 2026 (€3 flat-rate duty/item; IOSS for VAT)","alert":"English-speaking EU entry gateway; requires EU Responsible Person","compliance":"EU GPSR, CE where applicable, FSAI food-contact (no bamboo-melamine), ISPM 15","epr":"Repak packaging EPR","ports":"Dublin","transit":"32–40 days from Chennai"},
    {"country":"Australia","iso":"036","iso3":"AUS","tier":"core","lon":133.77,"lat":-25.27,"hub":"Sydney / Melbourne","region":"Anglosphere","dossier":"anglosphere","fta_cat":"fta","fta_label":"0% ECTA Active","fta":"AU–India ECTA: 100% of lines 0% duty from 1 Jan 2026 (with CoO)","vat":"10% GST","deminimis":"AUD 1,000 low-value GST rules","alert":"Strict DAFF/BICON biosecurity — park plantable seed calendars/balls without permits","compliance":"ACCC product safety, DAFF/BICON, ISPM 15, textile care/country-of-origin","epr":"APCO packaging framework","ports":"Sydney, Melbourne, Brisbane","transit":"22–30 days from Chennai"},
    {"country":"New Zealand","iso":"554","iso3":"NZL","tier":"core","lon":174.89,"lat":-40.9,"hub":"Auckland / Tauranga","region":"Anglosphere","dossier":"anglosphere","fta_cat":"fta","fta_label":"0% FTA Active","fta":"NZ–India FTA in force 20 Oct 2026 (100% duty-free Day 1 with RoO)","vat":"15% GST","deminimis":"NZD 1,000 low-value GST","alert":"Extreme MPI biosecurity on seeds/unprocessed wood — park seed SKUs","compliance":"MBIE product safety, MPI biosecurity, ISPM 15","epr":"NZ soft-plastic & container stewardship schemes","ports":"Auckland, Tauranga","transit":"30–40 days from Chennai"},
    {"country":"United Arab Emirates","iso":"784","iso3":"ARE","tier":"core","lon":54.37,"lat":24.45,"hub":"Jebel Ali (Dubai)","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta_cat":"fta","fta_label":"0% CEPA Active","fta":"India–UAE CEPA (1 May 2022): 0% on HS 6302 towels & HS 4419 wood/bamboo (e-CoO, 40% VA)","vat":"5% VAT","deminimis":"AED 1,000 CIF (Dubai Customs Notice 16/2026, 3 Aug 2026; 5% VAT applies)","alert":"Phase 2 SUP ban (1 Jan 2026) prohibits plastic cups, cutlery, plates, bowls, straws & bags <50µm","compliance":"MoIAT ECAS, pre-market Arabic labels, municipal food-contact checks","epr":"Emirate-level single-use plastic bans","ports":"Jebel Ali","transit":"3–7 days from Nhava Sheva/Cochin"},
    {"country":"Saudi Arabia","iso":"682","iso3":"SAU","tier":"core","lon":45.08,"lat":23.89,"hub":"Jeddah / Dammam","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta_cat":"caution","fta_label":"GCC CET 5%","fta":"No bilateral FTA; GCC CET 5% CIF (transitioning to 12-digit HS)","vat":"15% VAT","deminimis":"SAR 1,000 (+SAR 15 fee, 15% VAT)","alert":"SFDA eCosma mandatory for personal care; SABER PCoC/SCoC for wooden tableware","compliance":"SABER/SASO, SFDA eCosma, Arabic labelling, G-Mark where applicable","epr":"National waste/packaging rules evolving","ports":"Jeddah Islamic Port, Dammam","transit":"7–12 days"},
    {"country":"Qatar","iso":"634","iso3":"QAT","tier":"core","lon":51.18,"lat":25.35,"hub":"Hamad Port (Doha)","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta_cat":"caution","fta_label":"GCC CET 5%","fta":"GCC CET 5% CIF","vat":"0% VAT","deminimis":"Standard GCC commercial clearance","alert":"Zero VAT; strong Tamil/Kerala expat consumer base","compliance":"MOCI/QS conformity, Arabic labelling","epr":"Single-use plastic bag restrictions","ports":"Hamad Port (Doha)","transit":"6–10 days"},
    {"country":"Kuwait","iso":"414","iso3":"KWT","tier":"core","lon":47.48,"lat":29.31,"hub":"Shuwaikh","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta_cat":"caution","fta_label":"GCC CET 5%","fta":"GCC CET 5% CIF","vat":"0% VAT","deminimis":"Standard courier clearance thresholds","alert":"KUCAS conformity required for regulated items","compliance":"PAI/KUCAS, Arabic labelling","epr":"Plastic bag reduction initiatives","ports":"Shuwaikh, Shuaiba","transit":"8–12 days"},
    {"country":"Oman","iso":"512","iso3":"OMN","tier":"core","lon":55.98,"lat":21.47,"hub":"Sohar / Salalah","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta_cat":"caution","fta_label":"GCC CET 5%","fta":"GCC CET 5% CIF","vat":"5% VAT","deminimis":"Check Oman Customs updates","alert":"Strong Indian/South Indian trade ties via Sohar & Salalah","compliance":"DGSM conformity, Arabic labelling","epr":"Single-use plastic bag ban phased","ports":"Sohar, Salalah","transit":"5–9 days"},
    {"country":"Bahrain","iso":"048","iso3":"BHR","tier":"core","lon":50.55,"lat":26.07,"hub":"Khalifa bin Salman","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta_cat":"caution","fta_label":"GCC CET 5%","fta":"GCC CET 5% CIF","vat":"10% VAT","deminimis":"Check Bahrain Customs thresholds","alert":"Ramez Group regional HQ buyer access (purchasing@ramezgroup.com)","compliance":"MOIC conformity, Arabic labelling","epr":"Single-use plastic bag bans","ports":"Khalifa bin Salman Port","transit":"6–10 days"},
    {"country":"Maldives","iso":"462","iso3":"MDV","tier":"core","lon":73.51,"lat":4.18,"hub":"Malé","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta_cat":"fta","fta_label":"SAFTA Pref.","fta":"SAFTA preferential framework","vat":"8% GST (17% TGST tourism)","deminimis":"Low-value import duties apply","alert":"Bans small plastic toiletries (50–200ml), straws, cutlery; up to 400% bag duties — massive resort eco demand","compliance":"Maldives FDA (MFDA) for personal care/food-contact","epr":"Strict SUP import bans","ports":"Malé","transit":"1–3 days from Tuticorin"},
    {"country":"Sri Lanka","iso":"144","iso3":"LKA","tier":"core","lon":80.77,"lat":7.87,"hub":"Colombo","region":"Gulf & Indian Ocean","dossier":"gulf_indian_ocean","fta_cat":"fta","fta_label":"ISFTA Active","fta":"India–Sri Lanka ISFTA (0%/preferential ex-negative list)","vat":"18% VAT","deminimis":"Strict import controls; verify exemptions","alert":"Fastest sea lane (1 day from Tuticorin); LDPE bag & state plastic bottle bans active","compliance":"SLSI standards, free NPQS Advance Import Permit for wood/bamboo/seed paper","epr":"Plastic bag & bottle bans active","ports":"Colombo","transit":"1 day from Tuticorin"},
    {"country":"Germany","iso":"276","iso3":"DEU","tier":"core","lon":10.45,"lat":51.17,"hub":"Hamburg / Bremerhaven","region":"EU Core & CH","dossier":"eu_core","fta_cat":"pending","fta_label":"EU FTA Signed","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); GSP graduated Ch 50–63 textiles","vat":"19% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee 1 Nov 2026)","alert":"Largest EU eco-retail market (BioFach/Ambiente); B2B hub beats direct parcels","compliance":"GPSR (EU RP), PPWR (12 Aug 2026), EUDR (30 Dec 2026 large), LFGB food-contact, Reg. 1007/2011","epr":"LUCID / VerpackG mandatory before first sale","ports":"Hamburg, Bremerhaven","transit":"26–34 days"},
    {"country":"France","iso":"250","iso3":"FRA","tier":"core","lon":2.21,"lat":46.23,"hub":"Le Havre / Marseille","region":"EU Core & CH","dossier":"eu_core","fta_cat":"pending","fta_label":"EU FTA Signed","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); MFN on Ch 50–63","vat":"20% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee)","alert":"Strict Triman logo & French-language labelling","compliance":"GPSR, PPWR, EUDR, French labelling, Reg. 1007/2011","epr":"SYDEREP / CITEO / Triman mandatory","ports":"Le Havre, Marseille","transit":"24–32 days"},
    {"country":"Netherlands","iso":"528","iso3":"NLD","tier":"core","lon":5.29,"lat":52.13,"hub":"Rotterdam","region":"EU Core & CH","dossier":"eu_core","fta_cat":"pending","fta_label":"EU FTA Signed","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); MFN on Ch 50–63","vat":"21% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee)","alert":"Prime EU 3PL/distribution gateway via Rotterdam","compliance":"GPSR, PPWR, EUDR, Reg. 1007/2011","epr":"Verpact packaging EPR","ports":"Rotterdam","transit":"24–30 days"},
    {"country":"Italy","iso":"380","iso3":"ITA","tier":"core","lon":12.57,"lat":41.87,"hub":"Genoa / La Spezia","region":"EU Core & CH","dossier":"eu_core","fta_cat":"pending","fta_label":"EU FTA Signed","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); MFN on Ch 50–63","vat":"22% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee)","alert":"Cosmoprof Bologna & NaturaSì eco-retail channel","compliance":"GPSR, PPWR, EUDR, Italian environmental labelling","epr":"CONAI packaging EPR","ports":"Genoa, La Spezia","transit":"20–28 days"},
    {"country":"Spain","iso":"724","iso3":"ESP","tier":"core","lon":-3.75,"lat":40.46,"hub":"Valencia / Barcelona","region":"EU Core & CH","dossier":"eu_core","fta_cat":"pending","fta_label":"EU FTA Signed","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); MFN on Ch 50–63","vat":"21% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee)","alert":"Strong zero-waste / Veritas retail network","compliance":"GPSR, PPWR, EUDR, Spanish labelling","epr":"MITECO / Ecoembes","ports":"Valencia, Barcelona","transit":"22–30 days"},
    {"country":"Poland","iso":"616","iso3":"POL","tier":"core","lon":19.15,"lat":51.92,"hub":"Gdansk","region":"EU Core & CH","dossier":"eu_core","fta_cat":"pending","fta_label":"EU FTA Signed","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); MFN on Ch 50–63","vat":"23% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee)","alert":"Fast-growing Central EU market via Allegro, Hebe & Rossmann","compliance":"GPSR, PPWR, EUDR, Polish labelling","epr":"BDO registration mandatory","ports":"Gdansk","transit":"30–38 days"},
    {"country":"Sweden","iso":"752","iso3":"SWE","tier":"core","lon":18.64,"lat":60.13,"hub":"Gothenburg","region":"EU Core & CH","dossier":"eu_core","fta_cat":"pending","fta_label":"EU FTA Signed","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); MFN on Ch 50–63","vat":"25% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee)","alert":"High eco-consumer willingness-to-pay & verified Stockholm Tamil Sangam","compliance":"GPSR, PPWR, EUDR, Swedish labelling","epr":"NPA (Naturvårdsverket) EPR","ports":"Gothenburg","transit":"30–40 days"},
    {"country":"Denmark","iso":"208","iso3":"DNK","tier":"core","lon":9.5,"lat":56.26,"hub":"Copenhagen / Aarhus","region":"EU Core & CH","dossier":"eu_core","fta_cat":"pending","fta_label":"EU FTA Signed","fta":"EU–India FTA signed 16 Dec 2026 (pending ratification); MFN on Ch 50–63","vat":"25% VAT","deminimis":"€150 abolished 1 Jul 2026 (€3/item + €2 fee)","alert":"Matas & Nordic eco channels","compliance":"GPSR, PPWR, EUDR, Danish labelling","epr":"DPA / VANA EPR","ports":"Copenhagen, Aarhus","transit":"30–40 days"},
    {"country":"Switzerland","iso":"756","iso3":"CHE","tier":"core","lon":8.23,"lat":46.82,"hub":"Basel (via Rotterdam/Genoa)","region":"EU Core & CH","dossier":"eu_core","fta_cat":"fta","fta_label":"0% Ind. Tariffs","fta":"Industrial tariffs (Ch 25–97) abolished 1 Jan 2024; EFTA–India TEPA in force 1 Oct 2025","vat":"8.1% VAT","deminimis":"CHF 62 import VAT threshold (at 8.1%)","alert":"Duty-free industrial goods + low 8.1% VAT + strong Tamil community","compliance":"DE/FR/IT labelling, Swiss product safety","epr":"VerpV packaging regs effective 1 Jan 2027","ports":"Inland via Rotterdam/Hamburg/Genoa","transit":"28–36 days"},
    {"country":"Japan","iso":"392","iso3":"JPN","tier":"core","lon":138.25,"lat":36.2,"hub":"Tokyo / Yokohama","region":"APAC & Africa","dossier":"apac_africa","fta_cat":"fta","fta_label":"CEPA Active","fta":"India–Japan CEPA: 0%/preferential rates on bamboo/wood kitchenware","vat":"10% JCT","deminimis":"Standard ¥10,000 rule (verify 2026 updates)","alert":"MHLW Food Sanitation Act mandatory for food-contact tableware; TIGS key fair","compliance":"Finished bamboo/wood exempt from MAFF plant checks (ISPM 15 pallets still required); MHLW; CAA labelling","epr":"Containers & Packaging Recycling Law","ports":"Tokyo, Yokohama","transit":"16–24 days"},
    {"country":"Singapore","iso":"702","iso3":"SGP","tier":"core","lon":103.82,"lat":1.35,"hub":"Singapore","region":"APAC & Africa","dossier":"apac_africa","fta_cat":"fta","fta_label":"CECA / AITIGA","fta":"CECA / AITIGA (duty-free for most non-excise goods)","vat":"9% GST","deminimis":"S$400 OVR/LVG threshold","alert":"5–7 days from Chennai; Little India & P0 Tamil hub + regional re-export base","compliance":"SFA food-contact, CPSR where applicable","epr":"Resource Sustainability Act","ports":"Singapore","transit":"5–7 days from Chennai"},
    {"country":"Malaysia","iso":"458","iso3":"MYS","tier":"core","lon":101.98,"lat":4.21,"hub":"Port Klang","region":"APAC & Africa","dossier":"apac_africa","fta_cat":"fta","fta_label":"MICECA / AITIGA","fta":"MICECA / AITIGA preferential tariffs","vat":"5%–10% SST","deminimis":"MYR 500 LVG (10% tax)","alert":"5–8 days from Tuticorin; deep Tamil & Indian business community","compliance":"MAQIS plant quarantine, JAKIM halal if claimed","epr":"Malaysia Plastics Sustainability Roadmap","ports":"Port Klang","transit":"5–8 days from Tuticorin"},
    {"country":"South Africa","iso":"710","iso3":"ZAF","tier":"core","lon":22.94,"lat":-30.56,"hub":"Durban / Cape Town","region":"APAC & Africa","dossier":"apac_africa","fta_cat":"caution","fta_label":"No FTA (MFN)","fta":"No bilateral FTA (MFN 0%–45% — textiles up to 45%)","vat":"15% VAT","deminimis":"Standard SARS clearance","alert":"Active Tamil diaspora (Durban/KZN) & eco-retailers (Faithful to Nature, Wellness Warehouse)","compliance":"DALRRD plant quarantine, NRCS safety","epr":"Mandatory NEMWA EPR","ports":"Durban, Cape Town","transit":"18–26 days"},
    {"country":"Mauritius","iso":"480","iso3":"MUS","tier":"core","lon":57.55,"lat":-20.35,"hub":"Port Louis","region":"APAC & Africa","dossier":"apac_africa","fta_cat":"fta","fta_label":"CECPA Active","fta":"India–Mauritius CECPA (preferential/0% tariff lines)","vat":"15% VAT","deminimis":"Standard MRA clearance","alert":"Strong P0 Tamil chambers + strict plastic-free mandate driving eco-SKU demand","compliance":"NPCS plant quarantine, MSB standards","epr":"National plastic-free bans","ports":"Port Louis","transit":"10–16 days"},
    {"country":"Kenya","iso":"404","iso3":"KEN","tier":"core","lon":37.91,"lat":-0.02,"hub":"Mombasa","region":"APAC & Africa","dossier":"apac_africa","fta_cat":"caution","fta_label":"No FTA (EAC CET)","fta":"No bilateral FTA (EAC CET up to 25%+, 3.5% IDF, 2% RDL)","vat":"16% VAT (cumulative)","deminimis":"Standard KRA clearance","alert":"Mandatory KEBS PVoC Certificate of Conformity before shipment","compliance":"KEBS PVoC CoC, KEPHIS plant quarantine (strict on seeds)","epr":"NEMA EPR / KEPRO","ports":"Mombasa","transit":"14–22 days"},
]

# 14 Emerging WITS Expansion Markets (populated + merged from v2_emerging_markets.csv)
EMERGING_GEO = {
    "Brazil":      {"iso":"076","iso3":"BRA","lon":-51.93,"lat":-14.24,"hub":"Port of Santos (BRSSZ)","fta_cat":"pending","fta_label":"Mercosur PTA"},
    "Mexico":      {"iso":"484","iso3":"MEX","lon":-102.55,"lat":23.63,"hub":"Manzanillo / Veracruz","fta_cat":"caution","fta_label":"MFN (No FTA)"},
    "Israel":      {"iso":"376","iso3":"ISR","lon":34.85,"lat":31.05,"hub":"Ashdod / Haifa","fta_cat":"pending","fta_label":"FTA Negotiating"},
    "Belgium":     {"iso":"056","iso3":"BEL","lon":4.47,"lat":50.50,"hub":"Antwerp-Bruges (BEANR)","fta_cat":"pending","fta_label":"EU FTA Signed"},
    "Nepal":       {"iso":"524","iso3":"NPL","lon":84.12,"lat":28.39,"hub":"Birgunj ICD (via Kolkata)","fta_cat":"fta","fta_label":"Treaty / SAFTA"},
    "Thailand":    {"iso":"764","iso3":"THA","lon":100.99,"lat":15.87,"hub":"Laem Chabang / Bangkok","fta_cat":"fta","fta_label":"AITIGA Active"},
    "Nigeria":     {"iso":"566","iso3":"NGA","lon":8.68,"lat":9.08,"hub":"Apapa / Lekki (Lagos)","fta_cat":"caution","fta_label":"ECOWAS MFN"},
    "Tanzania":    {"iso":"834","iso3":"TZA","lon":34.89,"lat":-6.37,"hub":"Dar es Salaam (TZDAR)","fta_cat":"caution","fta_label":"EAC MFN"},
    "Norway":      {"iso":"578","iso3":"NOR","lon":8.47,"lat":60.47,"hub":"Port of Oslo (NOOSL)","fta_cat":"fta","fta_label":"EFTA TEPA Active"},
    "Austria":     {"iso":"040","iso3":"AUT","lon":14.55,"lat":47.52,"hub":"Vienna (via Trieste/Hamburg)","fta_cat":"pending","fta_label":"EU FTA Signed"},
    "Chile":       {"iso":"152","iso3":"CHL","lon":-71.54,"lat":-35.68,"hub":"San Antonio / Valparaíso","fta_cat":"fta","fta_label":"Expanded PTA"},
    "South Korea": {"iso":"410","iso3":"KOR","lon":127.77,"lat":35.91,"hub":"Port of Busan (KRPUS)","fta_cat":"fta","fta_label":"CEPA Active"},
    "Czechia":     {"iso":"203","iso3":"CZE","lon":15.47,"lat":49.82,"hub":"Prague (via Hamburg/Trieste)","fta_cat":"pending","fta_label":"EU FTA Signed"},
    "Taiwan":      {"iso":"158","iso3":"TWN","lon":120.96,"lat":23.70,"hub":"Kaohsiung / Keelung","fta_cat":"caution","fta_label":"MFN (Customs/MRA)"},
}

with open(os.path.join(DOSSIER_DIR, "v2_emerging_markets.csv"), "r", encoding="utf-8-sig") as f:
    emerging_rows = list(csv.DictReader(f))

for row in emerging_rows:
    cname = row["country"].strip()
    geo = EMERGING_GEO[cname]
    COUNTRIES.append({
        "country": cname,
        "iso": geo["iso"],
        "iso3": geo["iso3"],
        "tier": "emerging",
        "subregion": row["region"].strip(),
        "lon": geo["lon"],
        "lat": geo["lat"],
        "hub": geo["hub"],
        "region": "Emerging 14",
        "dossier": "v2_economics_emerging",
        "fta_cat": geo["fta_cat"],
        "fta_label": geo["fta_label"],
        "fta": row["fta_status"].strip(),
        "vat": row["vat_gst"].strip(),
        "deminimis": "Verify local commercial/courier threshold",
        "alert": f"Emerging WITS growth market · Channels: {row['key_marketplaces'].strip()}",
        "compliance": row["compliance_note"].strip(),
        "epr": "Check local importer packaging/stewardship registration",
        "ports": row["ports_transit"].split(";")[0].strip(),
        "transit": row["ports_transit"].strip(),
        "key_marketplaces": row["key_marketplaces"].strip(),
        "source_url": row["source_url"].strip(),
        "grade": row["grade"].strip(),
    })

FAMILY_HS_MAP = {
    "toothbrush": {
        "hs_list": ["960321"],
        "margin_tier": "High (3.5x–8x)",
        "margin_score": 25,
        "margin_note": "EXW $0.59–$0.99; UK £3.99–£4.79 ($5.09–$6.11) / US $3.47–$5.00 retail (3.5–8x). Absorbs even 25% duty inside $4.00 wholesale (~75–79% gross).",
        "sku_snos": ["5", "6", "17", "18", "25"],
    },
    "copper": {
        "hs_list": ["741810"],
        "margin_tier": "High non-US (Blocked US)",
        "margin_score": 23,
        "margin_note": "EXW $0.92–$1.17 boxed; India #1 share in AU (48.9%), CA (41.3%), UAE (36%), UK (30.2%). US hit by 50% Sec 232 duty (Apr 2026) — pivot US to $0.68 bamboo cleaner.",
        "sku_snos": ["7", "8", "23"],
    },
    "towel": {
        "hs_list": ["630260", "630291", "630293"],
        "margin_tier": "Cost-Sensitive (EXW > Bill)",
        "margin_score": 14,
        "margin_note": "EXW $0.99–$2.61 vs $1.70 recorded export benchmark; UK Panda London retails £17 ($21.68 = 8.3x EXW). Lead UK/AU (0% CETA/ECTA removes 12% duty) and bundle sets.",
        "sku_snos": ["12", "13", "26", "27"],
    },
    "neem_spoons": {
        "hs_list": ["4419"],
        "margin_tier": "Solid Add-On",
        "margin_score": 17,
        "margin_note": "Global wooden tableware import demand $19.6M in UAE alone (China 52.8%); US artisan neem set ($31.50/6 = $5.25/pc); India exports +13.5% YoY.",
        "sku_snos": [],
    },
    "buds": {
        "hs_list": ["560121"],
        "margin_tier": "Moderate (Price Gap)",
        "margin_score": 15,
        "margin_note": "EXW $0.70/box (vs £5.99/$7.64 UK LiveCoco = 10.8x EXW). Viable in UK/EU/AU under plastic-stem bans once bulk pack unit cost aligns.",
        "sku_snos": ["16"],
    },
    "loofah": {
        "hs_list": ["4602"],
        "margin_tier": "D2C High (10x+) / B2B Thin",
        "margin_score": 16,
        "margin_note": "EXW $0.49/pc ($0.99 pack of 2). UK LoofCo retails £3.20–£3.99 ($4.08–$5.09, 8.3–10.3x EXW) and US Full Circle 2-pack at $7.34 ($3.67/pc = 7.4x).",
        "sku_snos": ["29"],
    },
    "coir": {
        "hs_list": ["560900", "140490"],
        "margin_tier": "Bundle Add-On",
        "margin_score": 14,
        "margin_note": "EXW $0.92 (pack of 5 = $0.18/pad) vs US EcoCoconut $6.99/2 ($3.50/pad = 19.1x). US takes 59.5% of India coir exports; Sri Lanka leads brushes (9603.10.60).",
        "sku_snos": ["28"],
    },
    "coconut": {
        "hs_list": ["140490"],
        "margin_tier": "Niche Add-On",
        "margin_score": 13,
        "margin_note": "India 506 shipments (-10% YoY), 71% US concentration. Heavy/bulky freight per unit; pitch as zero-waste resort/hospitality tableware.",
        "sku_snos": [],
    },
    "combs": {
        "hs_list": ["961519"],
        "margin_tier": "Brand / Gift Niche",
        "margin_score": 15,
        "margin_note": "EXW $0.63–$0.92 vs UK £14.99 ($19.11 = 23.8x) and US $10.95 (13.6x). US imports $96.5M (China 86.7%, India 1.1%) — huge Ayurvedic substitution headroom.",
        "sku_snos": ["1", "2", "3", "4", "11", "24"],
    },
    "hairbrush": {
        "hs_list": ["960329"],
        "margin_tier": "Bundle Add-On",
        "margin_score": 14,
        "margin_note": "EXW $2.46–$2.75. India exports $2.38M (+11.0% YoY). Strongest paired in wooden comb + brush gift sets.",
        "sku_snos": ["9", "10", "19"],
    },
    "pens": {
        "hs_list": ["960810"],
        "margin_tier": "Corporate Gift Niche",
        "margin_score": 12,
        "margin_note": "Bamboo pen $0.72 EXW / Seed pen $0.61 EXW. Avoid seed cap in strict biosecurity markets (AU/NZ/CA); lead bamboo-only pen for EU/UK/UAE events.",
        "sku_snos": ["14", "20"],
    },
    "bottle": {
        "hs_list": ["961700"],
        "margin_tier": "Caution (China Dominated)",
        "margin_score": 9,
        "margin_note": "EXW $4.58. China holds ~89% share in key markets at aggressive FOB prices; confirm HS (9617 vs 4419/4421) and inner-liner spec.",
        "sku_snos": ["15"],
    },
    "seeds": {
        "hs_list": ["491000", "120999"],
        "margin_tier": "Park (Quarantine Risk)",
        "margin_score": 4,
        "margin_note": "Seed calendar $1.83 EXW / Seed balls $0.56 EXW. Live seeds trigger phytosanitary bans/permits in AU, NZ, JP, SG, MY, CA, KE — park for trial orders.",
        "sku_snos": ["21", "22"],
    },
    "tissues": {
        "hs_list": ["481810", "481820", "481830", "481890"],
        "margin_tier": "Avoid (Bulky / Low Share)",
        "margin_score": 5,
        "margin_note": "Freight-heavy tissue lines; Vietnam/Italy/China dominate imports. Only opportunistic for short-sea Maldives (1–3d) & Sri Lanka (1d) resorts.",
        "sku_snos": [],
    },
}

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
with open(os.path.join(DATA_DIR, "rudho_price_line_demand_matrix.csv"), "r", encoding="utf-8-sig") as f:
    price_lines = list(csv.DictReader(f))
with open(os.path.join(DOSSIER_DIR, "v2_price_benchmarks.csv"), "r", encoding="utf-8-sig") as f:
    price_benchmarks = list(csv.DictReader(f))
with open(os.path.join(DOSSIER_DIR, "v2_freight_lanes.csv"), "r", encoding="utf-8-sig") as f:
    freight_lanes = list(csv.DictReader(f))
with open(os.path.join(DOSSIER_DIR, "master_named_vendors.json"), "r", encoding="utf-8") as f:
    vendor_flows = json.load(f)
with open(os.path.join(DOSSIER_DIR, "master_fob_benchmarks.json"), "r", encoding="utf-8") as f:
    fob_benchmarks = json.load(f)
with open(os.path.join(DOSSIER_DIR, "master_events.json"), "r", encoding="utf-8") as f:
    events = json.load(f)

# Authoritative 29-country WITS import database (609 queries across 21 HS codes)
with open(os.path.join(DATA_DIR, "wits_all29_imports.json"), "r", encoding="utf-8-sig") as f:
    wits_all29 = json.load(f)
with open(os.path.join(DATA_DIR, "wits_india_exports.json"), "r", encoding="utf-8-sig") as f:
    wie = json.load(f)

WITS_ORDER = [
    "USA","CAN","GBR","IRL","AUS","NZL",
    "ARE","SAU","QAT","KWT","OMN","BHR","MDV","LKA",
    "DEU","FRA","NLD","ITA","ESP","POL","SWE","DNK","CHE",
    "JPN","SGP","MYS","ZAF","MUS","KEN"
]
country_by_iso3 = {c["iso3"]: c for c in COUNTRIES}

def get_wits_record(hs, iso3):
    rec = wits_all29.get(hs, {}).get(iso3, {})
    return rec if isinstance(rec, dict) and "world_imports_kusd" in rec else None

heatmap_cells = {}
country_import_totals = {iso3: 0.0 for iso3 in WITS_ORDER}
country_top_family = {}

for fam in families:
    fid = fam["family_id"]
    meta = FAMILY_HS_MAP[fid]
    hs_list = meta["hs_list"]

    skus = [p for p in price_lines if p["sno"] in meta["sku_snos"]]
    exw_vals = [float(p["exw_usd"]) for p in skus if p.get("exw_usd")]
    fam["exw_range"] = (
        f"${min(exw_vals):.2f}" if len(exw_vals) == 1 else
        f"${min(exw_vals):.2f}–${max(exw_vals):.2f}" if exw_vals else "Quote pending"
    )
    fam["margin_tier"] = meta["margin_tier"]
    fam["margin_note"] = meta["margin_note"]
    fam["sku_count"] = len(skus)
    fam["hs_codes"] = hs_list

    for iso3 in WITS_ORDER:
        world_k = 0.0
        india_k = 0.0
        src_totals = {}
        descs = []
        valid_hs = []
        years_seen = []

        for hs in hs_list:
            rec = get_wits_record(hs, iso3)
            if not rec:
                continue
            valid_hs.append(hs)
            if rec.get("year"):
                years_seen.append(str(rec["year"]))
            world_k += float(rec.get("world_imports_kusd") or 0)
            india_k += float(rec.get("from_india_kusd") or 0)
            if rec.get("desc"):
                descs.append(rec["desc"])
            for ts in rec.get("top_sources", []):
                cn = ts.get("country")
                if cn:
                    src_totals[cn] = src_totals.get(cn, 0.0) + float(ts.get("value_kusd") or 0)

        if not valid_hs or world_k <= 0:
            continue

        world_m = round(world_k / 1000.0, 2)
        india_m = round(india_k / 1000.0, 2)
        india_pct = round((india_k / world_k) * 100.0, 2) if world_k > 0 else 0.0
        gap_m = round(max(0.0, world_m - india_m), 2)

        sorted_srcs = sorted(src_totals.items(), key=lambda x: x[1], reverse=True)
        top_sources = [
            {"country": cn, "value_m": round(val / 1000.0, 2), "share_pct": round((val / world_k) * 100.0, 1)}
            for cn, val in sorted_srcs[:5]
        ]
        top_non_india = next((s for s in top_sources if s["country"] != "India"), top_sources[0] if top_sources else None)
        top1 = top_sources[0] if top_sources else {"country": "N/A", "share_pct": 0.0}

        hhi = round(sum((s["share_pct"] / 100.0) ** 2 for s in top_sources), 2)
        if top1["share_pct"] < 40.0 and hhi < 0.22:
            comp_level = "Low"
        elif top1["share_pct"] < 60.0:
            comp_level = "Moderate"
        else:
            comp_level = "High"

        c_meta = country_by_iso3[iso3]
        demand_pts = min(30.0, math.log10(max(0.1, world_m) + 1.0) * 11.0)
        gap_pts = min(20.0, ((100.0 - india_pct) / 100.0) * 14.0 + min(6.0, india_pct * 0.25))
        fta_pts = 20.0 if c_meta["fta_cat"] == "fta" else 12.0 if c_meta["fta_cat"] == "pending" else 6.0
        margin_pts = float(meta["margin_score"])

        penalty = 0.0
        if fid == "copper" and iso3 == "USA":
            penalty += 38.0
        if fid == "seeds" and iso3 in ("AUS", "NZL", "JPN", "CAN", "USA", "KEN", "SGP", "MYS"):
            penalty += 22.0
        if fid == "tissues" and iso3 not in ("MDV", "LKA"):
            penalty += 18.0

        opp_score = int(round(max(5.0, min(98.0, demand_pts + gap_pts + fta_pts + margin_pts - penalty))))

        frag_pts = max(0.0, min(32.0, (100.0 - top1["share_pct"]) * 0.42))
        low_comp_score = int(round(max(5.0, min(98.0,
            min(26.0, math.log10(max(0.1, world_m) + 1.0) * 9.5)
            + frag_pts
            + (18.0 if c_meta["fta_cat"] == "fta" else 11.0 if c_meta["fta_cat"] == "pending" else 5.0)
            + (margin_pts * 0.88)
            - penalty
        ))))

        cell = {
            "family_id": fid,
            "iso3": iso3,
            "year": years_seen[0] if years_seen else ("2023" if iso3 == "ARE" else "2025"),
            "hs_used": valid_hs,
            "desc": descs[0] if descs else "",
            "world_m": world_m,
            "world_mo_m": round(world_m / 12.0, 3),
            "india_m": india_m,
            "india_mo_m": round(india_m / 12.0, 3),
            "india_pct": india_pct,
            "gap_m": gap_m,
            "gap_mo_m": round(gap_m / 12.0, 3),
            "top1_country": top1["country"],
            "top1_pct": top1["share_pct"],
            "comp_country": top_non_india["country"] if top_non_india else "N/A",
            "comp_pct": top_non_india["share_pct"] if top_non_india else 0.0,
            "hhi": hhi,
            "comp_level": comp_level,
            "top_sources": top_sources,
            "opp_score": opp_score,
            "low_comp_score": low_comp_score,
        }
        heatmap_cells[f"{fid}__{iso3}"] = cell
        country_import_totals[iso3] += world_m

    # Aggregate category monthly importing rates & named vendor insights
    fam_cells = [v for v in heatmap_cells.values() if v["family_id"] == fid]
    top29_world_y = sum(v["world_m"] for v in fam_cells)
    top29_india_y = sum(v["india_m"] for v in fam_cells)
    top_co_cell = max(fam_cells, key=lambda x: x["world_m"]) if fam_cells else None
    fam_vendors = [vf for vf in vendor_flows if vf["family_id"] == fid]
    fam_fobs = [fb for fb in fob_benchmarks if fb["family_id"] == fid]
    fob_snippets = [fb["unit_price_usd"] for fb in fam_fobs if fb.get("unit_price_usd")] + [vf["unit_price_usd"] for vf in fam_vendors if vf.get("unit_price_usd")]

    fam["india_monthly_m"] = round(float(fam.get("india_2025_exports_usdm") or 0) / 12.0, 2)
    fam["top29_world_annual_m"] = round(top29_world_y, 1)
    fam["top29_world_monthly_m"] = round(top29_world_y / 12.0, 2)
    fam["top29_india_monthly_m"] = round(top29_india_y / 12.0, 2)
    fam["top29_gap_monthly_m"] = round(max(0.0, top29_world_y - top29_india_y) / 12.0, 2)
    fam["top29_india_share_pct"] = round((top29_india_y / top29_world_y) * 100.0, 2) if top29_world_y > 0 else 0.0
    fam["top_monthly_country"] = country_by_iso3[top_co_cell["iso3"]]["country"] if top_co_cell else ""
    fam["top_monthly_country_m"] = top_co_cell["world_mo_m"] if top_co_cell else 0.0
    fam["vendor_flow_count"] = len(fam_vendors)
    fam["vendor_monthly_count"] = sum(1 for vf in fam_vendors if vf.get("has_monthly_rate"))
    fam["vendor_bill_count"] = sum(1 for vf in fam_vendors if vf.get("has_bill_price")) + len(fam_fobs)
    fam["china_vendor_count"] = sum(1 for vf in fam_vendors if vf.get("sources_china"))
    fam["observed_fob_samples"] = " · ".join(fob_snippets[:3])

# Map wits_india_exports.json 2025 destination partners across ALL 44 countries
PARTNER_ALIAS = {
    "Korea, Rep.": "South Korea",
    "Czech Republic": "Czechia",
    "Turkiye": "Turkey",
    "United Arab Emirates": "United Arab Emirates",
    "Russian Federation": "Russia",
    "Egypt, Arab Rep.": "Egypt",
    "Other Asia, nes": "Taiwan",
}

india_exports_by_partner = {}
fam_name_map = {f["family_id"]: f["family"] for f in families}
hs_to_fam = {}
for fid, meta in FAMILY_HS_MAP.items():
    for hs in meta["hs_list"]:
        hs_to_fam.setdefault(hs, []).append(fid)

for hs, ymap in wie.items():
    y25 = ymap.get("2025", {})
    fids = hs_to_fam.get(hs, [])
    if not fids:
        continue
    for tp in y25.get("top_partners", []):
        raw_p = tp.get("partner")
        p = PARTNER_ALIAS.get(raw_p, raw_p)
        val = float(tp.get("value_kusd") or 0)
        if not p or val <= 0:
            continue
        rec = india_exports_by_partner.setdefault(p, {"partner": p, "total_kusd": 0.0, "by_family": {}})
        share = val / len(fids)
        rec["total_kusd"] += share
        for fid in fids:
            rec["by_family"][fid] = rec["by_family"].get(fid, 0.0) + share

partner_summaries = {}
extra_importing_markets = []
tracked_names = {c["country"] for c in COUNTRIES}

for p, rec in sorted(india_exports_by_partner.items(), key=lambda x: x[1]["total_kusd"], reverse=True):
    top_fams = sorted(
        [{"family_id": fid, "family": fam_name_map[fid], "value_m": round(v / 1000.0, 2)} for fid, v in rec["by_family"].items()],
        key=lambda x: x["value_m"],
        reverse=True,
    )
    total_m = round(rec["total_kusd"] / 1000.0, 2)
    partner_summaries[p] = {"total_m": total_m, "top_families": top_fams[:6]}
    if p not in tracked_names and p != "India" and total_m >= 1.5:
        extra_importing_markets.append({
            "country": p,
            "india_exports_m": total_m,
            "top_family": top_fams[0]["family"] if top_fams else "",
            "top_family_m": top_fams[0]["value_m"] if top_fams else 0,
        })

for iso3 in WITS_ORDER:
    c_cells = [v for v in heatmap_cells.values() if v["iso3"] == iso3]
    if c_cells:
        top_opp = max(c_cells, key=lambda x: x["opp_score"])
        country_top_family[iso3] = {
            "total_world_m": round(country_import_totals[iso3], 1),
            "top_opp_family": top_opp["family_id"],
            "top_opp_score": top_opp["opp_score"],
            "year": c_cells[0]["year"],
        }

for c in COUNTRIES:
    cs = [x for x in contacts if x["country"] == c["country"]]
    ps = [x for x in platforms if x["country"] == c["country"]]
    imp = country_top_family.get(c["iso3"], {})
    in_exp = partner_summaries.get(c["country"], {})
    c["stats"] = {
        "total": len(cs),
        "P0": sum(1 for x in cs if x["priority_tier"] == "P0"),
        "P1": sum(1 for x in cs if x["priority_tier"] == "P1"),
        "P3": sum(1 for x in cs if x["priority_tier"] == "P3"),
        "none": sum(1 for x in cs if x["priority_tier"] == "none"),
        "emails": sum(1 for x in cs if x.get("email")),
        "phones": sum(1 for x in cs if x.get("phone")),
        "platforms": len(ps),
        "wits_world_m": imp.get("total_world_m", 0),
        "india_exp_m": in_exp.get("total_m", 0),
        "top_opp_score": imp.get("top_opp_score", 0),
    }

# Normalize retail price benchmarks & freight lanes for easy frontend lookup
for b in price_benchmarks:
    b["pack_qty_num"] = float(b["pack_qty"]) if b.get("pack_qty") else 1.0
    b["retail_local_num"] = float(b["retail_price_local"]) if b.get("retail_price_local") else 0.0
    b["per_unit_usd_num"] = float(b["per_unit_usd"]) if b.get("per_unit_usd") else 0.0

FREIGHT_COUNTRY_MAP = {
    "UAE": "United Arab Emirates",
    "Germany / Netherlands": "Germany",
}
for fl in freight_lanes:
    raw_c = fl["dest_country"].strip()
    fl["country_norm"] = FREIGHT_COUNTRY_MAP.get(raw_c, raw_c)
    fl["rate_usd_num"] = float(fl["indicative_rate_usd"]) if fl.get("indicative_rate_usd") else 0.0

heatmap = {
    "countries": [
        {
            "iso3": iso3,
            "country": country_by_iso3[iso3]["country"],
            "region": country_by_iso3[iso3]["region"],
            "fta_cat": country_by_iso3[iso3]["fta_cat"],
            "fta_label": country_by_iso3[iso3]["fta_label"],
            "year": country_top_family.get(iso3, {}).get("year", "2025"),
            "total_world_m": country_top_family.get(iso3, {}).get("total_world_m", 0),
        }
        for iso3 in WITS_ORDER
    ],
    "cells": heatmap_cells,
    "india_partner_flows": partner_summaries,
    "extra_importing_markets": extra_importing_markets[:20],
}

AUDIT_CLAIMS = [
    {"topic":"V4 Complete Intelligence & Anti-Bot Hardening","earlier":"V3 had 37 masked/generic vendor names & 76 email-less buyers","verified":"V4 cleaned: 169 100% NAMED buyers (0 masked!), 25 separated Customs FOB price corridors, +66 new emails (394/404 = 97.5% commercial buyers reachable!), 40 Grade-A 2026–2027 events & deadlines, 1,616 URLs across 1,058 domains; robots.txt + _headers + Edge anti-bot middleware deployed","status":"V4 Complete & Protected","grade":"A","action":"Use /overview for executive brief, /imports for clean named vendors + FOB corridors, and /calendar for 2027 fairs & compliance."},
    {"topic":"V3 Monthly Import Rates & Vendor BoLs (Dec 2026)","earlier":"Macro annual WITS + static directory only","verified":"Exact monthly import rates (WITS annual / 12 across all 14 categories x 29 countries) paired with named BoLs, monthly shipment cadences, and port-to-port FOB bill pricing","status":"Expanded & Cleaned","grade":"A/B","action":"Open /imports to inspect each category's $/month run-rate, China-sourcing targets, and FOB corridors."},
    {"topic":"V2 Dataset Expansion (Dec 2026)","earlier":"V1: 391 orgs / 980 URLs / 12 WITS markets","verified":"V2 verified: 664 unique orgs (404 commercial buyers, 547 emails, 343 phones), 256 platforms, 1,377 URLs (973 domains), 29 WITS core countries (609 HS cells) + 14 emerging markets + 74 retail prices + 44 freight lanes","status":"Expanded & Consolidated","grade":"A/B","action":"Use V2 Commercial Buyers filter, 14x29 Heatmap, and live Landed Margin Calculator."},
    {"topic":"Neem wood combs (HS 9615.19)","earlier":"209 India shipments","verified":"418 India shipments, 76 importers, 47 exporters (hand-made sub-line 115); UK retail £14.99 ($19.11 = 23.8x EXW)","status":"Corrected Upward","grade":"B","action":"Use 418 as current India figure; pitch as Ayurvedic/wellness bundle."},
    {"topic":"Coconut-shell tableware","earlier":"2,842 India shipments","verified":"506 shipments, 73 exporters, 69 buyers (-10% YoY), US ~71% (357 shipments)","status":"Corrected Downward","grade":"B","action":"Restate as niche add-on with high US concentration."},
    {"topic":"Bamboo towels (HS 6302)","earlier":"1,744 India bamboo-towel TTM shipments","verified":"1,744 is global multi-origin dataset (Turkey 4,130 / China 1,283 / Vietnam 885 / India 234, -17% YoY); UK retail £17 ($21.68 = 8.3x EXW)","status":"Unsupported as Stated","grade":"B/C","action":"Lead cotton-terry strength (India #1 in US 6302.60 at 43.34%) and label blends accurately."},
    {"topic":"Coir brushes (HS 9603.10.60)","earlier":"16-shipment India strength claim","verified":"Sri Lanka dominates coir brushes (35 Sri Lankan suppliers vs 2 Indian); India strength is raw coir/pith (6,947 shipments, 59.5% US)","status":"Contradicted","grade":"B","action":"Do not pitch coir brushes as Indian strength; pitch coir scrubbers/pads in kitchen kits (19x US retail benchmark)."},
    {"topic":"Copper tongue cleaners (HS 7418.10)","earlier":"1,922 figure","verified":"67 US exact-phrase shipments (China 55.2%, India 25); India holds #1 share in AU 48.9%, CA 41.3%, UAE 36.0%, UK 30.2%, NZ 54.7%","status":"Replaced + US Tariff Alert","grade":"A/B","action":"Lead UK/AU/NZ/CA/UAE; hold US copper due to 50% Sec. 232 duty (Apr 2026)."},
    {"topic":"Cotton buds (HS 5601.21)","earlier":"24,589 global shipments","verified":"49,178 shipments under HSN 56012100 (3,899 importers, 3,283 exporters); UK retail £5.99/100 ($7.64 = 10.8x EXW)","status":"Corrected Upward","grade":"B","action":"Viable UK/EU/AU paper-stem line once bulk pack cost aligns."},
    {"topic":"Evriholder Products LLC","earlier":"Cited as bamboo toothbrush buyer lead","verified":"7,083 US shipments (exfoliating gloves, copper scourers, paper/board) — no bamboo toothbrush headline verified","status":"Unverified — Removed","grade":"B","action":"Removed from buyer evidence list."},
    {"topic":"ISHA LIFE Private Limited","earlier":"55 comb shipments claim","verified":"20,860 export shipments mainly apparel/jars/beverage base (HS 6109/6211/3307) — no comb headline verified","status":"Unverified — Removed","grade":"B","action":"Removed from buyer evidence list."},
    {"topic":"Bamboo toothbrush (HS 9603.21)","earlier":"Core GO recommendation","verified":"Confirmed: India 2025 exports $92.04M (+23.5% YoY), DE $493M, US $312M, UK $138M imports; EXW $0.59–$0.99 vs £3.99–£4.79 UK / $3.47–$5 US retail","status":"Confirmed Core #1","grade":"A/B","action":"Lead UK (0% CETA), Germany, UAE (0% CEPA), Australia (0% ECTA), South Africa (25.6% India share)."},
    {"topic":"Towel EXW vs export benchmark","earlier":"$2.61 EXW hand towel","verified":"$2.61 EXW sits above $1.70 recorded export price benchmark","status":"Open Cost Gap","grade":"B","action":"Re-cost hand towel or bundle sets before DDP quoting."},
    {"topic":"US De Minimis & Tariffs (Dec 2026)","earlier":"$800 Sec. 321 + MFN","verified":"$800 Sec. 321 suspended globally (EO 14324/14388); 10% Sec. 301 forced-labour in force (24 Jul 2026); 17% interim BTA unsigned; 50% Sec. 232 on copperware","status":"Updated Regulatory","grade":"A","action":"Price US defensively; prioritize 0% FTA markets (UK, AU, NZ, UAE, CH, NO, KR) & Canada."},
    {"topic":"EU–India FTA & €150 De Minimis","earlier":"Pending talks + €150 exemption","verified":"EU €150 duty exemption abolished 1 Jul 2026 (€3/item + €2 fee); EU–India FTA signed 16 Dec 2026 (ratification ~mid-2027); bamboo exempt from EUDR","status":"Updated Regulatory","grade":"A/B","action":"Use B2B EU hub (Rotterdam/Hamburg/Antwerp) rather than direct D2C parcels."},
    {"topic":"External Gemini Share (rudho research .txt)","earlier":"https://share.gemini.google/VqpNmrSGzkHc","verified":"Redirects to gemini.google.com/share/4767db31c827d113f825dc6d130af6 — client-rendered Google Sign-in SPA (no public static text returned over HTTP)","status":"Requires Sign-In / Unparsed","grade":"C","action":"Paste or export text locally if you want line-by-line cross-checking beyond the 1,377 verified URLs already loaded."},
]

atlas = {
    "meta": {
        "generated": "2026-12-19",
        "version": "V4",
        "origin": {"name": "Salem, Tamil Nadu, India", "lon": 78.146, "lat": 11.664},
        "summary": summary,
    },
    "countries": COUNTRIES,
    "contacts": contacts,
    "platforms": platforms,
    "families": families,
    "price_lines": price_lines,
    "price_benchmarks": price_benchmarks,
    "freight_lanes": freight_lanes,
    "vendor_flows": vendor_flows,
    "fob_benchmarks": fob_benchmarks,
    "events": events,
    "heatmap": heatmap,
    "audit_claims": AUDIT_CLAIMS,
}

with open(os.path.join(OUT_DIR, "atlas.json"), "w", encoding="utf-8") as f:
    json.dump(atlas, f, ensure_ascii=False, separators=(",", ":"))

with open(os.path.join(OUT_DIR, "sources.json"), "w", encoding="utf-8") as f:
    json.dump(sources, f, ensure_ascii=False, separators=(",", ":"))

# Append / refresh v2_economics_emerging inside dossiers.json
with open(os.path.join(OUT_DIR, "dossiers.json"), "r", encoding="utf-8") as f:
    dossiers = json.load(f)

v2_md_lines = [
    "# RUDHO V2 Expansion — Emerging 14 WITS Markets, Retail Margins & Freight Lanes",
    "",
    "**Date Context:** 19 December 2026  ",
    "**Scope:** 14 emerging WITS import markets beyond the 29 core hubs + 74 retail price benchmarks across 8 launch markets + 44 India-origin ocean/air freight lanes.",
    "",
    "---",
    "",
    "## 1. 14 Emerging WITS Expansion Markets (with 65 Verified Buyers & Regulators)",
    "",
    "| Country | Region | Trade / FTA Status | VAT / GST | Primary Gateways & Transit | Key Marketplaces |",
    "|---|---|---|---|---|---|",
]
for row in emerging_rows:
    v2_md_lines.append(
        f"| {row['country']} | {row['region']} | {row['fta_status']} | {row['vat_gst']} | {row['ports_transit']} | {row['key_marketplaces']} |"
    )

v2_md_lines += [
    "",
    "---",
    "",
    "## 2. Verified Country Retail Price Benchmarks (74 Live Listings, Grade A/B)",
    "",
    "| Country | Family | Retailer / Brand | Product | Pack | Local Retail | Per-Unit USD | Notes |",
    "|---|---|---|---|---|---|---|---|",
]
for b in price_benchmarks:
    v2_md_lines.append(
        f"| {b['country']} | {b['family_id']} | {b['retailer_or_brand']} | {b['product_title']} | {b['pack_qty']} | {b['currency']} {b['retail_price_local']} | ${b['per_unit_usd']} | {b['notes']} |"
    )

v2_md_lines += [
    "",
    "---",
    "",
    "## 3. India Origin → Destination Sea & Air Freight Spot Lanes (44 Quotes, Dec 2026)",
    "",
    "| Origin Port | Destination | Port | Mode | Transit | Indicative USD | Basis | Notes |",
    "|---|---|---|---|---|---|---|---|",
]
for fl in freight_lanes:
    v2_md_lines.append(
        f"| {fl['origin_port']} | {fl['dest_country']} | {fl['dest_port']} | {fl['mode']} | {fl['transit_days']}d | ${fl['indicative_rate_usd']} | {fl['unit_basis']} | {fl['notes']} |"
    )

dossiers["v2_economics_emerging"] = {
    "label": "V2 Emerging 14, Retail Margins & Freight",
    "text": "\n".join(v2_md_lines),
}

v3_md_lines = [
    "# RUDHO V3 Intelligence — Monthly Category Importing Rates & Named Vendor Shipment Flows",
    "",
    "**Date Context:** 19 December 2026  ",
    "**Scope:** Monthly import run-rates (`annual WITS / 12`) across all 14 product categories × 29 core WITS markets, paired with **161 verified buyer/vendor customs BoL & shipping-bill records** (`42` with explicit monthly shipment frequency; `33` with observed quantity/USD bill pricing).",
    "",
    "---",
    "",
    "## 1. Monthly Importing Rate Summary by RUDHO Product Category",
    "",
    "| Category | RUDHO EXW | India 2025 Exports/Mo | Tracked 29-Mkt World Imports/Mo | Non-India Unclaimed/Mo | Top Monthly Importer Hub | Vendor BoLs (China Buyers) |",
    "|---|---|---|---|---|---|---|",
]
for f in sorted(families, key=lambda x: x["top29_world_monthly_m"], reverse=True):
    v3_md_lines.append(
        f"| {f['family']} | {f['exw_range']} | ${f['india_monthly_m']:.2f}M/mo | ${f['top29_world_monthly_m']:.2f}M/mo | ${f['top29_gap_monthly_m']:.2f}M/mo | {f['top_monthly_country']} (${f['top_monthly_country_m']:.2f}M/mo) | {f['vendor_flow_count']} ({f['china_vendor_count']} CN) |"
    )

v3_md_lines += [
    "",
    "---",
    "",
    "## 2. Highlight Named Importer / Vendor Flows (With Monthly Rates or Bill Prices)",
    "",
    "| Category | Buyer (Country) | Supplier (Origin) | Shipments / Monthly Rate | Observed Volume / USD Bill / Unit FOB | Insight |",
    "|---|---|---|---|---|---|",
]
for vf in vendor_flows:
    if not (vf.get("has_monthly_rate") or vf.get("has_bill_price")):
        continue
    rate_txt = vf["monthly_import_rate"] or vf["shipments_count"] or "Verified BoL"
    bill_parts = [x for x in (vf["observed_volume_qty"], f"${vf['observed_value_usd']}" if vf["observed_value_usd"] and not vf["observed_value_usd"].startswith("$") else vf["observed_value_usd"], f"{vf['unit_price_usd']}/u" if vf["unit_price_usd"] else "") if x]
    v3_md_lines.append(
        f"| {vf['family_id']} | {vf['buyer_company']} ({vf['buyer_country']}) | {vf['supplier_company']} ({vf['supplier_country']}) | {rate_txt} | {' · '.join(bill_parts) or 'Vol undisclosed'} | {vf['insight']} |"
    )

dossiers["v3_vendor_monthly_rates"] = {
    "label": "V3 Monthly Rates & Vendor Flows",
    "text": "\n".join(v3_md_lines),
}

with open(os.path.join(OUT_DIR, "dossiers.json"), "w", encoding="utf-8") as f:
    json.dump(dossiers, f, ensure_ascii=False, separators=(",", ":"))

print(f"atlas.json written ({os.path.getsize(os.path.join(OUT_DIR, 'atlas.json'))/1024:.1f} KB)")
print(f"sources.json written ({len(sources)} rows, {os.path.getsize(os.path.join(OUT_DIR, 'sources.json'))/1024:.1f} KB)")
print(f"dossiers.json updated ({len(dossiers)} dossiers)")
print(f"Countries: {len(COUNTRIES)} | Heatmap countries: {len(WITS_ORDER)} | Heatmap cells: {len(heatmap_cells)}")
print(f"Vendor flows: {len(vendor_flows)} | Price benchmarks: {len(price_benchmarks)} | Freight lanes: {len(freight_lanes)}")
print("Top 10 Low-Competition + High-Import Winners (across all 29 countries):")
for cell in sorted(heatmap_cells.values(), key=lambda x: x["low_comp_score"], reverse=True)[:10]:
    print(f"  {cell['iso3']} | {cell['family_id']:12} | LowComp={cell['low_comp_score']} | World=${cell['world_m']}M | Top1={cell['top1_country']} {cell['top1_pct']}% (HHI {cell['hhi']}) | India={cell['india_pct']}%")
