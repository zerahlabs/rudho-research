# Agent 3 Findings — Regulatory, Tariff, Compliance & Incentive Research (RUDHO Sustainable Living)

Research date: 19 December 2026. Scope: US, UK, EU (DE/NL/FR), Australia, Japan, Canada, UAE/Saudi/GCC, Maldives/Sri Lanka, plus India's export-side rules. All facts below are drawn from the 250 sources in `agent3_sources.csv` / `agent3_sources.json` (115 unique domains; 26 query labels across 9 batches, plus follow-ups). Items not verified in retrieved results are marked **not verified**; no rate or legal requirement below is guessed.

Product → HS mapping used for the matrix (working assumptions; broker ruling advised):
neem-wood comb 9615.19; bamboo toothbrush 9603.21; copper tongue cleaner 7418.10.00; bamboo tongue cleaner 4421.99; bamboo hair brush 9603.29; bamboo-blend towels/napkins 6302.60 / 6302.93; bamboo pen 9608.10; seed pen (pen + seeds) 9608.10 + 1209.99; bamboo bottle 9617.00 (alternatively 4421/4419 — **classification not verified**); bamboo-stem cotton buds 5601.21; seed calendar 4910.00; seed balls 1209.99; coconut coir scrubber 5609.00 / 1404.90; natural loofah 4602.19; coconut-shell tableware 1404.90 / 4419.90; neem-wood spoons 4419.90; paper tissues 4818; gift combos per dominant article.

---

## a. Method, coverage and limitations
- Sources were gathered with web search; official primary sources (Federal Register, USTR, USITC HTS, eCFR/APHIS, gov.uk, EUR-Lex, European Commission, DFAT/BICON, Japan Customs/MAFF, CBSA/CFIA, UAE MOET/AD Customs, DGFT/ICEgate/PPQS) were preferred and graded A; secondary professional/trade sites graded B; lower-quality commercial summaries graded C/D.
- Source grades in CSV: A = official/primary; B = reputable secondary; D = commercial aggregator used only as a cross-check (e.g. htsindex.com).
- Gaps deliberately flagged rather than filled: UK single-use plastic cotton-bud rules beyond what is in the CSVs, UK REACH, US FDA prior-notice/food-contact specifics, FTC "Made in USA"/bamboo claim cases, US state plastic-stem cotton-swab bans, Maldives/Sri Lanka import duty specifics (search requests for these returned HTTP 429 rate-limit errors on 19 Dec 2026; coverage for those topics is therefore limited to what was already logged). Treat these as open items.

---

## b. US — tariffs, trade actions and import compliance

### b1. Base 2026 HTS rates (Rev 24 / Rev 23; USITC, primary)
- **9615.19 combs**: 9615.19.20 (valued ≤ $4.50/gross) 9.7¢/gross + 1.3%; 9615.19.40 (> $4.50/gross) 28.8¢/gross + 4.6%; 9615.19.60 (other) 11% (hts.usitc.gov Chapter 96; htsindex.com cross-check).
- **9603.21.00 toothbrushes**: Free (Column 2: 2¢ each + 50%) (hts.usitc.gov Ch. 96; htsindex.com).
- **9603.29.40 other brushes**: 0.2¢ each + 7% (htsindex.com, grade D; USITC confirmation advisable). 9603.10.60 32%, 9603.10.90 10% (htsindex.com).
- **4419.90.11 forks/spoons 5.3%; 4419.90.91 other 3.2%; bamboo 4419.11/12 3.2%; 4419.19.10 5.3%; 4419.19.90 3.2%**; HTS Chapter 44 Note 6 extends "wood" to bamboo (hts.usitc.gov Ch. 44).
- **4421.99 other articles of wood**: general range Free–10.7%; 4421.99.98 3.3% (batch03 rows; USITC).
- **9617.00 vacuum flasks/bottles**: 9617.00.10 7.2%; 9617.00.30/40 6.9%; parts 7.2% (USITC Ch. 96).
- **5601.21.00 cotton buds**: 3.6% (Column 2 40%) (USITC Ch. 56; Rev 23).
- **5609.00 articles of cordage etc.**: 5609.00.10 2.9%; 5609.00.20 Free (vegetable fibres); 5609.00.30 4.5%; 5609.00.40 3.9% (USITC Ch. 56).

### b2. Section 301 — forced-labour action (in force)
- Final action published at **91 FR 47318 (28 Jul 2026), effective 24 Jul 2026**: additional **10% ad valorem** on listed Indian goods under HTS 9903.05.44 (federalregister.gov; USTR press release 23 Jul 2026).
- Exemptions at 9903.05.85–9903.05.92 include Section 232-covered articles, informational materials, donations, baggage, and goods in transit loaded before 24 Jul / entered before 28 Jul 2026 (federalregister.gov).
- Exclusion criteria include raw materials and economy-wide disruptions (USTR).

### b3. Section 301 — structural excess capacity (proposed, not final)
- USTR notice **91 FR 78600 (3 Dec 2026)** proposes **up to 25% net of existing Section 301** (i.e. **17% if the Agreement on Reciprocal Trade/Interim BTA is concluded**); exemptions include Section 232-covered goods. Comments due **5 Jan 2027**; hearing **25 Jan 2027** (federalregister.gov / ustr.gov).
- **Interim BTA**: joint statement at Doral, Florida on **14 Dec 2026** (USTR PDF) confirms "substantial conclusion" of interim Bilateral Trade Agreement negotiations; text still to be prepared for signature/entry into force and final rate not set. PIB (16 Dec 2026) briefed 17% as the lowest rate among competing suppliers. Indian press reported 14–16 Dec 2026 the rate would be finalised only after the USTR investigation and is not expected before early 2027.
- **Takeaway for RUDHO**: today's stack on Indian goods = MFN + 10% (where not exempt). The 17% question is unresolved and is not a signed treaty on 19 Dec 2026.

### b4. Section 232 — copper
- Presidential Proclamation **11021 (2 Apr 2026, effective 6 Apr 2026)** imposes **50% on full entered value** for Annex I-A copper products (incl. **7418.10.00**) and 25% on Annex I-B derivative products; Annex III products at 15% until 31 Dec 2027 (whitehouse.gov / federalregister.gov).
- Proclamation **11032 (1 Jun 2026)** lowers the US-content threshold for "entirely American" exemption from 95% to 85% (whitehouse.gov).
- Copper tongue cleaners under 7418.10.00 are therefore exposed to the 50% copper measure — model this separately from the generic 10% Sec. 301 rate (UA/stacking rules to confirm with broker).

### b5. De minimis / postal
- Section 321 de minimis suspended globally by **EO 14324 (30 Jul 2025, 90 FR 37775)** effective **29 Aug 2025**, continued by **EO 14388 (20 Feb 2026)** (whitehouse.gov / federalregister.gov).
- New postal informal entry process effective **24 Jul 2026**; compliance extension to **20 Jan 2027** for PGA/quota/Ch. 98/Ch. 99/FTA mail entries (CBP).

### b6. US border compliance (APHIS / Lacey / CBP)
- Lacey Act declaration (**PPQ Form 505**): required for plant material if the HTS code is on APHIS's implementation schedule, imported as a **formal entry**, and the entry-type code applies (aphis.usda.gov).
- **Bamboo carve-out**: no Lacey declaration for bamboo products if the bamboo was **cultivated** (planted for commercial harvesting); wild-harvested or unknown-origin bamboo needs a declaration if the HTS code is listed (aphis.usda.gov).
- From **1 Jan 2026** APHIS no longer accepts paper PPQ 505/505B; file via ACE or LAWGS; **Phase VII** began 1 Dec 2024 (aphis.usda.gov).
- Form 505 requires scientific name (genus/species), country of harvest, quantity and % recycled; SUDs cover composite/recycled/reclaimed/pre-amendment material; country of harvest must list all possible countries (APHIS).
- **ACIR (Timber — Fully Processed Wooden Articles and Handicrafts, without bark, all countries)**: no permit required, inspection at entry; wooden handicrafts admissible if machined smooth on ALL sides (incl. ends); commodity examples include bamboo poles, Miswak (toothbrush sticks), baskets; Lacey may still apply (acir.aphis.usda.gov).
- **7 CFR 319.40-5**: completely dry bamboo timber (whole culms/canes) may be imported anywhere in the US subject to inspection; otherwise Guam/CNMI only (ecfr.gov).
- Regulated plant material generally includes seeds, plant products, timber, cotton (not yarn/cloth), wood and wood products — check ACIR first; permits via APHIS eFile (aphis.usda.gov).
- Wood packaging material must meet ISPM 15 treatment/certification (aphis.usda.gov).
- **Not verified**: FDA prior notice / food-contact rules for the seed pen, seed calendar, tableware; FTC "Made in USA"/bamboo claim rules; US state plastic-stem cotton-swab bans.

---

## c. UK — India–UK CETA and UK rules
- **India–UK CETA entered into force 15 July 2026** (Treaty Series No. 30 (2026)); the UK removed tariffs on 99% of Indian goods by value (exclusions: sugar, milled rice, pork, chicken, eggs); India cut tariffs on 90% of lines (gov.uk).
- Rules of Origin (Ch. 3): wholly obtained; product-specific rules with a 7.5–12.5% tolerance in the CETA text; UK importers can use self-certified origin declarations; HMRC registration of exporters for origin declarations; declaration valid 12 months (gov.uk).
- UK Global Tariff / MFN rates for the products in scope and UK plastic cotton-bud rules, UK REACH and UK packaging EPR were **not separately verified** in the logged searches (search quota hit 429); do not assume UK mirrors EU measures except as stated.

---

## d. EU — EUDR, GPSR, SUP, plant health, packaging EPR

### d1. EUDR (deforestation)
- Regulation (EU) 2023/1115 as amended by Regulation (EU) 2025/2650 applies from **30 Dec 2026** for large/medium operators and **30 Jun 2027** for micro/small; newly added products (Delegated Regulation 2026/2102) apply from **30 Dec 2027** (eur-lex.europa.eu).
- **Bamboo-only products are out of scope**: Commission FAQ states bamboo is not "wood" under the EUDR (ec.europa.eu).
- Consolidated text dated 18 Sep 2026; Commission, FIN and Tulli/Maersk communications confirm no further delay.
- **Not verified**: whether any specific neem-wood item (e.g. comb 9615.19) falls inside EUDR Annex I — the FAQ ambiguity on bamboo should not be read across to neem wood; confirm by HS code with EU competent authority before 30 Dec 2026.

### d2. GPSR
- Regulation (EU) 2023/988 applies since **13 Dec 2024** (eur-lex.europa.eu).
- A **responsible person** in the EU is required per Art. 16 (EU manufacturer, importer, authorised representative, or fulfilment service provider); Commission guidelines C/2025/6233; contact details must be on the product/packaging or in distance offers.

### d3. Single-Use Plastics (SUP) Directive
- Directive (EU) 2019/904: market restriction on **plastic cotton-bud sticks** since **3 Jul 2021**; updated 2026 guidelines C(2026) 4302 / C 2026/4813 confirm plastic-stemmed double-tipped cotton buds are covered and non-plastic-stemmed buds excluded; medical-device swabs exempt.
- Bamboo-stem cotton buds (HS 5601.21) are therefore outside the plastic-stem ban; check single-use-packaging labelling/EPR separately.

### d4. EU plant health & wood packaging
- Regulation (EU) 2016/2031 (consolidated 6 Jul 2026) and Regulation (EU) 2019/2072 Annexes XI/XII; phytosanitary certificates required for many plant products, plus additional declarations under Art. 71(2).
- NVWA guidance states the EU plant-health definition of "wood" excludes **bamboo** (a grass, Gramineae) — this matters for wooden-handle products vs bamboo-only goods.
- ISPM 15 wood-packaging/dunnage rules apply to pallets/crates.
- **Not verified**: country-specific import requirements for seeds (1209.99) beyond the general regime; check NVWA/ANSES/Julius Kühn-Institut entry points.

### d5. Packaging EPR
- **Germany**: VerpackDG in force **12 Aug 2026**; authorised representative mandatory from 12 Aug 2026; LUCID registration/volume reporting deadlines 12 Sep and 12 Nov 2026.
- **France**: SYDEREP/IDU registration; Triman and Info-tri labelling; REP emballages professionnels from **1 Jul 2026**.
- **Netherlands**: Verpact; 50,000 kg/year threshold; authorised representative from 12 Aug 2026.
- **PPWR**: Art. 45(3) EU authorised-representative rule; Commission proposal COM(2025) 982 to suspend Art. 45(3); provisional political agreement **1 Dec 2026** but **not adopted** — treat as unresolved for early 2027.

---

## e. Australia — ECTA and biosecurity
- **India–Australia ECTA**: signed 2 Apr 2022, in force **29 Dec 2022** (DFAT/ABF). Preferential duty only for originating goods; claim made at import with a **Certificate of Origin** (DFAT Ch. 4: Art. 4.15 issuance, Art. 4.20 claim, 5-year record retention; Annex 4A minimum data; Annex 3-E style format).
- Tariff staging: ECTA category A immediate; **B5** eliminated in 5 annual instalments, free from 1 Jan of year 5 = **1 Jan 2026** (DFAT guide PDF). Secondary sources report all Australian tariff lines are now duty-free for ECTA-originating Indian goods from 1 Jan 2026 (grade B/C; verify line-by-line on ABF FTA schedule).
- CoO issued by ACCI / Ai Group / Ozdocs; validity 12 months; retrospective claims up to 12 months; digital certificate accepted from India's coo.dgft.gov.in (ABF PDF).
- **DAFF BICON**: mandatory pre-import check for all timber/wood/bamboo; evidence of pest-risk mitigation or approved treatment; illegal-logging due diligence may apply (agriculture.gov.au).
- BICON **"Wooden products"** list (effective 15 Oct 2025, elementPk=2385315): brushes and combs, toothbrushes, wooden cutlery/kitchenware, toys and similar low-risk wooden articles are subject to **minimal biosecurity intervention**, subject to other-material conditions (BICON).
- **Bamboo products** must be dried and not capable of propagation (agriculture.gov.au); check BICON cases "Bamboo products" and "Timber and timber products".
- **Seeds**: most seeds need a phytosanitary certificate, may need an import permit, testing, treatment or PEQ (agriculture.gov.au). "Plant fibre products and seed handicrafts" case covers dried cotton pods, cholla wood and luffa/loofah (BICON).
- ISPM 15 mark required for wood packaging.

---

## f. Japan — tariffs and plant quarantine
- **Japan 2026 tariff (as of 3 Dec 2026)** (customs.go.jp):
  - 9603.21.00 toothbrushes: General **8%**, WTO **6.6%**; EPA columns include Free rates and a 5.28% line; verify India's entitlement under **India–Japan CEPA (in force 1 Aug 2011)**.
  - 9603.29.00 other brushes: General 8% / WTO 6.6%; 9603.10.00 brooms 3% / 2.5%.
- Preference order: preferential (EPA) → WTO → temporary → general (Japan Customs FAQ 1105).
- **Plant quarantine (MAFF)**: seeds, seedlings, fruits, vegetables, grains and wood materials require import inspection; phytosanitary certificate from the exporting NPPO generally required; pre-export inspection for some plants; no import-permit system (MAFF).
- Exemption list (MAFF "Plants not subject to import plant quarantine") includes sawn timber, preservative-treated wood, woodwork, **bamboo work**, furniture/fixtures, lumber packaging, rattan, cork, coir/hard fibres, paper and hechima (loofah) products.
- **Contradiction/ambiguity**: a separate MAFF page on phytosanitary-certificate revisions lists non-compressed/chipped wood and coconut-peat/bamboo agricultural material as requiring a certificate, while the exemption page lists bamboo work as exempt. Treat as line-by-line confirmation required with MAFF/plant quarantine counter for bamboo articles and bamboo packaging; processed bamboo/wood articles that are not propagating material are generally screened out of inspection.
- ISPM 15-compliant, marked wood packaging is exempt from quarantine; unmarked WPM requires declaration/inspection (MAFF FAQ).

---

## g. Canada, UAE, Saudi Arabia/GCC, and India's FTA status

### g1. Canada
- CBSA 2026 Customs Tariff (**T2026-3, effective 1 Dec 2026**): **India is listed with MFN treatment only** (no GPT, no LDCT, no FTA code) — tariff treatment code **002** (cbsa-asfc.gc.ca; tariff-sense.com).
- No India–Canada CEPA in force; Global Affairs registry says not in force; talks reported in final phase but not concluded (indocanada.org).
- Indicative 2026 MFN rates (grade B, kraftbharat.com): cotton bed linen 6302.21 17%; cotton table linen 6302.51 17%; wooden tableware 4419.90 6%; wooden statuettes 4420.19 6%; wooden boxes 4420.90 7%; ceramic tableware 6912.00.90 7%. Official T2026-3 schedule should be consulted line-by-line.
- CFIA **D-98-08** (11th version, effective 1 Apr 2026): wood packaging from outside continental US must be debarked, treated (HT/MB/DH/SF), IPPC-marked; plywood/particle board exempt.
- CFIA **D-02-12**: finished wooden handicrafts of processed wood, bark-free, are exempt; dried, bark-free items with wooden parts ≤1.5 cm exempt; otherwise treatment + phytosanitary certificate required; goods must be pest/soil free.
- Bilingual (English/French) labelling and CFIA plant-health import permits for seeds/plant products: **not verified** in logged searches.

### g2. UAE
- **India–UAE CEPA in force 1 May 2022** (MOET; AD Customs).
- UAE normal customs duty 5% CIF on most goods (alcohol 50%, cigarettes 100%) (u.ae; Dubai Customs).
- Indian-origin goods are exempt from customs duty under CEPA on presentation of a valid **CEPA Certificate of Origin** submitted electronically; Abu Dhabi Customs code **56**; approved-exporter declaration may substitute if adopted.
- **Year 5 = 1 May 2026–30 Apr 2027**: of 7,541 CEPA lines, 5,329 go 5%→0%, 729 already 0%, 149 phased 5%→2.5% (0% from 1 May 2031) (trad.co.in, grade B).
- Origin rules Annex 3B: WO; common rules CTH/CTSH + VA 40% (40% on FOB or 35% on ex-works); de minimis 10% FOB (textiles 7% by weight); direct consignment. CoO issued via DGFT **eCoO 2.0** by EIC/EIAs, EPCH (handicrafts), Coir Board, Textiles Committee etc.; fee **Rs 600**; validity 12 months; retrospective up to 12 months; records 5 years. Self-certification not yet notified (eximsaathi; trad.co.in).

### g3. Saudi Arabia / GCC
- No India–Saudi FTA; GCC common external tariff generally **5% of CIF** (some lines 0%, food lines up to 15% on 51 lines notified 26 Jun 2026), plus **VAT 15%** (ZATCA; EY; launchrocket).
- **SABER**: product certificate for goods under a SASO technical regulation, otherwise self-declaration, plus a **shipment certificate per consignment**; SABER page lists SAR 350 shipment certificate and SAR 500 product certificate; supplier name and CR on label from **1 Oct 2026** for 10 technical regulations (saber.sa; saso.gov.sa).
- India–GCC FTA: talks launched **24 Feb 2026** (raspinternational), while another source says ToR signed **5 Feb 2026** — date conflict, no agreement in force.
- The India–UAE and India–Oman (CEPA from 1 Jun 2026) preferences do **not** apply to Saudi imports.
- Not verified: GCC/Saudi specific duty lines for the RUDHO HS codes; SFDA rules for seeds/edible items.

### g4. India FTA status (as of 19 Dec 2026)
- **In force**: India–UAE CEPA (1 May 2022), India–Australia ECTA (29 Dec 2022), India–EFTA TEPA (1 Oct 2025), India–UK CETA (15 Jul 2026), India–Oman CEPA (1 Jun 2026), India–Japan CEPA (1 Aug 2011), India–Korea CEPA (1 Jan 2010), ASEAN–India AITIGA (1 Aug 2011).
- **Signed, not in force**: India–EU FTA signed **16 Dec 2026** in Brussels (Council authorised signature/provisional application 9 Dec 2026; European Parliament consent pending; provisional application targeted around **summer 2027**).
- **Concluded/announced, text pending**: India–US **interim BTA** — substantial conclusion announced **14 Dec 2026**, not signed, final rates not set; India–New Zealand concluded; Canada talks reported in final phase but not concluded.
- **Under review/negotiation**: AITIGA review (15th Joint Committee Jakarta 6–9 Oct 2026, next in India Jan 2027); India–Korea CEPA upgrade (13th round Aug 2026); India–Japan CEPA review (agreed to accelerate 25 Aug 2026); India–GCC FTA (launched Feb 2026); India–SACU PTA ToR Aug 2026.

---

## h. India export-side rules & incentives (as of Dec 2026)
- **IEC**: 10-character, PAN-based, mandatory for export/import (unless exempt); apply online DGFT (ANF 2A); annual confirmation/update 1 Apr–30 Jun or deactivation (FTP 2023 Ch. 2; DGFT IEC Manual V4.1).
- **AD code**: obtain from bank and register on ICEGATE at each port before shipping bill (exportvidhi; eximium).
- **GST LUT** (Form RFD-11) filed each financial year to export without paying IGST; exports are zero-rated (eximium).
- **RCMC**: via DGFT e-RCMC since 1 Apr 2022; valid 5 years (1 Apr–31 Mar); required for FTP authorisations (AA/EPCG) and benefits, **not required** for duty drawback, RoDTEP or RoSCTL (DGFT Trade Notice 19/2024-25, 4 Oct 2024); **exempt for consignments with FOB ≤ Rs 3,00,000** (DGFT Notification 36/2026-27, 15 Sep 2026). Handicrafts/woodware → **EPCH**; multi-product/no council → FIEO. APEDA fee example Rs 5,000 + GST for 5 years.
- **Shipping bill**: e-filed on ICEGATE by exporter/CHA; carries IEC, AD code, 8-digit HS, scheme codes (RoDTEP/drawback), LUT/IGST status; ends with **Let Export Order** (LEO); mandatory docs: commercial invoice cum packing list, BL/AWB, shipping bill (FTP para 2.06).
- **CoO**: only DGFT-authorised agencies may issue; certificates issued through DGFT's electronic platforms (eCoO 2.0 / Trade Connect); non-preferential CoO fee Rs 200; preferential CoO fee Rs 600; automated verification uses same invoice numbers on CoO and shipping bill.
- **eBRC**: banks upload Inward Remittance Messages (IRMs); exporter self-certifies eBRC on DGFT portal (Trade Notice 33/2023-24, 10 Nov 2023); realisation period **9 months** (12 months if invoiced/settled in INR) for exports from 1 Oct 2026 (FEMA Export/Import Regulations 2026).
- **RoDTEP**: available for DTA, AA, SEZ, EOU exports; rates/caps in Appendix 4R/4RE (% of FOB, value caps; computed on FOB or 1.5× market price, whichever lower); **extended to 31 Dec 2026** by DGFT Notification 41/2026-27 (30 Sep 2026); the 50% rate cut of Notification 60/2025-26 was withdrawn by Notification 66/2025-26 (23 Mar 2026); 1 May 2026 realignment (Notif 15/2026-27) added 142, deleted 50 lines; Budget 2026-27 proposal to fold RoDTEP into Export Promotion Mission is only a proposal; no extension beyond 31 Dec 2026 notified as of 8–18 Dec 2026. Must be claimed in the shipping bill; paid as transferable e-scrip valid 1 year; exclusions: deemed exports, imported/re-exported goods, products with MEP/export duty, restricted goods, non-EDI ports; apparel/made-ups under RoSCTL instead.
- **Duty Drawback**: All Industry Rates (CBIC Notification 77/2023-Customs (N.T.) as amended); brand rate where AIR is nil/absent; claim in shipping bill.
- **Advance Authorisation / EPCG**: AA export within 18 months, min 15% value addition; EPCG export 6× duty saved in 6 years; import within 24 months; RCMC needed.
- **TRACE**: reimburses testing/certification costs — 95% micro/small, 80% medium (intent-to-claim before test).
- **Courier/post exports**: Rs 10 lakh per-consignment cap removed from **1 Apr 2026** (DGFT Notif 67/2025-26; CBIC Circular 17/2026-Customs); drawback, RoDTEP and RoSCTL claimable on courier (CBIC Notif 60/2024-Customs NT) and postal exports (Postal Bill of Export from 15 Jan 2026, CBIC Notif 7/2026 and Circular 1/2026).
- **Phytosanitary certificate**: issued by DPPQS under Plant Quarantine Order 2003 in **ISPM 12** format; online via PQMS; inspection, sampling/lab testing, approved treatments (fumigation, HWT, VHT, irradiation); docs: import permit, export licence, LC/contract, invoice, fumigation cert, BL/AWB.
- **ISPM 15**: wood packaging must be treated and marked by accredited providers.
- **Clarify:** APEDA registration/RCMC is product-specific; for bamboo/wood handicrafts the right council is EPCH, and no RCMC is needed solely to claim RoDTEP/drawback or for sub-Rs 3 lakh consignments.

---

## i. Contradictions & points requiring caution
1. **US tariff on Indian goods**: 10% (in force, forced-labour Sec. 301) vs proposed up to 25% net of existing = 17% with BTA vs 25% without; interim BTA of 14 Dec 2026 is **not signed** and final rate awaits the second USTR investigation (comments 5 Jan 2027, hearing 25 Jan 2027). Do not quote a single "final" US rate.
2. **Section 232 copper**: 50% on full value (Annex I-A incl. 7418.10.00) from 6 Apr 2026, 25% on Annex I-B derivatives, 15% on Annex III to 31 Dec 2027; US-content threshold changed 95%→85% on 1 Jun 2026. Stacking/interaction with Sec. 301 and exemptions (9903.05.85–92 covers Sec. 232 articles) must be checked.
3. **EUDR bamboo**: bamboo-only goods out of scope per Commission FAQ; this does **not** automatically cover neem-wood items — annex listing by HS needs verification.
4. **PPWR Art. 45(3)**: proposal COM(2025) 982 to suspend the EU authorised-representative rule reached provisional agreement 1 Dec 2026 but is not adopted; national schemes (DE/FR/NL) are live or phasing in through 2026.
5. **Japan bamboo plant quarantine**: MAFF exemption list includes "bamboo work" while a MAFF phytosanitary-certificate revision page lists bamboo material/coco peat as requiring certificates; confirm by product with MAFF.
6. **India–GCC FTA dates**: ToR signed 5 Feb 2026 vs talks launched 24 Feb 2026; no FTA in force either way. India–EU FTA signed 16 Dec 2026 but entry into force pending (provisional application targeted ~mid-2027).
7. **Australia ECTA full liberalisation date**: DFAT staging shows B5 elimination from 1 Jan 2026; secondary blogs claim all lines duty-free from that date, but exact line coverage for the RUDHO HS codes was not verified against the ABF schedule.
8. **Grade D sources** (htsindex.com etc.) agree with USITC where checked, but official USITC text controls.

## j. Files
- `agent3_sources.csv` — 250 unique URL rows, 115 domains (columns: url, domain, title, query, what_it_shows, grade).
- `agent3_sources.json` — same 250 records in JSON.
- Working batch files `agent3_batch01.csv` … `agent3_batch09.csv` retained for audit.
