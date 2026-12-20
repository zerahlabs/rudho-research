# Gemini Deep Research, Verified — and a 500-Source Deep Research Run on RUDHO's Export Demand

**Two-part report · 19 December 2026 · Prepared for Zerah Labs (RUDHO Sustainable Living, Salem, Tamil Nadu)**

**How to read this report.** Part A answers a direct question — how does Google's Gemini Deep Research actually work, and can its public claims be verified? — from official documentation, Google's launch posts, an academic deep-research benchmark and independent accuracy studies. Part B then applies the same research method we reconstructed in Part A, using three specialist sub-agents and a logged register of 507 unique sources, to extend and stress-test the earlier RUDHO export demand report (`RUDHO_Export_Demand_Evidence_Report.html`). Confidence labels used throughout: **A** = official primary document (regulator, treaty text, standards body, first-party product documentation); **B** = reputable secondary or commercial data provider; **C** = vendor or consultancy material, or unverifiable snippet; **D** = directionally useful but weak. Every Part B claim carries a grade and a source in `research/sources_master.csv`.

---

# PART A — How Gemini Deep Research Works, and What Survives Verification

## A1. Executive summary

- **Two products share one name.** *Deep Research* is a feature of the Gemini consumer app (launched experimentally in December 2024) and, since December 2025, an agent exposed to developers through the Gemini **Interactions API**. On **21 April 2026** Google replaced the preview with two next-generation agents built on **Gemini 3.1 Pro**: **Deep Research** (optimised for speed and cost, for interactive surfaces) and **Deep Research Max** (extended test-time compute, for asynchronous deep-dive work). Both remain in **public preview on paid API tiers** as of December 2026 (A, Google blog; A, Gemini API docs).
- **What it actually does is observable.** The official documentation describes a five-stage loop — **Plan → Search → Read → Iterate → Output** — executed asynchronously over minutes to hours, returning a structured, cited report. Steering is supported: a plan can be reviewed and edited (collaborative planning), a custom instruction can be passed, and follow-up questions can be asked (A, docs; A, blog).
- **The developer agent is no longer web-only.** It can run Google Search, URL Context, Code Execution, File Search and arbitrary **remote MCP servers** in any combination — including **web access switched off** — and accepts PDFs, CSVs, images, audio and video as grounding input. It natively generates charts and infographics (HTML or Nano Banana 2) and streams thought summaries and outputs in real time (A, docs; A, blog).
- **Benchmark claims are real but must be read carefully.** On the independent DeepResearch Bench (June 2025, 100 PhD-level tasks across 22 fields), Gemini 2.5 Pro Deep Research led on RACE report quality (48.88) with the highest effective-citation count (111.21 per query) while Perplexity Deep Research led citation accuracy (90.24% vs Gemini's 81.44%). For the April 2026 release, Google's published comparison — relayed by a technical write-up as DeepSearchQA **93.3% vs 66.1%** for the December-2024 version, and Humanity's Last Exam **54.6% vs 46.4%** — is plausible but only **medium confidence** here because the primary chart is an image we could not parse (A for the release and qualitative claims; C for the two exact numbers).
- **Independent accuracy research is a warning, not a footnote.** A 2026 study of deep-research outputs (summarised publicly) found that for Gemini 2.5 Pro Deep Research **18.5% of 11,309 cited URLs did not resolve** and **13.3% were "hallucinated"** (no archived snapshot ever existed) — the highest hallucination rate among the models tested — while citing about 113 URLs per query. A separate medical-reference study found Gemini 2.5 Pro returned accurate references only **41%** of the time (ChatGPT-4.1 with search: 51%). These tests cover older model versions and measure URL existence, not claim support, but the lesson is durable: **volume of citations is not accuracy, and every source must be checked** (B, independent studies).
- **Cost is modest but non-zero.** Consumer tiers run from free (Gemini app) to $4.99/month (AI Plus), $19.99/month (AI Pro) and $99.99–$199.99/month (Ultra). The API is pay-as-you-go; third-party tracking of Google's guidance cites roughly **$1–3 per standard task and $3–7 per Max task** at preview rates (C, AI Agent Index, last verified 23 November 2026).
- **Bottom line.** Gemini Deep Research is a genuine multi-step retrieval-and-synthesis agent with transparent, documentable behaviour and strong but unevenly verified accuracy claims. Its mechanics are reproducible with specialist agents, disciplined source logging and an adversarial contradiction register — which is exactly what Part B does, at a scale of 507 unique URLs across 190 domains.

## A2. Timeline of what exists when

| Date | Milestone | Evidence | Confidence |
|---|---|---|---|
| Dec 2024 | Deep Research launches experimentally in the Gemini app; plans before searching, browses many sites, exports a cited report | Google blog, "Try Deep Research and our new experimental model in Gemini"; gemini.google overview | High (A) |
| Dec 2025 | Gemini Deep Research agent released to developers via the Interactions API (Google later calls this "our preview release from December") | Google blog, 21 Apr 2026 ("In December, we released…"); docs list `deep-research-preview-04-2026` | Medium-high (A, retro-dated) |
| 21 Apr 2026 | Deep Research and **Deep Research Max** launched on **Gemini 3.1 Pro**; Max replaces the December preview; public preview on paid Gemini API tiers; MCP, native charts/infographics, collaborative planning, multimodal grounding, real-time streaming | Google blog, "Deep Research Max: a step change for autonomous research agents" | High (A) |
| June 2026 | Interactions API declared generally available and recommended for new projects; server-side state via `previous_interaction_id`; `background=true`; one API for models and agents, including Deep Research | ai.google.dev/gemini-api/docs/interactions | High (A) |
| Dec 2026 | Latest docs: agents `deep-research-preview-04-2026` and `deep-research-max-preview-04-2026`; consumer app draws on Gmail, Drive and Chat, outputs open in Canvas; Gemini 4 models listed in consumer picker (third-party observation, Nov 2026) | Gemini API docs; AI Agent Index | High for docs (A); medium for app model names (C) |

## A3. The research loop: Plan → Search → Read → Iterate → Output

The official Deep Research agent documentation includes a "When to use" comparison that is the clearest published description of the process. Reading it together with the launch blog and the consumer overview, the observable behaviour is:

1. **Plan.** The question is decomposed into a multi-point research plan. In the app the user can edit the plan before execution; in the API **collaborative planning** exposes the plan for review, guidance and approval before the agent continues. This is the single most important control surface: scope is set before any browsing happens (A, docs and blog).
2. **Search.** The agent issues many queries and follows leads across its enabled tools — Google Search and URL Context on the open web, File Search and uploaded files in the user's own corpus, Code Execution for quantitative work, remote MCP servers for gated professional data (financial or market data feeds, internal stores), or any subset with Search disabled entirely (A, docs and blog).
3. **Read.** Pages, PDFs and uploads are opened and read; the agent continues reading beyond the first result layer, which is why one query can consume hundreds of sources (the DeepResearch Bench study measured about 113 cited URLs per report for Gemini 2.5 Pro Deep Research; the app description says "up to hundreds of websites") (B, independent study; C, AI Agent Index).
4. **Iterate.** Gaps are identified and searched again; Google states Deep Research Max "consults significantly more sources" and has been taught to weigh conflicting evidence — an explicit admission that early versions did not do this well (A, blog).
5. **Output.** A long structured report with inline citations, section headings, and — new in April 2026 — charts and infographics generated inline as HTML or via Nano Banana 2. In the app it opens in Canvas for export to Google Docs, or conversion into an Audio Overview, quiz or interactive page (A, blog; B, consumer overview).

**What is not public.** Google does not publish the planner prompt, search-query generator, source-ranking policy, citation-attachment rules or stopping criteria. Claims about internal architecture beyond the stages above would be speculation. Everything asserted here is either in official documentation or in measured external studies.

## A4. The developer surface: Interactions API parameters that matter

| Element | Behaviour | Source |
|---|---|---|
| Agents | `deep-research-preview-04-2026` (speed/efficiency) and `deep-research-max-preview-04-2026` (comprehensiveness, extended test-time compute) | Docs + blog (A) |
| Interface | Deep Research is available **only through the Interactions API**, not `generate_content`; `background=true` is required because runs are long | Docs (A) |
| State | Interactions are stateful; `previous_interaction_id` chains follow-up questions to a finished report | Interactions API docs (A) |
| `agent_config.type` | `"deep-research"` selects the agent | Docs (A) |
| `thinking_summaries` | `"none"` or `"auto"` — live intermediate reasoning summaries | Docs (A) |
| `visualization` | `"auto"` or `"off"` — native charts and infographics inline | Docs (A) |
| `collaborative_planning` | Boolean; returns a plan for review/refinement before execution | Docs + blog (A) |
| Tools | Google Search, URL Context, Code Execution, File Search, remote MCP servers; any combination, including Search off | Docs + blog (A) |
| Inputs | Text plus multimodal grounding: PDFs, CSVs, images, audio, video | Blog (A) |
| Outputs | Long cited report text, native visual assets, streamed thought summaries and partial outputs | Blog (A) |
| Availability | Public preview, paid Gemini API tiers; Google said "soon" for Google Cloud startups/enterprises | Blog (A) |
| Context | Inherits Gemini 3.1 Pro's long context (secondary sources cite 1,048,576 input / 65,536 output tokens) | Secondary (C) |

A caution on secondary tutorials: at least one widely syndicated write-up demonstrates calling `deep-research-max-preview-04-2026` through `generate_content`. The official docs say the agent is Interactions-API-only. Trust the primary documentation; treat tutorial code as unverified.

## A5. The consumer surface: the Gemini app

The app version is the more widely used product and the one most readers will have seen. Verified points, with confidence flags:

- **Availability and cost.** Deep Research is on every Gemini plan including free; paid tiers raise limits and quality. US plan prices seen in November 2026: Google AI Plus $4.99/month, AI Pro $19.99/month, AI Ultra $99.99/month (5x Pro limits) and $199.99/month (20x Pro limits) (C, AI Agent Index, read from Google's US plans page).
- **Model quality differs by tier.** Per Google's help material relayed by the index, Pro and Ultra subscribers get reports generated with a higher-quality model than free and Plus users; Ultra reports can include charts, diagrams and interactive simulators (C).
- **Runtime and volume.** A report typically takes 5–10 minutes; the app browses "up to hundreds of websites"; users can leave the chat and be notified on completion; daily and concurrent caps apply (C, corroborated by A overview text).
- **Sources beyond the web.** Search is the default and can be turned off; users can add Gmail, Drive and Google Chat content, uploaded files and Gemini Notebook notebooks, then research only their own material. The overview page adds "Gmail, Drive and even Chat" and Canvas interactivity (A, overview; C, index).
- **Known capability gaps.** No access to paywalled academic databases (PubMed full text, Scopus, Web of Science) and no Zotero or Mendeley citation-management integration; the index therefore marks it unsuitable for systematic reviews needing peer-reviewed coverage and points to Elicit/Rayyan for that job (C).
- **Privacy and retention.** Model improvements use activity unless Keep Activity is off; default activity auto-delete is 18 months (adjustable to 3 or 36 months or never); chats already sampled for human review are disconnected from the account and kept up to 3 years; turning Keep Activity off also disables Workspace Connected Apps. SOC 2 Type II, ISO/IEC 27001 and ISO/IEC 42001 scope lists cover the Gemini app; HIPAA applies only within Workspace under a BAA (C).

## A6. Benchmarks: what the numbers say, and what they do not

### A6.1 Independent benchmark — DeepResearch Bench (June 2025)

DeepResearch Bench (Du et al., arXiv:2506.11763) comprises **100 PhD-level research tasks** (50 Chinese, 50 English) across **22 fields**, built by domain experts from patterns in 96,147 real user queries. It scores reports with **RACE** (reference-based, adaptive-criteria evaluation of quality) and **FACT** (effective citation count and citation accuracy). Headline results for deep-research agents:

| Agent | RACE report quality | Effective citations per query | Citation accuracy |
|---|---|---|---|
| Gemini-2.5-Pro Deep Research | 48.88 (leading overall; all four dimensions highest) | 111.21 (highest) | 81.44% |
| OpenAI Deep Research | 46.98 | 40.79 | 77.96% |
| Perplexity Deep Research | 42.25 | 31.26 | 90.24% (highest) |
| Grok Deeper Search | 40.24 | 8.15 | 83.59% |

Read-across: Gemini's early agent was the strongest synthesizer and the most prolific citer, but not the most precise citer — and every agent's reports were still scored below 50 out of a nominal 100 scale by RACE's criteria. The RACE evaluation method itself agreed with human judges 72.56% of the time (human inter-agreement was 68.44%), so benchmark differences of one or two points are not meaningful (A, benchmark site/paper).

### A6.2 Vendor benchmark — Deep Research Max (April 2026)

Google's launch blog publishes a benchmark comparison chart but no extractable text values; the figures below come from a technical write-up that reproduces Google's table (C, medium confidence unless independently confirmed):

| Metric | December-2024 version | Deep Research Max (Apr 2026) | Delta |
|---|---|---|---|
| DeepSearchQA (multi-hop retrieval/reasoning) | 66.1% | 93.3% | +27.2 pp |
| Humanity's Last Exam | 46.4% | 54.6% | +8.2 pp |
| ARC-AGI-2 — base Gemini 3.1 Pro, **not the agent** | 31.1% (Gemini 3 Pro) | 77.1% | 2.5x |

The third row is frequently misreported as an agent score; it is a base-model abstract-reasoning score. Google's qualitative claims for Max — more sources consulted, better handling of conflicting evidence, win-rates against the December version on an internal expert evaluation — are primary (A) but unreviewed and internal.

### A6.3 Independent accuracy evidence (the critical counterweight)

- **Hallucinated URLs in deep-research reports (2026).** A study of commercial models and deep-research agents found that for **Gemini 2.5 Pro Deep Research, 18.5% of 11,309 cited URLs did not resolve** and **13.3% had no archived snapshot at all** ("hallucinated") — the highest rate among models tested; Gemini 2.5 Pro and Flash with plain search were far lower at 4.8% and 4.6%. The agent cited roughly **113 URLs per query**, so the absolute number of bad links per report is material. The study explicitly measures URL existence, not whether the linked source supports the sentence (B, study relayed by Citely, arXiv:2604.03173).
- **Medical reference accuracy (2026).** Across 1,947 references requested on 25 high-citation otorhinolaryngology topics, **ChatGPT-4.1 with web search scored 51% accurate** and **Gemini 2.5 Pro 41%**; fully false references ranged 0–26% across Gemini versions and sessions. Web search helped, but did not solve the problem (B, Medical Science Monitor, PMC12829275).
- **What this means for current agents.** None of these studies tested the April-2026 Max agent or the Gemini 4 generation. They establish a base rate: citation fabrication and citation-claim mismatch are live failure modes, so any report — ours included — must show its sources and flag unverifiable ones. Part B therefore grades every source and lists every contradiction rather than hiding them.

## A7. Verification ledger for Part A

| # | Claim | Primary evidence | Independent check | Verdict |
|---|---|---|---|---|
| 1 | Deep Research launched in Gemini app Dec 2024 | Google blog (Dec 2024) | Consumer overview page | Confirmed (A) |
| 2 | Developer agent exists via Interactions API; two April-2026 preview agents | Gemini API docs; Apr 2026 blog | — | Confirmed (A) |
| 3 | Pipeline is plan, search, read, iterate, cite | Docs "When to use"; blog | Observed behaviour in our replication | Confirmed at interface level (A) |
| 4 | Collaborative planning, thought summaries, visualization toggles | Docs agent_config | Blog | Confirmed (A) |
| 5 | Tools: Search, URL Context, Code Execution, File Search, remote MCP | Docs; blog | Blog names FactSet, S&P Global, PitchBook as MCP partners | Confirmed (A) |
| 6 | Multimodal input and native charts/infographics | Blog | Secondary analysis | Confirmed (A); secondary (C) for token limits |
| 7 | Interactions API GA June 2026, stateful, background | Interactions docs | — | Confirmed (A) |
| 8 | Max uses Gemini 3.1 Pro and extended test-time compute | Blog | Secondary analysis | Confirmed (A) |
| 9 | DeepSearchQA 93.3% and HLE 54.6% | Google chart (image, not parsed) | Secondary reproduction of table | Medium (C) — treat as vendor figure |
| 10 | DeepResearch Bench: Gemini 2.5 Pro DR RACE 48.88, 111.21 effective citations, 81.44% citation accuracy | Benchmark site (paper) | — | Confirmed (A/B) |
| 11 | ~113 URLs cited per query; 18.5% unresolved; 13.3% hallucinated for Gemini 2.5 Pro DR | 2026 study (arXiv:2604.03173) via Citely | Not independently re-coded | Reported (B), figures as published |
| 12 | Gemini 2.5 Pro 41% accurate medical references | Medical Science Monitor 2026 | — | Reported (B) |
| 13 | Free on all app plans; Pro/Ultra higher-quality model; plan prices $4.99/$19.99/$99.99/$199.99 | Google plans page via AI Agent Index | — | Medium (C), verify before budgeting |
| 14 | API cost ~$1–3 typical, ~$3–7 Max per task | Google guidance via AI Agent Index | — | Medium (C), preview pricing may change |
| 15 | 5–10 min typical runtime; no paywalled databases; 18-month default retention | AI Agent Index (verified 23 Nov 2026) | Google overview (sources, Canvas) | Medium (C) for help-centre details |

## A8. Limitations and practical cautions

1. **Citation magnitude is a trap.** A 100+ URL report looks authoritative; the independent data says a meaningful share of those URLs may be dead or invented and an unmeasured share may not support their attached claims. Ask for the source register, not the report.
2. **Paywalls are invisible walls.** The consumer product cannot reach PubMed full text, Scopus or Web of Science, and our own run hit 403/429 blocks on several commercial research and retail sites. Graded, openly readable sources plus official primary documents are the honest substitute.
3. **Session variance.** The medical study found the same prompt returned different references across days. One good run is not a guarantee.
4. **Preview status and shifting prices.** Both API agents are preview features on paid tiers; consumer model names and limits change quickly (Gemini 4 naming appeared in late 2026).
5. **Privacy by default.** Activity is used for model improvement unless disabled; retention settings interact with Workspace connected apps.
6. **Vendor benchmarks are marketing until reproduced.** Internal expert evaluations and image-only charts are not independent evidence.

## A9. How we replicated the method for Part B

We could not call the Gemini Deep Research agent from this environment, so Part B reconstructs its loop with manual controls and better auditability:

| Gemini Deep Research stage | Our execution | What is preserved | What is lost |
|---|---|---|---|
| Plan | Scoped three specialist sub-agents: (1) trade and buyer evidence, (2) market size, pricing, retail and logistics, (3) tariffs, regulation and origin rules. Each was told to log every source with a grade | Explicit division of labour matching the three questions a buyer actually asks | No single editable plan object; no automatic re-planning UI |
| Search | 64+ queries from sub-agent 2 alone, plus sub-agent 1's product-by-product queries and sub-agent 3's statute-by-statute queries; DDG-lite fallback used when the main search API rate-limited | Breadth across trade data, retail pages, carrier quotes, statutes and treaty texts | No Google-internal index; paywalled data unavailable; some sites 403 |
| Read | Full page reads where possible; official PDFs for treaty and regulation text; commercial data only from visible free snippets (and graded accordingly) | Primary documents preferred over summaries | No persistent corpus or semantic retrieval across pages |
| Iterate | A contradiction register: every conflict between sub-agents was re-queried and resolved, or left flagged | Conflicts surface instead of being averaged away | No automated gap-detection loop |
| Output | This report plus `sources_master.csv` (507 unique URLs with title, domain, grade, agents, and what the source shows) | Every claim is traceable to graded evidence | No native generated charts in the API sense |

**Source-base arithmetic.** 708 source rows were logged across the three sub-agents; de-duplication by normalised URL yields **507 unique URLs across 190 domains**. 201 URLs were found by two sub-agents, 306 by one, none by all three. Grades: **A 158, B 185, C 95, D 69**. The concentration is honest: trade-data aggregators dominate (volza.com 95 URLs, zauba.com 31, seair.co.in 17, eximpedia.app 5), followed by law and regulation (eur-lex 16, federalregister.gov 12, htsindex 11, hts.usitc.gov 8, aphis.usda.gov 7, ustr.gov 6). This satisfies "500+ websites" at URL level; at domain level it is 190 distinct domains, and the report says so plainly.

---

# PART B — RUDHO Export Demand: 500-Source Deep Research Update

## B1. Executive summary — what changed since the first report

The core verdict of the earlier report survives contact with 507 sources, but four things changed materially:

1. **The evidence base roughly tripled and several earlier data points were wrong.** The neem-comb India shipment count doubled (209 → **418** with 76 importers and 47 exporters); coconut-shell India exports are **506 shipments, not 2,842**; the "1,744 bamboo-towel TTM shipments" figure was unsupported globally and, in a narrower dataset, is 174 tracked bamboo-towel shipments; the coir-brush claim was contradicted by Sri Lanka-dominated brush data; the copper tongue-cleaner "1,922" figure was not found, but **67 US exact-phrase shipments, 29 exporters to the US with China on 55.2%, and 25 Indian shipments** were. Cotton-bud global shipment count is **49,178** (HSN 56012100), not 24,589. Details and actions in B3.
2. **The US tariff picture became more dangerous, then slightly less so — but it is not settled.** The forced-labour Section 301 tariff of **10% is in force since 24 July 2026** (CBP guidance heading 9903.05.44). A separate USTR notice of **3 December 2026 proposes up to 25%** on Indian goods, reducible to **17% if an interim trade agreement is signed**. On **14–15 December 2026** the two sides announced "substantial conclusion" of an interim agreement at the G20 in Miami, with textiles, leather, home decor, toys and glassware among advantaged lines — but it is **unsigned**, with 3–4 months expected to signature and entry into force. Planning must use the 10% in-force rate, stress-test 17% and 25%, and not book the deal until it is in force (A, CBP; B, Business Standard).
3. **The regulatory map is friendlier in three places and stricter in others.** UK–India **CETA entered into force 15 July 2026** (99% of tariff lines duty-free, with exclusions); Australia's **ECTA is in force (since 29 December 2022)** with staging reported at duty-free from 1 January 2026; **EUDR does not cover products made solely from bamboo**, and applies from 30 December 2026 (micro/small 30 June 2027). Against that: EU GPSR has applied since 13 December 2024, the EU plastic-stemmed cotton-bud ban since 3 July 2021, French professional packaging EPR from 1 July 2026, and an **India–EU FTA was signed on 16 December 2026 but is not in force** — European Parliament consent is pending, with provisional application targeted around summer 2027 (B, Civique/PIB brief; verify before relying on it).
4. **The unit economics now have numbers behind them.** Live carrier quotes (16 December 2026): 40'HC Mumbai (Nhava Sheva) → New Jersey **$6,268–7,519** for 15,876 kg (≈$0.39–0.47/kg, 31–49 days); Chennai → New Jersey **$10,966–11,967**; LCL 454 kg $756–1,305; air 454 kg $6,399–6,631. Distributor costs are steep: UNFI and KeHE take a mid-teens-to-20% margin off wholesale (up to ~30% for smaller accounts), and launch-year margin plus allowances and fees can consume a third or more of wholesale. Retail remains 3.5–20x EXW on branded D2C, but recorded export bills on loofah are $0.88–1.15/pc against a $0.49 EXW — so the commodity channel has little headroom while the branded channel does.

**Product verdicts, updated:** unchanged in direction from the first report. Go cores remain **bamboo toothbrushes** (the clearest growth line: India HS 9603.21 exports $92.04M in 2025, +23.5% YoY, India only ~6% of US imports — an open field), **copper tongue cleaners for non-US markets** (India #1 importer share in Australia 48.92%, Canada 41.31%, UK 30.16%; the US is exposed to copper Section 232 risk and Chinese competition), and **bamboo-blend towels** (India #1 in US terry imports at 43.34%; lead UK/Australia, but the $1.70 recorded price vs $2.61 EXW needs cost work). Niche additions stand: neem combs, loofah, coir, coconut-shell tableware. The AVOID call on paper tissues stands because India is simultaneously a top-9 importer and top-6 exporter and Vietnam dominates imports; cotton buds are GO for UK/EU/Australia only.

## B2. Evidence base and grading

- **Rows logged:** 708 across three sub-agents; **unique URLs 507; unique domains 190**.
- **By sub-agent:** Agent 1 (trade and buyers) 197 URLs, 39 domains, grades A 6 / B 125 / C 49 / D 17. Agent 2 (market, pricing, logistics) 261 URLs, 85 domains, grades A 15 / B 140 / C 88 / D 18. Agent 3 (regulation, tariffs, origin) 250 URLs, 115 domains, grades A 147 / B 45 / C 7 / D 51.
- **Overlap:** 201 URLs appear in two agents' registers; 306 in one; zero in all three. Overlap is concentrated in trade-data pages (both Agent 1 and 2 queried Volza/Zauba) and is useful corroboration, not independent confirmation.
- **Concentration warning:** one aggregator (volza.com) accounts for 95 URLs. Volza and Zauba figures are free-snippet, self-reported shipment counts of unknown completeness, and their own pages conflict across time windows. They are graded B for directional evidence only and must never be presented to a buyer as "the market size".
- **Ceiling on evidence:** seven key claims from the earlier report could not be sourced and are now explicitly marked unverified (B9). Several commercial sites returned 403/429; those figures are marked "earlier capture" and downgraded to C/D.

## B3. Corrections to the earlier evidence base

| # | Earlier claim | What the 500-source pass found | Grade / status | Action |
|---|---|---|---|---|
| 1 | Neem wood comb: India 209 shipments | **418 shipments, 76 importers, 47 exporters** (HSN 9615190000); hand-made neem comb sub-line 115 shipments; global wood-comb imports 2,285 shipments with India only 9 as a supplier on one view | B, corrected upward | Use 418 as current India figure; cite the sub-line mix |
| 2 | Coconut shell: India 2,842 shipments | **506 shipments, 73 exporters, 69 buyers, −10%**, US ~71% (357 shipments), Vietnam 84, 67 destinations | B, corrected downward | Restate as niche with US concentration |
| 3 | Bamboo towels: "1,744 TTM shipments" | That figure appears to be total tracked bamboo-towel shipments in a different dataset (origins Vietnam 95, Indonesia 42, Pakistan 14; destinations Korea 100, US 22); another Volza page shows Turkey 4,130, China 1,283, Vietnam 885, **India 234**, total 1,744 with −17% YoY. No evidence of India-origin bamboo-towel volume to the US | B/C, claim unsupported as prior stated | Do not quote 1,744 as Indian demand; pivot to cotton terry dominance (HS 6302.60, India #1 US 43.34%) and label the towel as bamboo-blend |
| 4 | Coir brush: 16-shipment claim | HS 96031060 coconut-fibre brushes: 1,434 shipments to 330 buyers from 42 companies; **Sri Lanka dominates** (Ravi Industries alone 418 shipments, 35 Sri Lankan suppliers vs 2 Indian); separate coir data: India 6,947 shipments, US top destination 4,130 (59.5%) | B, contradicted | Do not present coir brushes as an Indian strength; coir pith/geotextile is where India is #4 global (5.6%) |
| 5 | Copper tongue cleaner: 1,922 figure | Not found. Replaced with: **67 US "copper tongue cleaner" shipments, 29 exporters to US, 637 t, China 55.2% (37 shipments), India 25 shipments**; Pink City Enterprises India 5 shipments 87.3 t; global tongue-cleaner imports 912 shipments, 140 buyers, 160 suppliers; exact-phrase US-bound lines show India-origin copper + stainless steel sets (mixed cartons of ~1,000 boxes) | B, corrected | Use 67 US shipments / India 25 and set-mix insight; never quote 1,922 |
| 6 | Cotton buds: 24,589 global shipments | Volza's most-used HSN 56012100 shows **49,178 shipments, 3,899 importers, 3,283 exporters**; HS 560121 at 8-digit shows 212,661 import shipments across 192 countries | B, corrected upward | Restate; note HSN 56012100 is the plastic-stem-free code and EU ban context matters |
| 7 | Evriholder as a buyer signal | Evriholder has 7,083 US shipments and 6,153 BoLs, top partner Ningbo Raffini; product mix includes exfoliating gloves, copper scourers, paper/board — **no bamboo toothbrush headline found** | B, not evidenced | Remove as a supported buyer lead; keep only as a general housewares importer if re-verified |
| 8 | ISHA LIFE: 55 [shipments] | Isha Life (Coimbatore) has 20,860 export shipments to 682 buyers but top HS codes are apparel (6109/6211/3307); US import landings 325, top products bottles/jars, beverage base, shampoos — **no comb** | B, not evidenced | Remove from buyer evidence |
| 9 | Specific bills: Poland/Maldives/Grenada loofah; cotton-bud bills; 534-pc towel bill | Loofah recorded bills exist in batch snippets (Poland 800 pcs $918.01 = $1.15/pc; Maldives 4,050 pcs $3,634.66 = $0.90/pc; Grenada 1,050 pcs $921.37 = $0.88/pc) but remain internal-summary-grade; cotton-bud and towel-bill specifics were not independently retrieved | C, partially supported | Keep loofah bill prices as indicative; delete towel/cotton-bud bill specifics unless documents obtain |

## B4. Product-by-product verified evidence

| Product | Verified trade evidence | Buyer / channel signals | Local data point | Read-across |
|---|---|---|---|---|
| Bamboo toothbrushes | India HS 9603.21 exports **$92.04M (2025), +23.5% YoY**; US took $15.89M; India share of destination imports only USA 5.96%, AU 5.15%, CA 4.79%, DE 4.71%, UK 3.88%; global bamboo-toothbrush export data 2,778 shipments, China 1,755 (63.2%), 580 buyers | US buyers **Grace Harvest & Assoc LLC** (Tukwila WA; 314 shipments; top partner Shenzhen Dahoc; 20-Oct-2026 bamboo toothbrush/loofah/tongue scraper/cotton swab BoLs) and **Trentham Group LLC / Senzacare** (Seattle; 44 shipments; top partner Ningbo Haishu Ubamboo; recurring HTS 960321) | Seair: 107 US bamboo-toothbrush shipment records to Oct 2026; HS 960321 | Strongest growth line; China incumbents prove category demand; India's tiny share means share-gain upside |
| Copper tongue cleaners | India HS 7418.10 exports **$22.25M (2025), +13.4% YoY**; India #1 share of destination imports: **AU 48.92%, CA 41.31%, UK 30.16%, DE 18.46%, US 28.83%**; US exact-phrase imports 67 shipments, China 55.2%, India 25; global tongue-cleaner imports 912 shipments | Zauba shows 29 exporters to US; Pink City Enterprises (India) 5 shipments 87.3 t; mixed copper + stainless sets in cartons | Volza HSN: 74198090 copper tongue cleaner 347 shipments; 39269099 plastic dominates global volume | Near-monopoly share in AU/CA/UK is the asset; US copper exposure suggests lead non-US |
| Bamboo-blend towels | India #1 in US terry imports (HS 6302.60) at 43.34%; India towels exports 537,200 shipments (30% global), TTM 174,703 (35%) | No new buyer names found; bamboo-labelled niche is Vietnam/Indonesia/Pakistan-led | Earlier EXW $2.61 vs recorded $1.70/pc | GO for UK/Australia under CETA/ECTA; US already #1 share, defend not chase |
| Coir | India 6,947 coir export shipments, 672 exporters, 861 buyers, 51 markets; India #4 globally with 5.6% share; **US top destination 4,130 shipments (59.5%)**; Coir Board 2020-21: 1,163,213 MT worth Rs 3,778.98 cr (+17.6% qty, +37% value); coir "other sorts" (scrubbers) Rs 1,200.96 lakh, US 75.36% of that quantity; coir brushes (HS 96031060) are Sri Lanka-dominated | No new buyer names found; Coir Board export review names US, UK, Australia, Netherlands, Germany as top markets | — | Coir pith and geotextiles are the volume story; brushes are not an Indian strength |
| Neem combs | India 418 shipments, 76 importers, 47 exporters (HSN 9615190000); India wooden hair comb exports 2024 $2.6M, US 38%, UK 14%, DE 4.4%; US wooden-comb imports $132.8M, China 90%, India 0.8% ($1.0M, +82%) | Malaysia and US appear among destinations | Earlier IndiaMART pricing | Small but share-gaining; premium grooming niche |
| Loofah | India HS 4602 exports **$25.26M (2025), −13.8% YoY**; India share of 4602 imports: US 19.96% (#3), CA 5.81%, UK 2.14%, AU 1.87%; global loofah-sponge exports 583 shipments, China 60.9%; India export dataset $195,884 across 46 countries, US 60.79%, Maldives 13.08%, avg $0.59/pc | Recorded bills $0.88–1.15/pc (C); D2C comparable $9.87/pc | EXW $0.49/pc | Commodity channel thin; branded D2C is the only margin story, and category is declining in India's data |
| Coconut-shell tableware | India 506 shipments, 73 exporters, 69 buyers, −10%; US ~71% | 67 destination countries; Vietnam/Russia secondary | — | Niche add-on; US-concentrated |
| Cotton buds | HS 56012100: 49,178 shipments, 3,899 importers, 3,283 exporters; HS 560121 total 212,661 import shipments | Mixed-carton India-origin lines to Saudi/UK visible; EU plastic-stem ban since 3 Jul 2021 | EXW $0.23/pc vs Zauba average $0.08/unit | Paper-stem only; viable UK/EU/AU; price gap must be fixed |
| Paper tissues | HS 4818 imports 82,669 shipments, 11,103 buyers, +66%; Vietnam top importer 22,540; India #9 importer (2,900) and #6 exporter (3,658) | — | — | AVOID stands (import-export churn, Vietnamese dominance) |
| Wooden spoons | India 179 shipments (Jan 22–Apr 24), 86 exporters, 94 buyers, 19 markets; US top 56 (31.3%); India #9 global 1.7% | PW Consulting: wooden spoons market $245.0M (2025) with bamboo 50.02% | — | Small category; add-on for neem-wood story only |

## B5. Market size and price benchmarks

### B5.1 Market-size estimates: use direction, not the point estimate

- **Bamboo toothbrushes:** 2025 estimates range **US$36.67M (TechSci) → US$44.4M (IMARC) → US$106.4M (Mordor) → US$155.54M (Research and Markets, 2024 base) → US$0.9B (Dataintelo, clear outlier)**. Forecast CAGRs cluster at 7.23% (IMARC), 9.9–10.2% (Grand View, TechSci, Insight, R&M) and 12.72% (Mordor). Snippets also surfaced $38,000M/$40.76B figures that are unit or scope errors. Use "low-to-mid double-digit growth, tens-to-low-hundreds of US$ millions" (C for all).
- **Wooden spoons/cutlery:** PW Consulting $245.0M (2025, wooden spoons only, bamboo 50.02%) → $341.29M (2032) at 4.85%; SNS Insider $361.47M (2025, wooden cutlery, spoons 41.63%); FMI $413.6M (2025, wooden cutlery); Persistence $550.1M (2026); SRI $1.87B (2025). Direction: low-to-high single-digit growth; scope definitions differ by up to 8x (C).
- **Loofah:** The Insight Partners puts the loofah market at **US$2.97B by 2031** at 5.6% CAGR (North America 36.8%, without-handle 52%). This is a finished-product consumer market, roughly four orders of magnitude above India's $195,884 recorded raw loofah exports — a reminder not to conflate consumer-market value with export value (C).
- **Bamboo cotton towels:** a report headline "USD 2.97 Bn by 2034" was captured with no further data; do not use (D).

### B5.2 Retail-to-EXW headroom

| Product | Branded retail (verified) | Per-unit retail | RUDHO EXW | Implied multiple |
|---|---|---|---|---|
| Bamboo toothbrush | Wild & Stone (UK) 4-pack **£7.99** (≈£2.00/brush); subscription ~20% off | ~£2.00 | $0.59–0.99 | ~2.5–3.5x |
| Bamboo toothbrush | Brush with Bamboo (US): 4-pack $20, 12-pack $50, 36-pack $125 | $3.47–5.00 | $0.59–0.99 | ~3.5–8x |
| Loofah | Branded D2C comparable (Nat Habit to US, 208 pcs $2,052.19) | $9.87 | $0.49 | ~20x |
| Hand towel | — | — | $2.61 vs recorded export $1.70/pc | below recorded price — cost gap |

### B5.3 Channel economics (US natural retail)

- **Distributors:** UNFI and KeHE each take a base distribution margin commonly **mid-teens to ~20% off wholesale**, rising to **~30% for smaller accounts or harder categories**; both reach 30,000+ retail locations. In a launch year, margin plus allowances and fees can consume **a third or more of wholesale price** (B, The Big Box Broker, updated 12 December 2026).
- **Illustration:** a $1.80 landed cost → $4.00 wholesale → $9.00 retail leaves room, but only just, after launch-year distributor/allowance costs. For RUDHO the actionable reading: enter with a landed cost near or below $1.00 for toothbrushes so a $3.50–4.00 wholesale is sustainable through a distributor.

### B5.4 Freight (live quotes, 16 December 2026)

| Lane / mode | Quote | Unit and transit | Source |
|---|---|---|---|
| 40'HC Mumbai (Nhava Sheva) → New Jersey | $6,268–7,519 (15,876 kg) | ≈$0.39–0.47/kg, 31–49 days | Warp |
| 40'HC Chennai → New Jersey | $10,966–11,967 | — | Warp |
| LCL 2 pallets, 454 kg, Mumbai → NJ | $756–1,305 | $1.67–2.88/kg, 25–27 days | Warp |
| Air 2 pallets, 454 kg | $6,399–6,631 | $14.11–14.62/kg, 1–3 days (reported) | Warp |

Raw Chennai quotes running roughly 1.7x Mumbai for the same destination is the kind of number that should drive a routing decision (Tuticorin/Chennai vs Nhava Sheva, or consolidation). Freight per kg is small relative to retail price for light grooming goods (~18 g toothbrush: ≈$0.008 at $0.43/kg) but matters for ceramics/coconut shell and for LCL trial orders.

### B5.5 Illustrative landed-cost sensitivity (bamboo toothbrush, 18 g, EXW $0.80)

| US duty scenario | Duty rate | Duty per brush | Freight per brush | Indicative landed cost | Wholesale $4.00 leaves |
|---|---|---|---|---|---|
| MFN only (HS 9603.21 is free) | 0% | $0.00 | $0.008 | ≈$0.81 + clearance | ~79% of wholesale |
| Section 301 forced-labour (in force 24 Jul 2026) | 10% | $0.08 | $0.008 | ≈$0.89 + clearance | ~78% |
| Interim BTA headline if signed | 17% | $0.14 | $0.008 | ≈$0.95 + clearance | ~76% |
| USTR proposal (if imposed) | 25% | $0.20 | $0.008 | ≈$1.01 + clearance | ~75% |

Assumptions: duty applied to customs value ≈ EXW plus freight; no insurance/port/clearance line shown; illustrative only, confirm with a customs broker. The point is not the exact cent — it is that a $0.80 EXW toothbrush absorbs even a 25% tariff inside a $4.00 wholesale price, whereas a $2.61 towel against a $1.70 recorded price does not absorb anything.

## B6. Updated regulatory and tariff map

| Market | Change and current state | Grade | Action for RUDHO |
|---|---|---|---|
| United States | Section 301 forced-labour tariff **10% in force since 24 Jul 2026** (9903.05.44; exemptions 9903.05.85–.92; loaded-before-24-Jul exception). USTR notice **3 Dec 2026 proposes up to 25%** excess-capacity tariff, 17% if interim deal. **Interim BTA "substantial conclusion" announced 14–15 Dec 2026** at G20 Miami, headline 17% for eligible goods, textiles/home decor among advantaged lines; unsigned, 3–4 months to entry into force. De minimis ended 29 Aug 2025 (CBP collected >$1B on 246M shipments). Lacey declarations electronic via ACE/LAWGS from 1 Jan 2026; bamboo cultivated carve-out. USITC: 9603.21.00 toothbrushes duty-free MFN; 9603.29.40 0.2¢ each + 7%. | A/B | Price with 10% now and 17–25% stress case; do not promise landed prices based on BTA until it enters force; file Lacey via ACE; plan 9603.21 as MFN-free plus 301 stack |
| US — copper | Section 232 proclamation effective **6 Apr 2026**: **50%** on semi-finished copper products; **25%** on copper-intensive derivative products (10% if ≥95% US-sourced metal); narrow UK/US-origin reductions; inclusions process terminated (Federal Register 2026-06960; CRS IN12614). Gofreight summary (17 Dec 2026): 15% on listed Annex III derivatives until 31 Dec 2027. | A | Get a binding classification/ruling check on copper tongue cleaner (HS 7418.10/7419.80) before US pricing; lead UK/AU/CA where safe |
| European Union | **EUDR: products made solely from bamboo are NOT in scope** (Commission FAQ); wood with bamboo components: bamboo part not subject; applies 30 Dec 2026, micro/small 30 Jun 2027. **GPSR applies since 13 Dec 2024**; non-EU manufacturer needs an EU responsible person (importer becomes responsible person), contact details on product/packaging/online offers. **SUP Directive bans plastic-stemmed cotton buds since 3 Jul 2021** (definition excludes natural unmodified polymers). France professional packaging EPR from 1 Jul 2026 (Décret 2025-1081). GPSR Guidelines final; EPR deadlines DE/FR/NL in 2026. | A | Bamboo lines avoid EUDR due diligence; paper-stem buds only; appoint responsible person and budget packaging EPR |
| United Kingdom | **UK–India CETA entered into force 15 Jul 2026**; ~99% of tariff lines duty-free with exclusions; preference via self-certified origin declaration, Indian CoO or importer's knowledge; origin tolerance 7.5%/12.5% in treaty text. | A | Make UK the lead market; confirm each line's prefix/PSR against Annex 3A before quoting duty-free |
| Australia | **ECTA in force 29 Dec 2022** (ABF notice 2022-52); origin by WO/PSR/CTSH+QVC (35% build-up or 45% build-down); CoO to 6 digits, retrospective tick, digital signature via coo.dgft.gov.in; staging reported duty-free from 1 Jan 2026 — verify per line on FTA portal. Biosecurity: BICON case covers plant fibre products and seed handicrafts (incl. luffa); dried plant material permits may apply. | A/B | Strong #2 market; check BICON permit requirements per SKU |
| Japan | 2026 tariff schedule: 9603.21 toothbrushes General 8%, **WTO 6.6%**, EPA/Zo rates lower (several Free, one 5.28%); 9603.29.00 8%/6.6%; brooms 9603.10 3%. Preferential rate applies where lower. Japan EPA origin rules and phytosanitary rules for wood products apply. | A | Japan is a small niche; quote at 6.6% WTO unless India–Japan EPA origin met |
| Canada | MFN-only (2026 tariff schedule T2026-3; no FTA benefit); CFIA **D-02-12**: bark-free finished wooden handicrafts of processed wood exempt, dried bark-free items with wooden parts ≤1.5 cm etc.; otherwise treatment + phytosanitary certificate. **D-98-08**: wood packaging must be debarked, treated (HT/MB/DH/SF), IPPC-marked; plywood/particle board exempt. | A | Canada viable for copper/towels; neem-wood items need D-02-12 review and ISPM 15 packaging |
| UAE | **India–UAE CEPA in force 1 May 2022**; Indian-origin goods exempt from customs duty; submit CEPA CoO electronically, special code 56, approved-exporter declaration possible, direct transport from India; eCoO 2.0. | A | Lead GCC entry; simple duty-free route with direct shipping |
| Saudi Arabia | GCC common external tariff 5% CIF on most goods (some lines up to 15% from 26 Jun 2026); VAT 15%; **SABER** product and shipment certificates (shipment SAR 350, product SAR 500); supplier name/CR on label from 1 Oct 2026 for 10 technical regulations. India–GCC FTA talks launched Feb 2026, not concluded. | A/B | Budget 5% + 15% VAT + SABER fees; do not assume FTA |
| India — export incentives | **RoDTEP extended to 31 Dec 2026** for DTA, AA, SEZ, EOU at existing Appendix 4R rates (DGFT notification 30 Sep 2026); RCMC exemption for exporters up to Rs 3 lakh (from earlier policy); courier export cap removed 1 Apr 2026; PPQS phytosanitary certification follows ISPM 12, wood packaging ISPM 15. | A | Lock shipment dates inside RoDTEP window; ensure IEC, RCMC (if applicable), phyto and ISPM 15 |
| India–EU | **FTA signed 16 December 2026** by Sefcovic and Goyal; not in force; needs European Parliament consent; Commission targets provisional application around summer 2027. | B (trade press relay) — verify | Treat as medium-term option, not a current tariff basis; quarter-by-quarter review |

## B7. Priorities and action plan (updated)

1. **UK first, now with treaty cover.** CETA in force 15 July 2026 makes the UK the cheapest duty route into a high-retail-price market. Confirm PSR per SKU around bamboo toothbrush, copper tongue cleaner and towel; prepare UK responsible-person/GPSR-equivalent product safety paperwork and UKCA/CE as applicable.
2. **Australia second.** ECTA origin criteria are build-up/build-down-based (35%/45%), which RUDHO can probably meet; check BICON for loofah/plant-fibre items and for wooden combs and spoons.
3. **UAE third.** CEPA CoO code 56 route, direct transport; use as low-friction GCC entry; keep Saudi separate with 5% + 15% VAT + SABER costs.
4. **US: price defensively and hold copper.** Sell bamboo toothbrushes into the 17–25% stress case; US 9603.21 is MFN-free, which helps. Do not build a US copper tongue-cleaner case until the Section 232 derivative list is confirmed against a binding classification. Remove Evriholder and ISHA LIFE from buyer targets; pursue Grace Harvest/Shenzhen Dahoc-type importers and Trentham/Senzacare/Ningbo Ubamboo-type importers as category proof, not as leads to poach.
5. **Fix the dossier before any buyer meeting.** Correct the HS errors (10 distinct fixes already in the first report); remove duplicate SKU ID RUD-CMB-BEB-NLF-02; remove references to the unrelated invoice; resolve the $2.61 towel / $0.23 cotton-bud EXW gaps before quoting; replace unsupported figures (1,744 towels, 1,922 tongue cleaners, 2,842 coconut shell, 16 coir-brush shipments, 24,589 cotton buds) wherever they have been reused in marketing material.
6. **Channel strategy:** enter US natural retail only through a distributor-aware price ladder (landed ≤ ~$1.00 toothbrush; wholesale ~$4.00; expect 15–30% distributor margin plus launch fees ≥ one-third of wholesale in year one). For loofah and other low-EXW/low-bill items, go branded D2C or niche retail — the commodity export bill ($0.88–1.15/pc) cannot carry distributor economics.
7. **Logistics:** quote Chennai/Tuticorin against Nhava Sheva; the Chennai→NJ 40'HC premium (~$11k vs ~$6.3–7.5k) is large enough to justify weekend trucking to Nhava Sheva or consolidation, at least until a Tamil Nadu forwarder matches the lane.

## B8. What would change our minds — monitoring triggers

- **Interim US–India BTA signature and entry into force** (expected within 3–4 months of 14 Dec 2026; headline 17% for eligible goods). Re-run US landed costs the day the text is published; check whether bamboo toothbrushes, copper items and textiles are in the advantaged list.
- **Final USTR Section 301 excess-capacity determination** replacing the 3 Dec 2026 proposal.
- **US Section 232 derivative list** — whether copper tongue cleaners are named; get a binding ruling.
- **India–EU FTA ratification** (provisional application targeted ~summer 2027); do not assume before then.
- **Australia ECTA staging date confirmation** per HS line.
- **Freight**: any Chennai–USEC rate parity move or new direct Tamil Nadu service.
- **Buyer verification**: direct contact with Grace Harvest, Trentham/Senzacare-type importers to confirm current sourcing and volumes.

## B9. Contradictions, unverified claims and how to resolve them

| Claim | Conflict or gap | Status | Resolution test |
|---|---|---|---|
| Neem comb India volume | 209 (earlier) vs 418 (now) | Resolved toward 418, sub-line mix 115 | Quotes from Volza date ranges |
| Coconut shell | 2,842 vs 506 | Resolved toward 506 with −10% | Two independent trade views |
| Bamboo towels | 1,744 TTM vs 174 tracked vs India 234 in a different view | Unresolved; prior use unsupported | Treat towel as cotton-terry-led blend; verify via buyer |
| Coir brushes | 16-shipment India claim contradicted by Sri Lanka-35-suppliers data | Contradicted | Drop as a strength |
| Copper tongue cleaners | 1,922 not found; 67 US exact-phrase / India 25 / China 55.2% | Replaced | Binding classification plus buyer data |
| Cotton buds | 24,589 vs 49,178 (HSN 56012100) | Resolved toward 49,178 | Note chemical vs paper-stem code |
| Evriholder | No bamboo toothbrush headline in 7,083 shipments | Not evidenced | Remove unless confirmed |
| ISHA LIFE | 55 not found; top codes apparel | Not evidenced | Remove |
| Poland/Maldives/Grenada loofah bills | $0.88–1.15/pc visible in summary but not full documents | Partially supported (C) | Request invoice copies before external use |
| Cotton-bud and towel bill specifics | Not retrieved | Unverified | Delete unless documents obtain |
| $2.61 towel vs $1.70 recorded | Real gap; could be spec mix or cost | Open | Costing review and spec comparison |
| Seed balls / bamboo bottles / pens / hair brushes | No new trade data beyond generic HS | Gap | Commission primary research |
| Volza/Zauba concentration | 126 of 507 URLs from two aggregators; counts conflict across pages | Structural limitation | Treat as directional; triangulate with WITS/Comtrade and buyer calls |

---

# Sources appendix

**Part A — primary and independent sources consulted**

- Google blog, "Deep Research Max: a step change for autonomous research agents", 21 April 2026 — https://blog.google/innovation-and-ai/models-and-research/gemini-models/next-generation-gemini-deep-research/
- Google AI for Developers, "Gemini Deep Research agent" and "Interactions API" documentation — https://ai.google.dev/gemini-api/docs/deep-research and https://ai.google.dev/gemini-api/docs/interactions
- Google AI for Developers pricing page — https://ai.google.dev/gemini-api/docs/pricing
- Google blog, "Try Deep Research and our new experimental model in Gemini", December 2024 — https://blog.google/products/gemini/google-gemini-deep-research/
- Gemini app Deep Research overview — https://gemini.google/overview/deep-research
- DeepResearch Bench — https://deepresearch-bench.github.io/ ; arXiv:2506.11763
- Deep-research citation URL study — arXiv:2604.03173, as summarised by Citely, 1 Dec 2026 — https://citely.ai/posts/gemini-citations-accuracy-2026
- Medical reference accuracy study — Medical Science Monitor, 2026 — https://pmc.ncbi.nlm.nih.gov/articles/PMC12829275/
- The AI Agent Index, Gemini Deep Research listing (last verified 23 Nov 2026) — https://theaiagentindex.com/agents/gemini-deep-research
- Secondary technical analysis of Deep Research Max with reproduced benchmark table — https://blog.wentuo.ai/en/google-deep-research-max-gemini-3-1-pro-launch-en.html
- DuckDuckGo HTML/Lite search used as a search fallback while the primary search API was rate-limited

**Part B — full graded source register**

The complete register of 507 unique URLs across 190 domains with title, grade, contributing sub-agent(s) and "what it shows" is published alongside this report as `research/sources_master.csv` and `research/sources_master.json`. A compact table of every source (URL, domain, title, grade, sub-agents) is appended to the HTML edition below. Headline counts: 708 logged rows; 507 unique URLs; 190 domains; grades A 158 / B 185 / C 95 / D 69; 201 URLs shared by two sub-agents; 0 shared by all three. Note on the "500+" claim: this is 507 unique URLs, not 507 independent domains; the domain count is 190, and the register is dominated by trade-data aggregators whose figures are directional and graded B at best.

---

# Appendix — Full graded source register (507 unique URLs, 190 domains)

Full "what it shows" text for each row is in `research/sources_master.csv`. Grades: A primary official, B reputable secondary, C vendor/snippet, D weak. 126 of 507 URLs come from two trade-data aggregators and are directional evidence only.

| # | Domain | Source | Grade | Agents |
|---|---|---|---|---|
| 1 | ayusheximint.com | [Natural Neem Wood Combs - Ayush Exim International](https://ayusheximint.com/product/natural-neem-wood-combs) | C | agent1,agent2 |
| 2 | cgimunich.gov.in | [Trade Queries 2023 - Consulate General of India Munich](https://cgimunich.gov.in/public_files/assets/pdf/munich_18august2024_Trade_Queries_2023.pdf) | A | agent1,agent2 |
| 3 | coirboard.gov.in | [Review of Export of Coir and Coir Products from India 2020-21 - Coir Board](http://coirboard.gov.in/wp-content/uploads/2021/09/Export-Review-2020-21.pdf) | A | agent1,agent2 |
| 4 | congress.gov | [Section 232 National Security Tariffs on Copper Imports (CRS)](https://www.congress.gov/crs-product/IN12614) | A | agent2,agent3 |
| 5 | cybex.in | [Neem Wood Comb Buyers Data Global - Cybex](https://www.cybex.in/global/neem-wood-comb-buyers) | D | agent1,agent2 |
| 6 | data.cic-tp.com | [China 560121 Export Data - CIC Trade Data Pro](https://data.cic-tp.com/sample-data/china/export-data/hs-code/560121) | C | agent1,agent2 |
| 7 | data.cic-tp.com | [India HS Code 63026090 Export Data Sample - CIC-TP](https://data.cic-tp.com/sample-data/india/export-data/hs-code/63026090) | C | agent1,agent2 |
| 8 | data.cic-tp.com | [India 961700 HS Code Import Data - CIC Trade Data Pro](https://data.cic-tp.com/sample-data/india/import-data/hs-code/961700) | C | agent1,agent2 |
| 9 | dripcapital.com | [HSN Code 9617 Vacuum flasks - Drip Capital](https://www.dripcapital.com/hsn-code/9617) | B | agent1,agent2 |
| 10 | en.52wmb.com | [New Origins Accessories Inc Import Data - 52wmb](https://en.52wmb.com/buyer/35132218) | B | agent1,agent2 |
| 11 | en.52wmb.com | [Copperking Homee India Pvt Ltd - 52wmb](https://en.52wmb.com/supplier/73039818) | B | agent1,agent2 |
| 12 | enablenature.net | [Enable Nature (Jaipur) neem comb supplier](https://enablenature.net) | C | agent1,agent2 |
| 13 | environment.ec.europa.eu | [Single-use plastics - Environment - European Commission](https://environment.ec.europa.eu/topics/plastics/single-use-plastics_en) | A | agent2,agent3 |
| 14 | eximdatax.com | [Wooden Hair Comb Imports in India - EximDataX](https://eximdatax.com/trade-data/india/wooden-hair-comb-961519) | A | agent1,agent2 |
| 15 | eximdatax.com | [Wooden Hair Comb Imports in the US - EximDataX](https://eximdatax.com/trade-data/united-states/wooden-hair-comb-961519) | A | agent1,agent2 |
| 16 | eximnext.com | [Neem Wooden Comb with Anti Bacterial Properties - EximNext](https://eximnext.com/product/neem-wooden-comb-with-anti-bacterial-properties) | C | agent1,agent2 |
| 17 | eximpedia.app | [HS Code 560121 export Data Shipment Insights - Eximpedia](https://www.eximpedia.app/hs-code-560121-export-data) | D | agent1,agent2 |
| 18 | eximpedia.app | [HS Code 46021990 Export Import Data - Eximpedia](https://www.eximpedia.app/hs-code/46021990) | B | agent1,agent2 |
| 19 | eximpedia.app | [Bamboo Toothbrush import Data in USA - Eximpedia](https://www.eximpedia.app/product-bamboo-toothbrush-import-data/destination-country-usa) | B | agent1,agent2 |
| 20 | eximpedia.app | [Bamboo Towel Export Data - Eximpedia](https://www.eximpedia.app/product-bamboo-towel-export-data) | B | agent1,agent2 |
| 21 | eximpedia.app | [Tissue Roll import Data HS 481810 from India - Eximpedia](https://www.eximpedia.app/product-tissue-roll-import-data/hs-code-481810/coo-india) | C | agent1,agent2 |
| 22 | eximtradedata.com | [India Imports Vegetable seed HS 12099990 - EximTradeData](https://eximtradedata.com/search/type-import/country-india/product-vegetable-seed/hscode-12099990) | D | agent1,agent2 |
| 23 | exportersindia.com | [Common Seed Balls - Sahaj Impex - ExportersIndia](https://www.exportersindia.com/product-detail/common-natural-seed-balls-4957125.htm) | C | agent1,agent2 |
| 24 | exportgenius.in | [Global 209 Bamboo Toothbrush Importers Jun25-May26 - ExportGenius](https://www.exportgenius.in/global-importers-of-bamboo-toothbrush) | B | agent1,agent2 |
| 25 | exportimportdata.in | [HS Code 560121 Export Data India - ExportImportData](https://www.exportimportdata.in/export-560121-hs-code) | B | agent1,agent2 |
| 26 | federalregister.gov | [Strengthening Actions Taken To Adjust Imports of Aluminum, Steel, and Copper Into the United Stat...](https://www.federalregister.gov/documents/2026/04/09/2026-06960/strengthening-actions-taken-to-adjust-imports-of-aluminum-steel-and-copper-into-the-united-states) | A | agent2,agent3 |
| 27 | filoshaexports.com | [Bamboo Water Bottle 500 ml - Filosha Exports](https://filoshaexports.com/p-bamboo-water-bottle-500-ml.html) | C | agent1,agent2 |
| 28 | filoshaexports.com | [Neem Wood Handle Comb - Extra Fine - Filosha Exports](https://filoshaexports.com/p-neem-wood-handle-comb-extra-fine.html) | C | agent1,agent2 |
| 29 | go4worldbusiness.com | [Seed Balls by Sahaj Impex - go4WorldBusiness](https://www.go4worldbusiness.com/product/view/986987/seed-balls.html) | C | agent1,agent2 |
| 30 | greenbagsindia.co.in | [Bamboo Bottle - GreenBags India](https://greenbagsindia.co.in/bamboo-bottle) | C | agent1,agent2 |
| 31 | importgenius.co.kr | [Trentham Group Llc (dba Senzacare) - ImportGenius](https://www.importgenius.co.kr/importers/trentham-group-llc) | B | agent1,agent2 |
| 32 | importgenius.com | [Evriholder Products LLC - ImportGenius](https://www.importgenius.com/importers/evriholder-products-llc) | B | agent1,agent2 |
| 33 | importgenius.com | [Grace Harvest & Assoc. Llc - ImportGenius](https://www.importgenius.com/importers/grace-harvest-assoc-llc) | B | agent1,agent2 |
| 34 | importgenius.com | [New Origins Accessories Inc - ImportGenius](https://www.importgenius.com/importers/new-origins-accessories-inc) | B | agent1,agent2 |
| 35 | importinfo.com | [EVRIHOLDER PRODUCTS LLC - U.S. Import Activity - ImportInfo](https://www.importinfo.com/evriholder-products-llc) | B | agent1,agent2 |
| 36 | india-export-data.voleba.com | [46021990 Export Data of India - Voleba](https://india-export-data.voleba.com/hscode/india/hs-code-46021990-exports-data.html) | B | agent1,agent2 |
| 37 | indiamart.com | [Tora Neem Wood Kitchen Utensils - IndiaMART](https://www.indiamart.com/proddetail/tora-neem-wood-kitchen-utensils-export-quality-handmade-22599597373.html) | C | agent1,agent2 |
| 38 | linkedin.com | [Dyvora Exim Traders and Consultants LLP - LinkedIn](https://linkedin.com/company/dyvoraexim) | C | agent1,agent2 |
| 39 | linkedin.com | [Sasi International - LinkedIn](https://linkedin.com/company/sasi-international) | C | agent1,agent2 |
| 40 | linkedin.com | [Seedballs.in - LinkedIn](https://linkedin.com/company/seedballs) | C | agent1,agent2 |
| 41 | linkedin.com | [Green Gold Coir Products - LinkedIn](https://linkedin.com/in/green-gold-coir-products-736a0113a) | C | agent1,agent2 |
| 42 | magoint.in | [MAGO International Exim - Bamboo Tooth Brush Exporter Pune](https://www.magoint.in) | C | agent1,agent2 |
| 43 | panjiva.com | [Evriholder Products LLC Buyer Report - Panjiva](https://panjiva.com/Evriholder-Products-Llc/1980317) | C | agent1,agent2 |
| 44 | rishexim.com | [Seed Bomb - Rishexim](https://rishexim.com/product/seed-bomb) | C | agent1,agent2 |
| 45 | seair.co.in | [Copper Tongue Cleaner Export Data HS 74199990 at Karur - Seair](https://www.seair.co.in/%F0%9D%91%AA%F0%9D%92%89%F0%9D%92%82%F0%9D%92%8E%F0%9D%92%90%F0%9D%92%8E%F0%9D%92%8A%F0%9D%92%8D%F0%9D%92%86-export-data/hs-code-74199990/indian-port-karur.aspx) | B | agent1,agent2 |
| 46 | seair.co.in | [Chamomile Export Data HS 96159000 to Netherlands March - Seair](https://www.seair.co.in/%F0%9D%91%AA%F0%9D%92%89%F0%9D%92%82%F0%9D%92%8E%F0%9D%92%90%F0%9D%92%8E%F0%9D%92%8A%F0%9D%92%8D%F0%9D%92%86-export-data/hs-code-96159000/country-netherlands/march.aspx) | B | agent1,agent2 |
| 47 | seair.co.in | [Bamboo Import Data HS 96032900 - Seair](https://www.seair.co.in/bamboo-import-data/hs-code-96032900.aspx) | B | agent1,agent2 |
| 48 | seair.co.in | [Bamboo Import Data HS 96039000 December - Seair](https://www.seair.co.in/bamboo-import-data/hs-code-96039000/december.aspx) | B | agent1,agent2 |
| 49 | seair.co.in | [Bamboo Import Data HS 96081099 - Seair](https://www.seair.co.in/bamboo-import-data/hs-code-96081099.aspx) | B | agent1,agent2 |
| 50 | seair.co.in | [Bath Towel Export Data - Seair](https://www.seair.co.in/bath-towel-export-data.aspx) | C | agent1,agent2 |
| 51 | seair.co.in | [Coir Export Data HS Code and Price - Seair](https://www.seair.co.in/coir-export-data.aspx) | D | agent1,agent2 |
| 52 | seair.co.in | [Copper Tongue Cleaner Export Data HS 74181022 - Seair](https://www.seair.co.in/copper-tongue-cleaner-export-data/hs-code-74181022.aspx) | B | agent1,agent2 |
| 53 | seair.co.in | [HS Code 46021990 Export Data Petrapole Road - Seair](https://www.seair.co.in/export-data-hs-code-46021990/indian-port-petrapole-road.aspx) | B | agent1,agent2 |
| 54 | seair.co.in | [HS Code 56012110 Export Data with Price - Seair](https://www.seair.co.in/export-data-hs-code-56012110.aspx) | B | agent1,agent2 |
| 55 | seair.co.in | [HS Code 56090010 Export Data April - Seair](https://www.seair.co.in/export-data-hs-code-56090010/april.aspx) | B | agent1,agent2 |
| 56 | seair.co.in | [HS Code 960810 Export Data with Price - Seair](https://www.seair.co.in/export-data-hs-code-960810.aspx) | B | agent1,agent2 |
| 57 | seair.co.in | [Seed Export Data - Seair](https://www.seair.co.in/seed-export-data.aspx) | D | agent1,agent2 |
| 58 | seair.co.in | [Bamboo Toothbrush Import Data in USA - Seair](https://www.seair.co.in/us-import/product-bamboo-toothbrush.aspx) | B | agent1,agent2 |
| 59 | seair.co.in | [Tooth Brush Import Data Grace Harvest And Assoc Llc - Seair](https://www.seair.co.in/us-import/product-tooth-brush/i-grace-harvest-and-assoc-llc/e-shenzhen-dahoc-technology-development-co-limited.aspx) | B | agent1,agent2 |
| 60 | seair.co.in | [New origins accessories inc Import Data in USA - Seair](https://www.seair.co.in/us-importers/new-origins-accessories-inc.aspx) | C | agent1,agent2 |
| 61 | seair.co.in | [Wood Export Data HS 44190010 Kolkata Sea - Seair](https://www.seair.co.in/wood-export-data/hs-code-44190010/indian-port-kolkata-sea.aspx) | B | agent1,agent2 |
| 62 | seed-balls.in | [Reign Green - Plantable Seed Ball Exporter, Avinashi](https://www.seed-balls.in) | C | agent1,agent2 |
| 63 | thengacoco.com | [Thenga Coconut Shell Products Exporter - Thenga](https://www.thengacoco.com/en-us/pages/export) | C | agent1,agent2 |
| 64 | thetradevision.com | [Coconut Coir Export Trade Data HS 960310 - TTV](https://www.thetradevision.com/global/coconut-coir-hs-code-960310-export-data) | C | agent1,agent2 |
| 65 | thetradevision.com | [natural loofah import export data - TheTradeVision](https://www.thetradevision.com/global/natural-loofah-import-export-data) | C | agent1,agent2 |
| 66 | tradedata.pro | [China Export Data HS 442191000011 - TradeData.Pro](https://tradedata.pro/trade-database-demo/china/export-data/hs-code/442191000011) | C | agent1,agent2 |
| 67 | tradeindia.com | [Plantable Seedballs - Swaraj Global Trade - TradeIndia](https://www.tradeindia.com/products/plantable-seedballs-c11131657.html) | C | agent1,agent2 |
| 68 | tradeint.com | [India Export Data Ballpoint Pens HS 960810 - TradeInt](https://www.tradeint.com/search/india/export-data/hs-code/960810) | B | agent1,agent2 |
| 69 | tradeint.com | [India HS 961700 Insulated Vacuum Flasks Export Data - TradeInt](https://www.tradeint.com/search/india/export-data/hs-code/961700) | B | agent1,agent2 |
| 70 | tradeint.com | [HS 961700 Import from India Trade Database - TradeInt](https://www.tradeint.com/search/india/import-data/hs-code/961700) | C | agent1,agent2 |
| 71 | tradewheel.com | [Buy Neem Wooden Comb from M.S. EXPORT - Tradewheel](https://www.tradewheel.com/p/neem-wooden-comb-1336974) | C | agent1,agent2 |
| 72 | tridge.com | [Psyllium Seed market overview - Tridge](https://www.tridge.com/market-overview/psyllium-seed) | D | agent1,agent2 |
| 73 | volza.com | [Brothers Coir Mills Pvt Ltd - Volza](https://www.volza.com/company-profile/brothers-coir-mills-pvt-ltd-7676462) | B | agent1,agent2 |
| 74 | volza.com | [Colgate Palmolive Vietnam Ltd - 102 Verified Buyers - Volza](https://www.volza.com/company-profile/colgate-palmolive-vietnam-ltd-115931/export/buyers) | B | agent1,agent2 |
| 75 | volza.com | [Evriholder Products LLC: 3,258 Import Shipments - Volza](https://www.volza.com/company-profile/evriholder-products-llc-2195765/import) | B | agent1,agent2 |
| 76 | volza.com | [Goski Terry Towels - Volza company profile](https://www.volza.com/company-profile/goski-terry-towels-19075695) | C | agent1,agent2 |
| 77 | volza.com | [Isha Life Private Limited - Global Import & Export Profile - Volza](https://www.volza.com/company-profile/isha-life-private-limited-42986315) | C | agent1,agent2 |
| 78 | volza.com | [Isha Life Private Limited: 20,860 Export Shipments - Volza](https://www.volza.com/company-profile/isha-life-private-limited-42986315/export) | B | agent1,agent2 |
| 79 | volza.com | [Xtreme Coir India Private Limited - Volza](https://www.volza.com/company-profile/xtreme-coir-india-private-limited-9531368) | B | agent1,agent2 |
| 80 | volza.com | [Xtreme Coir India 2,000 Export Shipments - Volza](https://www.volza.com/company-profile/xtreme-coir-india-private-limited-9531368/export) | B | agent1,agent2 |
| 81 | volza.com | [India Import & Export Trade Data Dec-26 - Volza](https://www.volza.com/global-trade-data/india-export-import-trade-data) | B | agent1,agent2 |
| 82 | volza.com | [Ayurvedic Products HSN Code used in United States - Volza](https://www.volza.com/hs-codes/search/ayurvedic-products/united-states) | C | agent1,agent2 |
| 83 | volza.com | [Bamboo Toothbrushes HSN Code - Volza](https://www.volza.com/hs-codes/search/bamboo-toothbrushes) | B | agent1,agent2 |
| 84 | volza.com | [Bamboo HSN Code & GST Rate India - Volza](https://www.volza.com/hs-codes/search/bamboo/india) | B | agent1,agent2 |
| 85 | volza.com | [Coir Fiber HSN Code - Volza](https://www.volza.com/hs-codes/search/coir-fiber) | B | agent1,agent2 |
| 86 | volza.com | [Copper Bottle HSN Code - Volza](https://www.volza.com/hs-codes/search/copper-bottle) | B | agent1,agent2 |
| 87 | volza.com | [Cotton Buds HSN Code India - Volza](https://www.volza.com/hs-codes/search/cotton-buds/india) | B | agent1,agent2 |
| 88 | volza.com | [Neem Product HSN Code - Volza](https://www.volza.com/hs-codes/search/neem-product) | B | agent1,agent2 |
| 89 | volza.com | [Neem Wood Comb HSN Code used for Export Import - Volza](https://www.volza.com/hs-codes/search/neem-wood-comb) | B | agent1,agent2 |
| 90 | volza.com | [HSN Code of Neem Wood Comb India - Volza](https://www.volza.com/hs-codes/search/neem-wood-comb/india) | B | agent1,agent2 |
| 91 | volza.com | [Neem Wood HSN Code India - Volza](https://www.volza.com/hs-codes/search/neem-wood/india) | B | agent1,agent2 |
| 92 | volza.com | [Tongue Cleaner HSN Code used for Export Import - Volza](https://www.volza.com/hs-codes/search/tongue-cleaner) | B | agent1,agent2 |
| 93 | volza.com | [Tongue Cleaner HSN Code India - Volza](https://www.volza.com/hs-codes/search/tongue-cleaner/india) | B | agent1,agent2 |
| 94 | volza.com | [Articles of Plastic (HSN 96032100) Buyers Nov-26 - Volza](https://www.volza.com/p/articles-of-plastic/hsn-code-96032100/buyers-directory) | B | agent1,agent2 |
| 95 | volza.com | [Ball Pens Exports from India Oct-26 - Volza](https://www.volza.com/p/ball-pens/export-data/exports-from-india) | B | agent1,agent2 |
| 96 | volza.com | [Bamboo Toothbrushes Exports Nov-26 - Volza](https://www.volza.com/p/bamboo-toothbrushes/export-data) | B | agent1,agent2 |
| 97 | volza.com | [Bamboo Toothbrushes Exports from China Nov-26 - Volza](https://www.volza.com/p/bamboo-toothbrushes/export-data/exports-from-china) | B | agent1,agent2 |
| 98 | volza.com | [Bamboo Toothbrushes Import Data Nov-26 - Volza](https://www.volza.com/p/bamboo-toothbrushes/import-data) | B | agent1,agent2 |
| 99 | volza.com | [Bamboo Toothbrushes Imports in United States Nov-26 - Volza](https://www.volza.com/p/bamboo-toothbrushes/import-data/imports-in-united-states) | B | agent1,agent2 |
| 100 | volza.com | [Global Bath Towels Exports Oct-26 - Volza](https://www.volza.com/p/bath-towels/export-data) | B | agent1,agent2 |
| 101 | volza.com | [Bath Towels Exports from India Nov-26 - Volza](https://www.volza.com/p/bath-towels/export-data/exports-from-india) | B | agent1,agent2 |
| 102 | volza.com | [Global Coconut Bowl Exports Nov-25 - Volza](https://www.volza.com/p/coconut-bowl/export-data) | B | agent1,agent2 |
| 103 | volza.com | [Coconut Shell Exports from India Apr-26 - Volza](https://www.volza.com/p/coconut-shell/export-data/exports-from-india) | B | agent1,agent2 |
| 104 | volza.com | [Cocopeat Exports Nov-26 - Volza](https://www.volza.com/p/cocopeat/export-data) | D | agent1,agent2 |
| 105 | volza.com | [Cocopeat Exports from India Nov-26 - Volza](https://www.volza.com/p/cocopeat/export-data/exports-from-india) | C | agent1,agent2 |
| 106 | volza.com | [Coir Blocks Exports from India May-26 - Volza](https://www.volza.com/p/coir-blocks/export-data/exports-from-india) | C | agent1,agent2 |
| 107 | volza.com | [Coir Brush Imports Nov-26 - Volza](https://www.volza.com/p/coir-brush/import-data) | B | agent1,agent2 |
| 108 | volza.com | [Coir Products trade data - Volza](https://www.volza.com/p/coir-products) | C | agent1,agent2 |
| 109 | volza.com | [Coir Exports from India Oct-26 - Volza](https://www.volza.com/p/coir/export-data/exports-from-india) | B | agent1,agent2 |
| 110 | volza.com | [Global Copper Bottle Exports Oct-26 - Volza](https://www.volza.com/p/copper-bottle/export-data) | B | agent1,agent2 |
| 111 | volza.com | [Copper Bottle Exports from India Nov-26 - Volza](https://www.volza.com/p/copper-bottle/export-data/exports-from-india) | B | agent1,agent2 |
| 112 | volza.com | [Copper Bottle Imports in United States Nov-26 - Volza](https://www.volza.com/p/copper-bottle/import-data/imports-in-united-states) | B | agent1,agent2 |
| 113 | volza.com | [Global Cotton Bath Towels Exports Nov-26 - Volza](https://www.volza.com/p/cotton-bath-towels/export-data) | B | agent1,agent2 |
| 114 | volza.com | [Cotton Buds trade data - Volza](https://www.volza.com/p/cotton-buds) | B | agent1,agent2 |
| 115 | volza.com | [Cotton Buds Buyers HS 48189000 Nov-26 - Volza](https://www.volza.com/p/cotton-buds/hsn-code-48189000/buyers-directory) | C | agent1,agent2 |
| 116 | volza.com | [Global Cotton Swabs Imports Oct-26 - Volza](https://www.volza.com/p/cotton-swabs/import-data) | B | agent1,agent2 |
| 117 | volza.com | [Cotton Towels Exports from India Nov-26 - Volza](https://www.volza.com/p/cotton-towels/export-data/exports-from-india) | D | agent1,agent2 |
| 118 | volza.com | [Global Hair Brush Exports Nov-26 - Volza](https://www.volza.com/p/hair-brush/export-data) | B | agent1,agent2 |
| 119 | volza.com | [Global Hand Towels Exports Nov-26 - Volza](https://www.volza.com/p/hand-towels/export-data) | B | agent1,agent2 |
| 120 | volza.com | [Hand Towels Exports from China Nov-26 - Volza](https://www.volza.com/p/hand-towels/export-data/exports-from-china) | C | agent1,agent2 |
| 121 | volza.com | [HSN Code 46021990 trade data - Volza](https://www.volza.com/p/hsn-code-46021990) | D | agent1,agent2 |
| 122 | volza.com | [HSN 4602 1990 Import Data Oct-26 - Volza](https://www.volza.com/p/hsn-code-46021990/import-data) | B | agent1,agent2 |
| 123 | volza.com | [HSN Code 481810 trade data - Volza](https://www.volza.com/p/hsn-code-481810) | C | agent1,agent2 |
| 124 | volza.com | [HSN 5305 Exports from India Oct-26 - Volza](https://www.volza.com/p/hsn-code-5305/export-data/exports-from-india) | C | agent1,agent2 |
| 125 | volza.com | [HS 560121 Import Data Dec-25 - Volza](https://www.volza.com/p/hsn-code-560121/import-data) | B | agent1,agent2 |
| 126 | volza.com | [HSN 5601210000 trade data - Volza](https://www.volza.com/p/hsn-code-5601210000) | B | agent1,agent2 |
| 127 | volza.com | [HSN 56012100000 trade data - Volza](https://www.volza.com/p/hsn-code-56012100000) | B | agent1,agent2 |
| 128 | volza.com | [HSN 56012100000 Global Exports Dec-25 - Volza](https://www.volza.com/p/hsn-code-56012100000/export-data) | B | agent1,agent2 |
| 129 | volza.com | [Global HSN 6302 6090 Suppliers Oct-26 - Volza](https://www.volza.com/p/hsn-code-63026090/suppliers-directory) | B | agent1,agent2 |
| 130 | volza.com | [Global HSN Code 741810 trade data - Volza](https://www.volza.com/p/hsn-code-741810) | B | agent1,agent2 |
| 131 | volza.com | [HSN 7418 1023 Global Export Data Nov-25 - Volza](https://www.volza.com/p/hsn-code-74181023/export-data) | C | agent1,agent2 |
| 132 | volza.com | [HSN 9603 Exports from India Oct-26 - Volza](https://www.volza.com/p/hsn-code-9603/export-data/exports-from-india) | B | agent1,agent2 |
| 133 | volza.com | [HSN 9603 Imports in France - Volza](https://www.volza.com/p/hsn-code-9603/import-data/imports-in-france) | B | agent1,agent2 |
| 134 | volza.com | [Global HSN 96031060 Suppliers Nov-26 - Volza](https://www.volza.com/p/hsn-code-96031060/suppliers-directory) | B | agent1,agent2 |
| 135 | volza.com | [HS 9615 Exports from India Oct-26 - Volza](https://www.volza.com/p/hsn-code-9615/export-data/exports-from-india) | B | agent1,agent2 |
| 136 | volza.com | [Global Linen Terry Towel Exports Jul-26 - Volza](https://www.volza.com/p/linen-terry-towel/export-data) | C | agent1,agent2 |
| 137 | volza.com | [Global Loofah Sponge Exports Nov-26 - Volza](https://www.volza.com/p/loofah-sponge/export-data) | B | agent1,agent2 |
| 138 | volza.com | [Natural Loofah Exports Nov-26 - Volza](https://www.volza.com/p/natural-loofah/export-data) | B | agent1,agent2 |
| 139 | volza.com | [Global Natural Loofah Suppliers Oct-26 - Volza](https://www.volza.com/p/natural-loofah/suppliers-directory) | B | agent1,agent2 |
| 140 | volza.com | [Neem Wood Imports Nov-26 - Volza](https://www.volza.com/p/neem-wood/import-data) | B | agent1,agent2 |
| 141 | volza.com | [Global Neem Exports Nov-26 - Volza](https://www.volza.com/p/neem/export-data) | C | agent1,agent2 |
| 142 | volza.com | [Seeds Exports Dec-26 - Volza](https://www.volza.com/p/seeds/export-data) | D | agent1,agent2 |
| 143 | volza.com | [Seeds Exports from India Apr-26 - Volza](https://www.volza.com/p/seeds/export-data/exports-from-india) | D | agent1,agent2 |
| 144 | volza.com | [Styling Brush trade data - Volza](https://www.volza.com/p/styling-brush) | C | agent1,agent2 |
| 145 | volza.com | [Tableware Exports from India Nov-26 - Volza](https://www.volza.com/p/tableware/export-data/exports-from-india) | D | agent1,agent2 |
| 146 | volza.com | [Terry Towels Exports from India Oct-26 - Volza](https://www.volza.com/p/terry-towels/export-data/exports-from-india) | B | agent1,agent2 |
| 147 | volza.com | [Global Tissue Papers Exports Oct-26 - Volza](https://www.volza.com/p/tissue-papers/export-data) | B | agent1,agent2 |
| 148 | volza.com | [Global Tissue Papers (HSN 4818) Imports Mar-26 - Volza](https://www.volza.com/p/tissue-papers/hsn-code-4818/import-data) | B | agent1,agent2 |
| 149 | volza.com | [Toilet Tissue Paper Imports Dec-26 - Volza](https://www.volza.com/p/toilet-tissue-paper/import-data) | B | agent1,agent2 |
| 150 | volza.com | [Global Tongue Cleaner trade data - Volza](https://www.volza.com/p/tongue-cleaner) | D | agent1,agent2 |
| 151 | volza.com | [Global Tongue Cleaner Exports Oct-26 - Volza](https://www.volza.com/p/tongue-cleaner/export-data) | B | agent1,agent2 |
| 152 | volza.com | [Global Tongue Cleaner Imports Nov-25 - Volza](https://www.volza.com/p/tongue-cleaner/import-data) | B | agent1,agent2 |
| 153 | volza.com | [Toothbrush Exports from India Nov-26 - Volza](https://www.volza.com/p/toothbrush/export-data/exports-from-india) | B | agent1,agent2 |
| 154 | volza.com | [Global Toothbrush (HSN 9603) Exports Oct-26 - Volza](https://www.volza.com/p/toothbrush/hsn-code-9603/export-data) | B | agent1,agent2 |
| 155 | volza.com | [HSN Code 96032100 toothbrush trade data - Volza](https://www.volza.com/p/toothbrush/hsn-code-96032100) | B | agent1,agent2 |
| 156 | volza.com | [Global Toothbrush Imports Oct-26 - Volza](https://www.volza.com/p/toothbrush/import-data) | B | agent1,agent2 |
| 157 | volza.com | [Toothbrush Imports in Bangladesh Oct-26 - Volza](https://www.volza.com/p/toothbrush/import-data/imports-in-bangladesh) | B | agent1,agent2 |
| 158 | volza.com | [Toothbrush Imports in Switzerland Oct-26 - Volza](https://www.volza.com/p/toothbrush/import-data/imports-in-switzerland) | B | agent1,agent2 |
| 159 | volza.com | [Global Towels Exports Nov-25 - Volza](https://www.volza.com/p/towels/export-data) | C | agent1,agent2 |
| 160 | volza.com | [Towels Exports from India Nov-26 - Volza](https://www.volza.com/p/towels/export-data/exports-from-india) | B | agent1,agent2 |
| 161 | volza.com | [Towels Exports from Turkey Nov-26 - Volza](https://www.volza.com/p/towels/export-data/exports-from-turkey) | D | agent1,agent2 |
| 162 | volza.com | [Global Ultra Green Tea trade data - Volza](https://www.volza.com/p/ultra-green-tea) | D | agent1,agent2 |
| 163 | volza.com | [Global Water Bottle (HSN 9617) Imports Mar-26 - Volza](https://www.volza.com/p/water-bottle/hsn-code-9617/import-data) | B | agent1,agent2 |
| 164 | volza.com | [Global Wood Comb export import trade data - Volza](https://www.volza.com/p/wood-comb) | D | agent1,agent2 |
| 165 | volza.com | [Global Wood Comb Exports Oct-26 - Volza](https://www.volza.com/p/wood-comb/export-data) | B | agent1,agent2 |
| 166 | volza.com | [Global Wood Comb Imports Oct-26 - Volza](https://www.volza.com/p/wood-comb/import-data) | B | agent1,agent2 |
| 167 | volza.com | [Wooden Spoon Exports from India Oct-26 - Volza](https://www.volza.com/p/wooden-spoon/export-data/exports-from-india) | B | agent1,agent2 |
| 168 | whitehouse.gov | [Annexes I-A, I-B, II, III, IV to the Section 232 aluminum/steel/copper proclamation (April 2026)](https://www.whitehouse.gov/wp-content/uploads/2026/04/ANNEXES-I-A-I-B-II-III-IV.pdf) | A | agent2,agent3 |
| 169 | wits.worldbank.org | [WITS: Combs of other materials imports by country 2023](https://wits.worldbank.org/trade/comtrade/en/country/ALL/year/2023/tradeflow/Imports/partner/WLD/product/961519) | A | agent1,agent2 |
| 170 | wits.worldbank.org | [Maldives imports of HS 960321 (toothbrushes) 2023 - WITS](https://wits.worldbank.org/trade/comtrade/en/country/MDV/year/2023/tradeflow/Imports/partner/ALL/product/960321) | A | agent1,agent2 |
| 171 | zauba.com | [Bathing Loofah Import Shipments - Zauba](https://www.zauba.com/bathing-loofah-import-shipments-9za08ljusvqh) | B | agent1,agent2 |
| 172 | zauba.com | [Import Report for Comb - Zauba](https://www.zauba.com/comb-report-8dprnhuik2to) | B | agent1,agent2 |
| 173 | zauba.com | [Copper Tongue Cleaner Exports From India - Zauba](https://www.zauba.com/copper-tongue-cleaner-exports-from-india-b0oqpj6sd23n) | B | agent1,agent2 |
| 174 | zauba.com | [Exporters of Copper Tongue Cleaner - Zauba](https://www.zauba.com/copper-tongue-cleaner-import-shipments-bszwmi4hqndc-exporters) | B | agent1,agent2 |
| 175 | zauba.com | [Copperking Homee India Private Limited Export Shipments - Zauba](https://www.zauba.com/copperking-homee-india-private-limi-plot-export-shipments-6573dxkaz09b) | B | agent1,agent2 |
| 176 | zauba.com | [Cotton Buds imports during 2022 by HS code - Zauba](https://www.zauba.com/cotton-buds-imports-during-2022-by-hs-code-ltwgvjbibi28) | B | agent1,agent2 |
| 177 | zauba.com | [Evriholder Products LLC Import Shipments - Zauba](https://www.zauba.com/evriholder-products-llc-import-shipments-77sy5je8a99h) | B | agent1,agent2 |
| 178 | zauba.com | [Cotton Buds Exports - Zauba](https://www.zauba.com/export-COTTON+BUDS-hs-code.html) | B | agent1,agent2 |
| 179 | zauba.com | [Copper Tongue Cleaner Exports Under Sub Chapter 7419 - Zauba](https://www.zauba.com/export-copper+tongue+cleaner/hs-code-7419-hs-code.html) | B | agent1,agent2 |
| 180 | zauba.com | [Loofah Exports - Zauba](https://www.zauba.com/export-loofah-hs-code.html) | B | agent1,agent2 |
| 181 | zauba.com | [Loofah Imports In Japan - Zauba](https://www.zauba.com/export-loofah/fp-japan-hs-code.html) | B | agent1,agent2 |
| 182 | zauba.com | [Loofah Imports In Malaysia - Zauba](https://www.zauba.com/export-loofah/fp-malaysia-hs-code.html) | C | agent1,agent2 |
| 183 | zauba.com | [Loofah Imports In Maldives - Zauba](https://www.zauba.com/export-loofah/fp-maldives-hs-code.html) | B | agent1,agent2 |
| 184 | zauba.com | [Loofah Imports In South Africa - Zauba](https://www.zauba.com/export-loofah/fp-south-africa-hs-code.html) | C | agent1,agent2 |
| 185 | zauba.com | [Export analysis and trends of loofah - Zauba](https://www.zauba.com/exportanalysis-loofah-report.html) | B | agent1,agent2 |
| 186 | zauba.com | [GRACE HARVEST ASSOC LLC - Zauba](https://www.zauba.com/grace-harvest-assoc-llc-report-3f6gzxhg7kuc) | B | agent1,agent2 |
| 187 | zauba.com | [Hair Brush Export Data From India By Country - Zauba](https://www.zauba.com/hair-brush-export-data-from-india-by-country-zja5twrl07ki) | B | agent1,agent2 |
| 188 | zauba.com | [HS Code 961700 Import Shipments - Zauba](https://www.zauba.com/hs-code-961700-import-shipments-1g8q6e9z3rki) | C | agent1,agent2 |
| 189 | zauba.com | [Import Shipments Of Copper Tongue Cleaner By Country - Zauba](https://www.zauba.com/import-shipments-of-copper-tongue-cleaner-by-country-ucgh4n0qf5wb) | B | agent1,agent2 |
| 190 | zauba.com | [Import Shipments Of Seed One By Country - Zauba](https://www.zauba.com/import-shipments-of-seed-one-by-country-r061fy2wezuo) | D | agent1,agent2 |
| 191 | zauba.com | [Tongue Cleaner Imports - Zauba](https://www.zauba.com/import-tongue-cleaner-hs-code.html) | B | agent1,agent2 |
| 192 | zauba.com | [ISHA LIFE PRIVATE LIMITED (Coimbatore, India) U.S. Import Report - Zauba](https://www.zauba.com/isha-life-private-limited-coimbatore-india-report-3t7twjip61e8) | B | agent1,agent2 |
| 193 | zauba.com | [Isha Life Private Limited Export Shipments - Zauba](https://www.zauba.com/isha-life-private-limited-export-shipments-mriexj29y5in) | B | agent1,agent2 |
| 194 | zauba.com | [ISHA LIFE PRIVATE LIMITED and Similar Exporters - Zauba](https://www.zauba.com/isha-life-private-limited-export-shipments-mriexj29y5in-exporters) | B | agent1,agent2 |
| 195 | zauba.com | [NEW ORIGINS ACCESSORIES INC - Zauba](https://www.zauba.com/new-origins-accessories-inc-report-bfm01tbtjb6l) | B | agent1,agent2 |
| 196 | zauba.com | [Pen exports from India - Zauba](https://www.zauba.com/pen-exports-from-india-35m18geo6ivw) | B | agent1,agent2 |
| 197 | zauba.com | [Pen exports from India by HS code - Zauba](https://www.zauba.com/pen-exports-from-india-by-hs-code-5w2snldtcfjt) | B | agent1,agent2 |
| 198 | zauba.com | [Sponge exports from India - Zauba](https://www.zauba.com/sponge-exports-from-india-5gycdmwirveo) | C | agent1,agent2 |
| 199 | zauba.com | [Tissue Paper exports from India by HS code - Zauba](https://www.zauba.com/tissue-paper-exports-from-india-by-hs-code-083b43wedujb) | B | agent1,agent2 |
| 200 | zauba.com | [Exporters of Towel Made of Bamboos - Zauba](https://www.zauba.com/towel-made-of-bamboos-import-shipments-2ximrgosq3zw-exporters) | B | agent1,agent2 |
| 201 | zauba.com | [XTREME COIR INDIA PRIVATE LIMITED and Similar Exporters - Zauba](https://www.zauba.com/xtreme-coir-india-private-limited-export-shipments-97nj3ys625rp-exporters) | B | agent1,agent2 |
| 202 | 6wresearch.com | [India Oral Care Market (2025-2031) / Trends, Outlook & Forecast - 6Wresearch](https://www.6wresearch.com/industry-report/india-oral-care-market-2020-2026) | C | agent2 |
| 203 | 6wresearch.com | [India Tongue Cleaner Market (2025-2031) / Trends, Outlook & Forecast - 6Wresearch](https://www.6wresearch.com/industry-report/india-tongue-cleaner-market-outlook) | C | agent2 |
| 204 | abf.gov.au | [ABF: How to complete India-Australia ECTA Certificate of Origin](https://www.abf.gov.au/free-trade-agreements/files/How-to-complete-ECTA-COO.pdf) | A | agent3 |
| 205 | abf.gov.au | [ACN 2022/52 Australia-India ECTA entry into force / ABF](https://www.abf.gov.au/help-and-support-subsite/CustomsNotices/2022-52.pdf) | A | agent3 |
| 206 | acir.aphis.usda.gov | [ACIR: Timber - Fully Processed Wooden Articles and Handicrafts (without bark) from All Countries](https://acir.aphis.usda.gov/s/acir-document-detail?Document_Type=Commodity%20Import%20Requirements&rowId=a0jSJ00000W117nYAB) | A | agent3 |
| 207 | adcustoms.gov.ae | [UAE-India CEPA / Abu Dhabi Customs](https://www.adcustoms.gov.ae/en/International-Agreements/Bilateral-Customs-Agreements/UAE---India) | A | agent3 |
| 208 | agriculture.gov.au | [Importing wooden and bamboo articles for non-commercial (personal) use - DAFF](http://www.agriculture.gov.au/import/goods/timber/personal_imports_of_timber_and_wooden_related_articles) | A | agent3 |
| 209 | agriculture.gov.au | [Importing seeds for planting - DAFF](https://www.agriculture.gov.au/biosecurity-trade/import/goods/plant-products/seeds-for-sowing) | A | agent3 |
| 210 | agriculture.gov.au | [Types of timber, bamboo and related products - DAFF](https://www.agriculture.gov.au/biosecurity-trade/import/goods/timber/types) | A | agent3 |
| 211 | agriculture.gov.au | [Importing timber, wooden articles, bamboo and related products - DAFF](https://www.agriculture.gov.au/import/goods/timber) | A | agent3 |
| 212 | agriculture.gov.au | [Types of timber, bamboo and related products (detailed) - DAFF](https://www.agriculture.gov.au/import/goods/timber/types) | A | agent3 |
| 213 | ambiente.messefrankfurt.com | [Information for visitors / Ambiente](https://ambiente.messefrankfurt.com/frankfurt/en/planning-preparation/visitors.html) | B | agent2 |
| 214 | aphis.usda.gov | [Commodity Import Approval Process / APHIS](https://www.aphis.usda.gov/plant-imports/commodity-approval) | A | agent3 |
| 215 | aphis.usda.gov | [File a Lacey Act Declaration / APHIS](https://www.aphis.usda.gov/plant-imports/file-lacey-act-declaration) | A | agent3 |
| 216 | aphis.usda.gov | [Lacey Act Requirements / APHIS](https://www.aphis.usda.gov/plant-imports/file-lacey-act-declaration/requirements) | A | agent3 |
| 217 | aphis.usda.gov | [Special Use Designations / APHIS Lacey Act](https://www.aphis.usda.gov/plant-imports/file-lacey-act-declaration/special-use-designations) | A | agent3 |
| 218 | aphis.usda.gov | [How To Import Plants and Plant Products into the United States / APHIS](https://www.aphis.usda.gov/plant-imports/how-to-import) | A | agent3 |
| 219 | aphis.usda.gov | [What Plant Material Requires a Permit? / APHIS](https://www.aphis.usda.gov/plant-imports/what-plant-material-requires-permit) | A | agent3 |
| 220 | aphis.usda.gov | [PPQ Form 505 Plant and Plant Product Declaration](https://www.aphis.usda.gov/sites/default/files/ppq505.pdf) | A | agent3 |
| 221 | api.tech.ec.europa.eu | [Guidelines on the application of the EU GPSR by businesses](https://api.tech.ec.europa.eu/justools-content/buckets/saga/folder/obligationsForBusinesses/filename/Guidelines%20final%20version.pdf) | A | agent3 |
| 222 | api.tech.ec.europa.eu | [EU GPSR Frequently asked questions (FAQ)](https://api.tech.ec.europa.eu/justools-content/buckets/saga/folder/obligationsForBusinesses/filename/Q%26A.pdf) | A | agent3 |
| 223 | arthdrishti.com | [India's trade deals tracker](https://arthdrishti.com/trade-deals) | B | agent3 |
| 224 | assets.publishing.service.gov.uk | [Treaty Series No. 30 (2026) UK-India CETA Volume III (Rules of Origin)](https://assets.publishing.service.gov.uk/media/6a6b6c8f862aaf18d9c62a6e/TS_30.2026_UK_India_Comprehensive_Economic_Trade_Agreement_3of4.pdf) | A | agent3 |
| 225 | bdo.com | [USTR Proposes New Section 301 Tariffs on Imports from 14 Economies](https://www.bdo.com/insights/tax/ustr-proposes-new-section-301-tariffs-on-imports-from-14-economies) | B | agent3 |
| 226 | bicon.agriculture.gov.au | [BICON - Australian Biosecurity Import Conditions](https://bicon.agriculture.gov.au) | A | agent3 |
| 227 | bicon.agriculture.gov.au | [BICON search: plant fibre products and seed handicrafts](https://bicon.agriculture.gov.au/BiconWeb4.0/ImportConditions/Search?CaseEffectiveAsAtDate=1%2FJan%2F2026&CaseSearchText=plant%20material%20for%20research%20purposes&ImportDestinationAustralia=True&ImportDestinationChristmasIsland=False&ImportDestinationCocosIslands=False&ImportDestinationNorfolkIsland=False&IsExportable=True&ReferenceEffectiveAsAtDate=1%2FJan%2F2026&ScientificNameRank=All&SearchConcernType=Commodity&SearchExecutionType=Search&SearchTabIndex=0&ShowAdvancedCaseSearchOptions=False&ShowAdvancedTariffSearchOptions=False&WizardElementPK=0&page=4&pageSize=10) | A | agent3 |
| 228 | bicon.agriculture.gov.au | [BICON search: coir peat / plant fibres](https://bicon.agriculture.gov.au/BiconWeb4.0/ImportConditions/Search?CaseSearchText=coir%20peat&SearchExecutionType=Search&SearchTabIndex=0&ShowAdvancedCaseSearchOptions=False) | A | agent3 |
| 229 | bicon.agriculture.gov.au | [BICON search: logs and oversize timber](https://bicon.agriculture.gov.au/BiconWeb4.0/ImportConditions/Search?CaseSearchText=logs&SearchExecutionType=Search&SearchTabIndex=0&ShowAdvancedCaseSearchOptions=False) | A | agent3 |
| 230 | bicon.agriculture.gov.au | [BICON: Table of Wooden Products (minimal biosecurity intervention)](https://bicon.agriculture.gov.au/BiconWeb4.0/ViewElement/Element?elementPk=2385315) | A | agent3 |
| 231 | bioq.in | [Corporate Desk Calendars 2027: Plantable and Eco - bioQ](https://www.bioq.in/corporate-calendars) | B | agent2 |
| 232 | borderless.us | [HTS 4419 duty rates 2026: Tableware and kitchenware, of wood](https://borderless.us/hts/4419) | D | agent3 |
| 233 | brushwithbamboo.com | [Bamboo Toothbrush - Adult - Standard Soft - Brush with Bamboo](https://www.brushwithbamboo.com/shop/bamboo-toothbrush-adult) | B | agent2 |
| 234 | business-standard.com | [India-US announce substantial conclusion of interim trade agreement](https://www.business-standard.com/economy/news/india-us-announce-substantial-conclusion-interim-trade-deal-17-per-cent-tariff-126121500206_1.html) | C | agent3 |
| 235 | business-standard.com | [India-US interim trade deal: What happens to the two Section 301 probes?](https://www.business-standard.com/economy/news/india-us-interim-trade-deal-what-happens-to-the-two-section-301-probes-126121500359_1.html) | C | agent3 |
| 236 | business-standard.com | [India-US trade deal explained: Terms, tariffs, timeline, implementation](https://www.business-standard.com/economy/news/india-us-trade-deal-explained-terms-tariffs-timeline-and-implementation-126121500077_1.html) | C | agent3 |
| 237 | business.gov.nl | [Importing wood and wood products / Business.gov.nl](https://business.gov.nl/regulations/importing-wood) | A | agent3 |
| 238 | business.gov.uk | [Rules of Origin under the UK-India Free Trade Agreement (FTA)](https://www.business.gov.uk/campaign/alive-with-opportunity/the-uk-india-trade-deal/rules-of-origin) | A | agent3 |
| 239 | business.gov.uk | [Rules of origin in India (UK-India FTA)](https://www.business.gov.uk/export-from-uk/markets/india/trade-agreement/rules-of-origin-in-india) | A | agent3 |
| 240 | business.gov.uk | [Tariffs and customs for imports from and exports to India](https://www.business.gov.uk/export-from-uk/markets/india/trade-agreement/tariffs-and-customs-for-imports-from-and-exports-to-india) | A | agent3 |
| 241 | cbp.gov | [CBP collects $1 billion since end of de minimis loophole](https://www.cbp.gov/newsroom/national-media-release/cbp-collects-1-billion-end-de-minimis-loophole) | A | agent3 |
| 242 | cbp.gov | [CBP ready to enforce end of de minimis loophole](https://www.cbp.gov/newsroom/national-media-release/cbp-ready-enforce-end-de-minimis-loophole-securing-borders-and) | A | agent3 |
| 243 | cbp.gov | [E-Commerce Frequently Asked Questions / U.S. Customs and Border Protection](https://www.cbp.gov/trade/basic-import-export/e-commerce/faqs?language_content_entity=en) | A | agent3 |
| 244 | cbp.gov | [Lacey Act / U.S. Customs and Border Protection](https://www.cbp.gov/trade/entry-summary/public-laws-impacting-trade/public-law-110-246/amended-lacey-act/lacey-act) | A | agent3 |
| 245 | cbsa-asfc.gc.ca | [Select the duties and taxes that apply - CBSA](https://cbsa-asfc.gc.ca/import/guide-3-eng.html) | A | agent3 |
| 246 | cbsa-asfc.gc.ca | [Gather information about the goods you want to import - CBSA](https://www.cbsa-asfc.gc.ca/import/guide-2-eng.html) | A | agent3 |
| 247 | cbsa-asfc.gc.ca | [Origin of goods - CBSA](https://www.cbsa-asfc.gc.ca/import/origin-origine-eng.html) | A | agent3 |
| 248 | cbsa-asfc.gc.ca | [Customs Tariff 2026: List of countries and applicable tariff treatments](https://www.cbsa-asfc.gc.ca/trade-commerce/tariff-tarif/2026/html/countries-pays-eng.html) | A | agent3 |
| 249 | ccpc.ie | [New EU product safety laws now in place (GPSR)](https://www.ccpc.ie/news-and-media/news/article/2024/12/13/new-eu-product-safety-laws-now-in-place) | A | agent3 |
| 250 | circabc.europa.eu | [EU overview of ongoing trade negotiations (EuropeAid/TRADE)](https://circabc.europa.eu/rest/download/10ca1b54-d672-430b-aed4-8b25b4b9c2ee) | A | agent3 |
| 251 | civique.io | [India-EU FTA Signed in Brussels: What Is Still Pending](https://www.civique.io/pib/briefs/india-eu-fta-signed-brussels-december-2026-not-yet-in-force-provisional-application-2027) | B | agent3 |
| 252 | cognitivemarketresearch.com | [Bamboo Fiber Bath Towel Market Analysis 2026 - Cognitive Market Research](https://www.cognitivemarketresearch.com/bamboo-fiber-bath-towel-market-report) | C | agent2 |
| 253 | congress.gov | [Section 232 Tariffs on Steel and Aluminum (CRS, June 2026)](https://www.congress.gov/crs-product/IN12519) | A | agent3 |
| 254 | consilium.europa.eu | [EU-India: Council greenlights signature of historic free trade agreement](https://www.consilium.europa.eu/en/press/press-releases/2026/12/09/eu-india-council-greenlights-signature-of-historic-free-trade-agreement) | A | agent3 |
| 255 | content.dgft.gov.in | [FTP 2023 Chapter 2 (revised): General Provisions](https://content.dgft.gov.in/Website/Chapter_2_Revised_FTP_v1.2.2.pdf) | A | agent3 |
| 256 | content.dgft.gov.in | [General Notes to Export Policy 2025 - DGFT](https://content.dgft.gov.in/Website/General_Note_on_Export_Policy_2025.pdf) | B | agent3 |
| 257 | content.dgft.gov.in | [HBP 2023 Chapter 2 (amended Jul 2026): General Provisions](https://content.dgft.gov.in/Website/HBP_07_2026_Chapter_02.pdf) | A | agent3 |
| 258 | content.dgft.gov.in | [DGFT IEC Module User Help (V4.1, Feb 2026)](https://content.dgft.gov.in/Website/IEC_Manual_V4.1.pdf) | A | agent3 |
| 259 | content.dgft.gov.in | [DGFT Notification: RoDTEP extended to 31 December 2026](https://content.dgft.gov.in/Website/dgftprod/be0b7ef2-e1e3-48a1-adc8-529ba4de48c5/RODTEP%20NOTIFICATION.pdf) | A | agent3 |
| 260 | content.govdelivery.com | [CSMS # 69326983 - GUIDANCE: Section 301 Forced Labor Import Duties (CBP)](https://content.govdelivery.com/accounts/USDHSCBP/bulletins/421d887) | A | agent3 |
| 261 | contenthub.packa.com | [EPR in the Netherlands: Verpact, Waste Management Contribution and Reporting Duties](https://contenthub.packa.com/epr-netherlands-packaging-verpact) | B | agent3 |
| 262 | cov.com | [USTR Announces Findings and Calls for Comments on New Tariffs in Section 301 Investigation on Exc...](https://www.cov.com/news-and-insights/insights/2026/12/ustr-announces-findings-and-calls-for-comments-on-new-tariffs-in-section-301-investigation-on-excess-capacity) | B | agent3 |
| 263 | credlix.com | [HTS Code 5609.00 - Articles of yarn, strip or twine/cordage/rope/cables n.e.s.](https://www.credlix.com/hts-code/560900) | D | agent3 |
| 264 | credlix.com | [HTS Code 9615.19 - Combs, hair-slides and the like](https://www.credlix.com/hts-code/961519) | D | agent3 |
| 265 | customs.go.jp | [Japan Customs FAQ 1105 - Types of Tariffs](https://www.customs.go.jp/english/c-answer_e/imtsukan/1105_e.htm) | A | agent3 |
| 266 | customs.go.jp | [Japan Customs FAQ 1803 - Plant Protection Law import restrictions](https://www.customs.go.jp/english/c-answer_e/imtsukan/1803_e.htm) | A | agent3 |
| 267 | customs.go.jp | [Japan's Tariff Schedule as of December 3 2026 / Japan Customs](https://www.customs.go.jp/english/tariff/2026_12_03/index.htm) | A | agent3 |
| 268 | customs.go.jp | [Japan tariff schedule Chapter 96 (as of 3 Dec 2026)](https://www.customs.go.jp/tariff/2026_12_03/data/j_96.htm) | A | agent3 |
| 269 | dataintelo.com | [Global Bamboo Toothbrush Market Report - Dataintelo](https://dataintelo.com/report/global-bamboo-toothbrush-market) | D | agent2 |
| 270 | dataintelo.com | [Plant-Based Pen Market Report - Dataintelo](https://dataintelo.com/report/plant-based-pen-market) | C | agent2 |
| 271 | deepmarketinsights.com | [India Tissue And Hygiene Market Size, Share & Growth Report By 2034 - Deep Market Insights](https://www.deepmarketinsights.com/vista/insights/tissue-and-hygiene-market/india) | C | agent2 |
| 272 | deepmarketinsights.com | [India Tissue Paper Market Size, Share Report By 2034 - Deep Market Insights](https://www.deepmarketinsights.com/vista/insights/tissue-paper-market/india) | C | agent2 |
| 273 | dfat.gov.au | [Using ECTA to do business with India / DFAT](http://dfat.gov.au/trade/agreements/in-force/australia-india-ecta/using-ecta-do-business-india) | A | agent3 |
| 274 | dfat.gov.au | [Guide to using ECTA to export and import goods (PDF, Feb 2026)](https://www.dfat.gov.au/sites/default/files/using-ecta-do-business-india.pdf) | A | agent3 |
| 275 | dfat.gov.au | [Australia-India ECTA Annex 2A Tariff Commitments - India schedule / DFAT](https://www.dfat.gov.au/trade/agreements/in-force/australia-india-ecta/australia-india-ecta-official-text/annex-2a-tariff-commitments-section-2a-tariff-schedule-india) | A | agent3 |
| 276 | dfat.gov.au | [Australia-India ECTA Annex 4A Minimum Information Requirements / DFAT](https://www.dfat.gov.au/trade/agreements/in-force/australia-india-ecta/australia-india-ecta-official-text/annex-4a-minimum-information-requirements) | A | agent3 |
| 277 | dfat.gov.au | [Australia-India ECTA Chapter 4 Rules of Origin / DFAT](https://www.dfat.gov.au/trade/agreements/in-force/australia-india-ecta/australia-india-ecta-official-text/chapter-4-rules-origin) | A | agent3 |
| 278 | dgft.gov.in | [Electronic Bank Realisation Certificate (eBRC) - DGFT](https://www.dgft.gov.in/CP?opt=eBRC) | A | agent3 |
| 279 | digitalrulebook.com | [Have a responsible person in the Union - GPSR](http://digitalrulebook.com/laws/gpsr/responsible-person-in-the-union) | D | agent3 |
| 280 | dripcapital.com | [HTS Code 9603.21 - Tooth brushes](https://www.dripcapital.com/hts-code/96/03/21) | D | agent3 |
| 281 | ec.europa.eu | [Guidance on the application of Single-Use Plastic rules (Q&A)](https://ec.europa.eu/commission/presscorner/detail/en/qanda_21_2709) | A | agent3 |
| 282 | ec.europa.eu | [Obligations for businesses / Safety Gate](https://ec.europa.eu/safety-gate/screen/pages/obligationsForBusinesses) | A | agent3 |
| 283 | ec.europa.eu | [Single-use plastics: Q&A - European Commission Press Corner](https://www.ec.europa.eu/commission/presscorner/detail/en/qanda_21_2709) | A | agent2 |
| 284 | ecfr.gov | [7 CFR 319.40-5 Importation and entry requirements for specified articles](https://www.ecfr.gov/current/title-7/subtitle-B/chapter-III/part-319/subpart-I/section-319.40-5) | A | agent3 |
| 285 | ecologie.gouv.fr | [Emballages professionnels / Ministere de la Transition ecologique (France)](https://www.ecologie.gouv.fr/politiques-publiques/emballages-professionnels) | A | agent3 |
| 286 | ecomparcelpartners.com | [HTS code lookup: US import duty rates by code](https://ecomparcelpartners.com/hts) | D | agent3 |
| 287 | ecomparcelpartners.com | [HTS chapter 44: Wood and articles of wood; wood charcoal](https://ecomparcelpartners.com/hts/chapter-44) | D | agent3 |
| 288 | ecomparcelpartners.com | [HTS chapter 96: Miscellaneous manufactured articles](https://ecomparcelpartners.com/hts/chapter-96) | D | agent3 |
| 289 | efta.int | [India / European Free Trade Association](https://www.efta.int/free-trade/free-trade-agreements/india) | A | agent3 |
| 290 | english.ilent.nl | [Extended Producer Responsibility for textiles / ILT Netherlands](https://english.ilent.nl/topics/extended-producer-responsibility/epr-textile) | A | agent3 |
| 291 | english.nvwa.nl | [NVWA Additional declarations wood (v3.1, Oct 2026)](https://english.nvwa.nl/site/binaries/site-content/collections/documents/fytosanitair/nvwa-import-fytosanitair/documents/additional-declarations-wood/additional-declarations-wood-3-1.pdf) | A | agent3 |
| 292 | entrylogic.io | [Toothbrushes from China: 20% Duty (HTS 9603.21.00)](https://entrylogic.io/duty/toothbrushes-96032100/china) | D | agent3 |
| 293 | entrylogic.io | [HTS 4419 Duty Rate: Tableware and kitchenware, of wood](https://entrylogic.io/hts/4419) | D | agent3 |
| 294 | entrylogic.io | [HTS 4421 Duty Rate: Other articles of wood](https://entrylogic.io/hts/4421) | D | agent3 |
| 295 | entrylogic.io | [HTS 9615 Duty Rate: Combs, hair-slides and the like](https://entrylogic.io/hts/9615) | D | agent3 |
| 296 | environment.ec.europa.eu | [Commission guidelines update on single-use plastics (C(2026) 4302)](https://environment.ec.europa.eu/document/download/4061ef8c-e5db-40d0-b381-4a577b6209fe_en?filename=C_2026_4302_F1_OTHER_AUTONOMOUS_ACT_EN_V9_P1_4598863.PDF) | A | agent3 |
| 297 | environment.ec.europa.eu | [EUDR Frequently Asked Questions (5th iteration)](https://environment.ec.europa.eu/document/download/744919a7-8650-4850-89ad-a597268cd69e_en?filename=FAQ-UPDATE-5th-Iteration%20FINAL.pdf) | A | agent3 |
| 298 | environment.ec.europa.eu | [EU restrictions on certain single-use plastics](https://environment.ec.europa.eu/topics/plastics/single-use-plastics/eu-restrictions-certain-single-use-plastics_en) | A | agent3 |
| 299 | etvbharat.com | [India aims to conclude ASEAN-India trade in goods agreement review in current FY](https://www.etvbharat.com/en/bharat/india-aims-to-conclude-asean-india-trade-in-goods-agreement-within-current-financial-year-says-commerce-secretary-rajesh-agrawal-enn26111305174) | B | agent3 |
| 300 | eur-lex.europa.eu | [Single-use plastics - fighting the impact on the environment (EUR-Lex summary)](https://eur-lex.europa.eu/EN/legal-content/summary/single-use-plastics-fighting-the-impact-on-the-environment.html) | A | agent3 |
| 301 | eur-lex.europa.eu | [Commission Guidelines C/2025/6233 on GPSR application](https://eur-lex.europa.eu/eli/C/2025/6233/oj) | A | agent3 |
| 302 | eur-lex.europa.eu | [EUR-Lex - 52025XC06233 - EN (GPSR guidelines)](https://eur-lex.europa.eu/eli/C/2025/6233/oj/eng) | A | agent3 |
| 303 | eur-lex.europa.eu | [EUR-Lex - 52026XC03896 - EUDR application table](https://eur-lex.europa.eu/eli/C/2026/3896/oj) | A | agent3 |
| 304 | eur-lex.europa.eu | [Commission Notice updating SUP guidelines (OJ C 2026/4813)](https://eur-lex.europa.eu/eli/C/2026/4813/oj/eng/pdf) | A | agent3 |
| 305 | eur-lex.europa.eu | [Directive (EU) 2019/904 on the reduction of the impact of certain plastic products on the environ...](https://eur-lex.europa.eu/eli/dir/2019/904) | A | agent2 |
| 306 | eur-lex.europa.eu | [Directive (EU) 2019/904 consolidated (SUP Directive)](https://eur-lex.europa.eu/eli/dir/2019/904/2026-08-12) | A | agent3 |
| 307 | eur-lex.europa.eu | [EUR-Lex - Regulation (EU) 2016/2031 (Plant Health Law)](https://eur-lex.europa.eu/eli/reg/2016/2031) | A | agent3 |
| 308 | eur-lex.europa.eu | [Plant Health Regulation (EU) 2016/2031 consolidated (6 Jul 2026)](https://eur-lex.europa.eu/eli/reg/2016/2031/2026-07-06) | A | agent3 |
| 309 | eur-lex.europa.eu | [Consolidated Regulation (EU) 2023/1115 (EUDR) as of 18 Sep 2026](https://eur-lex.europa.eu/eli/reg/2023/1115/2026-09-18/eng) | A | agent3 |
| 310 | eur-lex.europa.eu | [Consolidated GPSR (Regulation (EU) 2023/988)](https://eur-lex.europa.eu/eli/reg/2023/988/2026-05-29/eng/html) | A | agent3 |
| 311 | eur-lex.europa.eu | [Regulation (EU) 2023/988 - GPSR - EUR-Lex](https://eur-lex.europa.eu/eli/reg/2023/988/oj) | A | agent3 |
| 312 | eur-lex.europa.eu | [Commission Delegated Regulation (EU) 2026/2102 amending EUDR Annex I](https://eur-lex.europa.eu/eli/reg_del/2026/2102/oj/eng) | A | agent3 |
| 313 | eur-lex.europa.eu | [EUR-Lex 52026XC04813 SUP guidelines (HTML)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX%3A52026XC04813) | A | agent3 |
| 314 | eur-lex.europa.eu | [Commission guidance on single-use plastics (2021)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:52021XC0607(03)) | A | agent3 |
| 315 | eur-lex.europa.eu | [Commission notice on EUDR application dates (OJ C 2026/3896)](https://eur-lex.europa.eu/legal-content/EN/TXT?qid=1784530926040&uri=OJ%3AC_202603896) | A | agent3 |
| 316 | exhibitionuk.co.uk | [Home & Gift Buyers' Festival 2027 / Exhibition UK](https://www.exhibitionuk.co.uk/listing/home-and-gift-buyers-festival) | C | agent2 |
| 317 | eximagent.ai | [Home & Gift 2027, 18-21 Jul, Harrogate: hours, venue - Eximagent](https://www.eximagent.ai/trade-shows/home-and-gift-harrogate) | C | agent2 |
| 318 | eximcompass.com | [How to start an export business in India / EXIMCompass](https://eximcompass.com/guides/start-exporting-from-india) | B | agent3 |
| 319 | eximium.ai | [Export documentation checklist for Indian exporters — Eximium](https://eximium.ai/learn/export-documentation-checklist) | B | agent3 |
| 320 | eximsaathi.com | [How to Get an India-Australia ECTA Certificate of Origin / EXIM Saathi](https://eximsaathi.com/blog/how-to-get-india-australia-ecta-certificate-of-origin) | B | agent3 |
| 321 | eximsaathi.com | [How to Get an India-UAE CEPA Certificate of Origin / EXIM Saathi](https://eximsaathi.com/blog/how-to-get-india-uae-cepa-certificate-of-origin) | B | agent3 |
| 322 | exportersindia.com | [Copper Tongue Cleaner at Best Price from Manufacturers, Suppliers - ExportersIndia](https://www.exportersindia.com/indian-suppliers/copper-tongue-cleaner.htm) | B | agent2 |
| 323 | exportvidhi.com | [Export documents required in India: full checklist 2026](https://exportvidhi.com/guides/export-documents-checklist-india) | B | agent3 |
| 324 | exportvidhi.com | [Export incentives in India compared: RoDTEP to TRACE](https://exportvidhi.com/guides/export-incentives-india-compared) | B | agent3 |
| 325 | exportvidhi.com | [How to export by courier or post from India (2026)](https://exportvidhi.com/guides/small-online-courier-exporters) | B | agent3 |
| 326 | exportvidhi.com | [RoDTEP and duty drawback: claim them in the shipping bill](https://exportvidhi.com/rules/india-rodtep-drawback) | B | agent3 |
| 327 | fasfc.be | [Plant health check / FASFC (Belgium)](https://www.fasfc.be/import-belgiumplants-and-plant-products/plant-health-check) | A | agent3 |
| 328 | federalregister.gov | [Continuing the Suspension of Duty-Free De Minimis Treatment for All Countries (EO 14388)](http://www.federalregister.gov/documents/2026/02/25/2026-03829/continuing-the-suspension-of-duty-free-de-minimis-treatment-for-all-countries) | A | agent3 |
| 329 | federalregister.gov | [Actions by the United States in the Investigations Under Section 301 ... of 60 Economies Related ...](http://www.federalregister.gov/documents/2026/07/28/2026-15274/actions-by-the-united-states-in-the-investigations-under-section-301-of-the-trade-act-of-1974-of-the) | A | agent3 |
| 330 | federalregister.gov | [CBP Notice of Implementation of EO 14324 (short URL)](https://www.federalregister.gov/d/2025-16802) | A | agent3 |
| 331 | federalregister.gov | [Adjusting Imports of Copper Into the United States (Proc. 10962)](https://www.federalregister.gov/documents/2025/08/05/2025-14893/adjusting-imports-of-copper-into-the-united-states) | A | agent3 |
| 332 | federalregister.gov | [Suspending Duty-Free De Minimis Treatment for All Countries (EO 14324, 90 FR 37775)](https://www.federalregister.gov/documents/2025/08/05/2025-14897/suspending-duty-free-de-minimis-treatment-for-all-countries) | A | agent3 |
| 333 | federalregister.gov | [Notice of Implementation of EO 14324, Suspending Duty-Free De Minimis Treatment for All Countries](https://www.federalregister.gov/documents/2025/09/02/2025-16802/notice-of-implementation-of-the-presidents-executive-order-14324-suspending-duty-free-de-minimis) | A | agent3 |
| 334 | federalregister.gov | [Imposing a Temporary Import Surcharge (Section 122) - Proc. 11012](https://www.federalregister.gov/documents/2026/02/25/2026-03824/imposing-a-temporary-import-surcharge-to-address-fundamental-international-payments-problems) | A | agent3 |
| 335 | federalregister.gov | [Further Adjusting the Tariff Regimes for Imports of Aluminum, Steel, and Copper Into the United S...](https://www.federalregister.gov/documents/2026/06/04/2026-11314/further-adjusting-the-tariff-regimes-for-imports-of-aluminum-steel-and-copper-into-the-united-states) | A | agent3 |
| 336 | federalregister.gov | [Notice of Actions in Section 301 Investigations ... Failure To Impose and Effectively Enforce a P...](https://www.federalregister.gov/documents/2026/07/28/2026-15181/notice-of-actions-in-section-301-investigations-of-acts-policies-and-practices-of-various-economies-related-to-the-failure-of-each-economy-to-impose) | A | agent3 |
| 337 | federalregister.gov | [Indefinite Suspension of the De Minimis Exemption for Mail Shipments and New Postal Informal Entr...](https://www.federalregister.gov/documents/2026/10/22/2026-21600/indefinite-suspension-of-the-de-minimis-exemption-for-mail-shipments-and-new-postal-informal-entry) | A | agent3 |
| 338 | federalregister.gov | [Notice of Determination and Request for Comments Concerning Proposed Action in the Section 301 In...](https://www.federalregister.gov/documents/2026/12/03/2026-24550/notice-of-determination-and-request-for-comments-concerning-proposed-action-in-the-section-301) | A | agent3 |
| 339 | food.ec.europa.eu | [Plant health rules - European Commission](https://food.ec.europa.eu/plants/plant-health-and-biosecurity/plant-health-rules_en) | A | agent3 |
| 340 | food.ec.europa.eu | [Requirements for wood packaging & dunnage - European Commission](https://food.ec.europa.eu/plants/plant-health-and-biosecurity/trade-plants-plant-products-non-eu-countries/requirements-wood-packaging-dunnage_en) | A | agent3 |
| 341 | food.ec.europa.eu | [Trade in plants & plant products from non-EU countries - European Commission](https://food.ec.europa.eu/plants/plant-health-and-biosecurity/trade-plants-plant-products-non-eu-countries_en) | A | agent3 |
| 342 | foservices.icegate.gov.in | [Shipping Bill - ICEGATE web form](https://foservices.icegate.gov.in/shipping-bill) | A | agent3 |
| 343 | futuremarketinsights.com | [Loofah Bath Sponge Market Forecast (2026-2036) - Future Market Insights](https://www.futuremarketinsights.com/reports/loofah-bath-sponge-market) | C | agent2 |
| 344 | futuremarketinsights.com | [Explore the Global Tongue Scraper Market - Future Market Insights](https://www.futuremarketinsights.com/reports/tongue-scraper-market) | C | agent2 |
| 345 | futuremarketinsights.com | [Wooden Cutlery Market Size, Share, Trends 2036 - Future Market Insights](https://www.futuremarketinsights.com/reports/wooden-cutleries-market) | C | agent2 |
| 346 | futuremarketreport.com | [Bamboo Fiber Towels Market (2026-2033) - Future Market Report](https://www.futuremarketreport.com/industry-report/bamboo-fiber-towels-market) | C | agent2 |
| 347 | futuremarketreport.com | [Hair Brushes & Combs Market (2026-2033) - Future Market Report](https://www.futuremarketreport.com/industry-report/hair-brushes-combs-market) | C | agent2 |
| 348 | futuremarketreport.com | [Wooden Combs Market (2026-2033) - Future Market Report](https://www.futuremarketreport.com/industry-report/wooden-combs-market) | C | agent2 |
| 349 | gardenforum.co.uk | [Gardenforum Diary - Home & Gift 2027](https://www.gardenforum.co.uk/diary/home-gift-2027) | C | agent2 |
| 350 | gatewaylines.com | [Freight Forwarder from India to USA / Gateway Lines](https://www.gatewaylines.com/freight-forwarder-india-to-usa) | B | agent2 |
| 351 | globalimportblog.bakermckenzie.com | [New 10 to 12.5% Section 301 Forced Labor Tariffs on Over 60 Countries Take Effect July 24, 2026, ...](https://globalimportblog.bakermckenzie.com/2026/07/24/united-states-new-10-to-12-5-section-301-forced-labor-tariffs-on-over-60-countries-tak) | B | agent3 |
| 352 | globaltradealert.org | [Forced-Labour Section 301 Tariffs on 60 Economies Take Effect on 24 July: Overview of Final Action](https://globaltradealert.org/blog/forced-labour-section-301-final-action?trk=article-ssr-frontend-pulse_little-text-block) | B | agent3 |
| 353 | globaltradealert.org | [Section 301 Excess Capacity: The Proposed Rates, the Alternatives and the Exemptions, Economy by ...](https://globaltradealert.org/blog/section-301-excess-capacity-proposals-overview) | B | agent3 |
| 354 | gofreight.com | [Section 232 Tariffs in 2026: Covered Goods and Rates](https://gofreight.com/blog/section-232-tariffs) | B | agent3 |
| 355 | gov.ie | [Single-use Plastics - Government of Ireland](https://www.gov.ie/en/department-of-climate-energy-and-the-environment/publications/single-use-plastics) | A | agent3 |
| 356 | gov.uk | [Register to complete origin declarations under the UK-India Free Trade Agreement](http://www.gov.uk/guidance/register-to-complete-origin-declarations-under-the-uk-india-free-trade-agreement) | A | agent3 |
| 357 | gov.uk | [UK-India Trade Deal - GOV.UK](https://www.gov.uk/government/collections/uk-india-trade-deal) | A | agent2 |
| 358 | gov.uk | [The countdown begins: UK-India FTA enters into force on July 15th - GOV.UK](https://www.gov.uk/government/news/the-countdown-begins-uk-india-fta-enters-into-force-on-july-15th) | A | agent2 |
| 359 | gov.uk | [UK-India CETA Chapter 3: Rules of Origin - GOV.UK](https://www.gov.uk/government/publications/uk-india-ceta-chapter-3-rules-of-origin) | A | agent3 |
| 360 | gov.uk | [UK-India CETA origin declaration - GOV.UK](https://www.gov.uk/government/publications/uk-india-ceta-origin-declaration) | A | agent3 |
| 361 | govinfo.gov | [GovInfo text of 91 FR 47318 forced-labour Section 301 final action](https://govinfo.gov/content/pkg/FR-2026-07-28/html/2026-15181.htm) | A | agent3 |
| 362 | govttenderhub.com | [RCMC Registration: Which EPC, Fees, Validity, e-RCMC](https://govttenderhub.com/blog/rcmc-registration) | B | agent3 |
| 363 | grandviewresearch.com | [Bamboo Toothbrush Market Report - Grand View Research](https://www.grandviewresearch.com/industry-analysis/bamboo-toothbrush-market-report) | C | agent2 |
| 364 | greatideahub.com | [EU Packaging EPR: All 27 Countries at a Glance](https://greatideahub.com/compliance-guides/eu-packaging-epr-overview) | B | agent3 |
| 365 | green-forum.ec.europa.eu | [Extended Producer Responsibility Obligations in EU Member States (Packaging Waste) - European Com...](https://green-forum.ec.europa.eu/green-business/packaging-and-packaging-waste-regulation-implementation/extended-producer-responsibility-obligations-eu-member-states-and-eea-countries-packaging-waste_en) | A | agent3 |
| 366 | green-forum.ec.europa.eu | [Implementing the EU Deforestation Regulation (EUDR)](https://green-forum.ec.europa.eu/nature-and-biodiversity/deforestation-regulation-implementation_en) | A | agent3 |
| 367 | green-forum.ec.europa.eu | [Deforestation Regulation implementation - Green Forum - European Commission](https://green-forum.ec.europa.eu/nature-and-biodiversity/deforestation-regulation-implementation_en?prefLang=sl) | A | agent3 |
| 368 | greeninsider.org | [Germany, France, Spain and Italy each run their own packaging register](https://www.greeninsider.org/packaging-epr-registration-germany-france-spain-italy) | B | agent3 |
| 369 | growthmarketreports.com | [Coconut-Fiber Dishbrush Market Size & Share / USD 1193 Mn by 2034 - Growth Market Reports](https://growthmarketreports.com/report/coconut-fiber-dishbrush-market) | C | agent2 |
| 370 | growthmarketreports.com | [Plant Based Pen Market Size, Share & Growth / USD 2.92 Bn by 2033 - Growth Market Reports](https://growthmarketreports.com/report/plant-based-pen-market) | C | agent2 |
| 371 | growthmarketreports.com | [Bamboo Cotton-Towel Market Size & Share / USD 2.97 Bn by 2034 - Growth Market Reports](https://www.growthmarketreports.com/report/bamboo-cotton-towel-market) | C | agent2 |
| 372 | growthmarketreports.com | [Bamboo Cutlery Market Size, Share & Growth / USD 127.1 Mn by 2033 - Growth Market Reports](https://www.growthmarketreports.com/report/bamboo-cutlery-market) | C | agent2 |
| 373 | harrogateconventioncentre.co.uk | [Home & Gift Buyers' Festival (Trade Only) - 18-21 July 2027 Harrogate - Harrogate Convention Centre](https://www.harrogateconventioncentre.co.uk/whats-on/home-gift-buyers-festival-2027-trade-only) | B | agent2 |
| 374 | hindustantimes.com | [Piyush Goyal on 17% US tariff in trade deal](https://www.hindustantimes.com/india-news/piyush-goyal-allays-concerns-over-17-per-cent-us-tariffs-assures-rate-to-go-only-downward-in-future-101797598234190.html) | C | agent3 |
| 375 | hlc.com | [UK and India free trade agreement enters into force](https://www.hlc.com/en/publications/uk-and-india-free-trade-agreement-enters-into-force) | B | agent3 |
| 376 | hscodedb.com | [Wadding of textile materials HS Code 5601.21 - US Duty 3.6% (2026)](https://hscodedb.com/hs-code/5601-21) | D | agent3 |
| 377 | hts.usitc.gov | [Harmonized Tariff Schedule 2026 Revision 24 - Chapter 44](https://hts.usitc.gov/reststop/file?filename=Chapter%2044&release=2026HTSRev24) | A | agent3 |
| 378 | hts.usitc.gov | [HTS Chapter 44 current release](https://hts.usitc.gov/reststop/file?filename=Chapter%2044&release=currentRelease) | A | agent3 |
| 379 | hts.usitc.gov | [HTS 2026 Revision 23 - Chapter 56](https://hts.usitc.gov/reststop/file?filename=Chapter%2056&release=2026HTSRev23) | A | agent3 |
| 380 | hts.usitc.gov | [Harmonized Tariff Schedule of the United States Revision 24 (2026) - Chapter 96](https://hts.usitc.gov/reststop/file?filename=Chapter%2096&release=2026HTSRev24) | A | agent3 |
| 381 | hts.usitc.gov | [HTS 2026 Revision 21 - Chapter 44](https://hts.usitc.gov/reststop/file?release=2026HTSRev21&filename=Chapter%2044) | A | agent3 |
| 382 | hts.usitc.gov | [Harmonized Tariff Schedule search 4419](https://hts.usitc.gov/search?query=4419) | A | agent3 |
| 383 | hts.usitc.gov | [Harmonized Tariff Schedule search 9603](https://hts.usitc.gov/search?query=9603101500) | A | agent3 |
| 384 | hts.usitc.gov | [Harmonized Tariff Schedule search 9615.11.50.00](https://hts.usitc.gov/search?query=9615.11.50.00) | A | agent3 |
| 385 | htsbase.com | [HTS heading 4421: Other articles of wood / HTSBase](https://htsbase.com/hts/4421) | D | agent3 |
| 386 | htscodeslookup.com | [HTS Chapter 44: Wood Codes & Notes](https://htscodeslookup.com/chapter/44-wood-and-articles-of-wood-wood-charcoal) | D | agent3 |
| 387 | htscodeslookup.com | [HTS 9603: Brooms & Brushes Duty Rates & Codes](https://htscodeslookup.com/heading/9603-brooms-brushes-including-brushes-constituting-parts-of-machi) | D | agent3 |
| 388 | htscodeslookup.com | [HTS 9615 - Combs, hair-slides and the like (duty codes)](https://htscodeslookup.com/heading/9615-combs-hair-slides-and-the-like-hairpins-curling-pins-curling) | D | agent3 |
| 389 | htshero.com | [HTS 4419.90: Tableware and kitchenware, of wood](https://htshero.com/hts/4419.90) | D | agent3 |
| 390 | htshero.com | [HTS 5601.21.00: Wadding of textile materials, of cotton](https://htshero.com/hts/5601.21.00) | D | agent3 |
| 391 | htshero.com | [HTS 7418.10.00: Table, kitchen or other household articles of copper](https://htshero.com/hts/7418.10.00) | D | agent3 |
| 392 | htshero.com | [HTS 9603.21.00.00: Toothbrushes - Duty Rates & Tariffs](https://htshero.com/hts/9603.21.00.00) | D | agent3 |
| 393 | htshero.com | [HTS 9903.05.44: Section 301 Forced Labor - India](https://htshero.com/hts/9903.05.44) | D | agent3 |
| 394 | htsindex.com | [HTS Chapter 44: Wood and articles of wood; wood charcoal](https://htsindex.com/chapter/44) | D | agent3 |
| 395 | htsindex.com | [HTS 5609.00: Articles of yarn, strip or the like](https://htsindex.com/code/5609.00) | D | agent3 |
| 396 | htsindex.com | [HTS code 9615.19.20.00 detail](https://htsindex.com/code/9615.19.20.00) | D | agent3 |
| 397 | htsindex.com | [HTS code 9615.19.40.00 detail](https://htsindex.com/code/9615.19.40.00) | D | agent3 |
| 398 | htsindex.com | [HTS code 9615.19.60.00 detail](https://htsindex.com/code/9615.19.60.00) | D | agent3 |
| 399 | htsindex.com | [HTS 4419: Tableware and kitchenware, of wood](https://htsindex.com/heading/4419) | D | agent3 |
| 400 | htsindex.com | [HTS 4421: Other articles of wood - duty and changes](https://htsindex.com/heading/4421) | D | agent3 |
| 401 | htsindex.com | [HTS 5601: Wadding of textile materials and articles](https://htsindex.com/heading/5601) | D | agent3 |
| 402 | htsindex.com | [HTS 5609: Articles of yarn, strip or the like](https://htsindex.com/heading/5609) | D | agent3 |
| 403 | htsindex.com | [HTS 9603: Brooms, brushes - duty and changes](https://htsindex.com/heading/9603) | D | agent3 |
| 404 | htsindex.com | [HTS 9615: Combs, hair-slides and the like](https://htsindex.com/heading/9615) | D | agent3 |
| 405 | htspilot.com | [HTS 9603: Brooms, brushes (US HTS)](https://htspilot.com/tariff/us/9603) | D | agent3 |
| 406 | imarcgroup.com | [Bamboo Toothbrush Market Size, Trends & Forecast 2034 - IMARC Group](https://www.imarcgroup.com/bamboo-toothbrush-market) | C | agent2 |
| 407 | imarcgroup.com | [India Tissue Paper Market Size, Share, Growth / Report 2034 - IMARC Group](https://www.imarcgroup.com/india-tissue-paper-market) | C | agent2 |
| 408 | indiairl.com | [US tariffs on India, current duty, exclusions and the 25% proposal](https://indiairl.com/public-life/india-us-tariffs) | B | agent3 |
| 409 | indianexpress.com | [Modi-Trump G20 bilateral: What's agreed and what it means for India](https://indianexpress.com/article/explained/explained-economics/modi-trump-g20-bilateral-whats-agreed-and-what-it-means-for-india-11006061) | C | agent3 |
| 410 | indocanada.org | [Canada-India Trade Agreements and Acts: What Applies Now](https://indocanada.org/resources/business/canada-india-trade/agreements-and-acts) | B | agent3 |
| 411 | inspection.canada.ca | [CFIA Directive D-02-12: Wooden handicrafts and decorative items](https://www.inspection.canada.ca/en/plant-health/invasive-pests-and-plants/directives/forest-products/02-12) | A | agent3 |
| 412 | inspection.canada.ca | [CFIA Directive D-98-08: Wood packaging (ISPM 15)](https://www.inspection.canada.ca/en/plant-health/invasive-pests-and-plants/directives/forest-products/98-08) | A | agent3 |
| 413 | iso-consultants.com | [FSC Certification Cost / ISO Consultants by Sterling](https://www.iso-consultants.com/fsc-cost) | B | agent2 |
| 414 | kpmg.com | [USTR proposes Section 301 tariffs on 14 economies over structural excess capacity](https://kpmg.com/us/en/taxnewsflash/news/2026/12/ustr-section-301-structural-excess-capacity-tariffs.html) | B | agent3 |
| 415 | kraftbharat.com | [Import Handicrafts from India to Canada (2026 Guide)](https://www.kraftbharat.com/post/import-handicrafts-from-india-to-canada) | B | agent3 |
| 416 | lantara.co.uk | [Packaging EPR in Germany & France / Lantara](https://www.lantara.co.uk/guide-packaging-epr-germany-france) | B | agent3 |
| 417 | launchrocket.in | [Exporting to Saudi Arabia from India: Opportunity and Compliance](https://launchrocket.in/insights/saudi-arabia-export-opportunity-indian-brands-2026) | B | agent3 |
| 418 | liifoo.cn | [Exporting Bamboo to the EU: Phytosanitary Rules and EUTR](https://liifoo.cn/exporting-bamboo-eu-phytosanitary-eutr) | D | agent3 |
| 419 | maersk.com | [EU Deforestation Regulation (EUDR) applicable from 30 December 2026](https://www.maersk.com/news/articles/2026/11/11/eu-deforestation-regulation-eudr-customer-guide) | B | agent3 |
| 420 | maff.go.jp | [Plant Quarantine Inspections - MAFF Japan (English)](https://www.maff.go.jp/pps/j/introduction/english.html) | A | agent3 |
| 421 | maff.go.jp | [Plants not subject to import plant quarantine - MAFF Japan](https://www.maff.go.jp/pps/j/introduction/import/ifuyou/index.html) | A | agent3 |
| 422 | maff.go.jp | [Revision of plants exempt from phytosanitary certificate attachment - MAFF Japan](https://www.maff.go.jp/pps/j/introduction/import/ipcfuyou/index.html) | A | agent3 |
| 423 | maff.go.jp | [植物を海外から日本へ持ち込む場合の規制 - MAFF Japan](https://www.maff.go.jp/pps/j/introduction/japanese.html) | A | agent3 |
| 424 | maff.go.jp | [FAQ: wood packaging material quarantine measures - MAFF Japan](https://www.maff.go.jp/pps/j/konpozai/faq_jpn_2009_12.html) | A | agent3 |
| 425 | maff.go.jp | [FAQ on bringing plants into Japan from overseas - MAFF](https://www.maff.go.jp/pps/j/trip/oversea/faq/index.html) | A | agent3 |
| 426 | marketresearchintellect.com | [Tongue Scrapers Market Size, Share & Forecast 2036 - Market Research Intellect](https://www.marketresearchintellect.com/product/tongue-scrapers-and-cleaners-market) | C | agent2 |
| 427 | mfgcalcs.com | [HTS 4419: Tableware and Kitchenware, of Wood](https://www.mfgcalcs.com/hts/4419) | D | agent3 |
| 428 | mfgcalcs.com | [HTS 4421: Other Articles of Wood](https://www.mfgcalcs.com/hts/4421) | D | agent3 |
| 429 | mfgcalcs.com | [HTS 5609: Articles of Yarn / MFG Calcs](https://www.mfgcalcs.com/hts/5609) | D | agent3 |
| 430 | mfgcalcs.com | [HTS 9603: Brooms / MFG Calcs](https://www.mfgcalcs.com/hts/9603) | D | agent3 |
| 431 | mfgcalcs.com | [HTS 9615: Combs, Hair-Slides and the Like](https://www.mfgcalcs.com/hts/9615) | D | agent3 |
| 432 | moet.gov.ae | [UAE-India CEPA / UAE Ministry of Economy & Tourism](https://www.moet.gov.ae/en/cepa_india) | A | agent3 |
| 433 | moet.gov.ae | [Certificate of Origin for India / UAE Ministry of Economy & Tourism](https://www.moet.gov.ae/en/web/guest/w/certificate-of-origin-for-india) | A | agent3 |
| 434 | mordorintelligence.com | [Bamboo Toothbrush Market Size, Share & 2031 Growth Trends Report - Mordor Intelligence](https://www.mordorintelligence.com/industry-reports/bamboo-toothbrush-market) | C | agent2 |
| 435 | mordorintelligence.com | [Hair Brush Market Size, Share & 2031 Growth Trends Report - Mordor Intelligence](https://www.mordorintelligence.com/industry-reports/hair-brush-market) | C | agent2 |
| 436 | newstodaynet.com | [India-US trade pact: What's in, what's out](https://newstodaynet.com/2026/12/16/india-us-trade-pact-whats-in-whats-out) | B | agent3 |
| 437 | nsws.gov.in | [Phytosanitary Certificate for export/re-export - NSWS](https://www.nsws.gov.in/portal/approval-details/ministry-of-agriculture-and-farmers-welfare/department-of-agriculture-cooperation-and-farmers-welfare/application-for-issue-of-phytosanitary-certificate-for-export-re-export-of-agriculture-commodity) | A | agent3 |
| 438 | nvwa.nl | [NVWA checklist additional declarations for import of wood and wood products (v2.18)](https://www.nvwa.nl/site/binaries/site-content/collections/documents/fytosanitair/voorschriften/algemeen/checklist-bijschrijvingen-bij-import-hout-en-houtproducten/Checklist+Bijschrijvingen+bij+import+hout+en+houtproducten.pdf) | A | agent3 |
| 439 | nynow.com | [Help Center / Attendee & Exhibitor FAQ / NY NOW](https://nynow.com/help-center) | B | agent2 |
| 440 | origincan.ca | [Wooden cutting board HS code 4419: exporting handmade wood products to the US under CUSMA](https://origincan.ca/en/guides/wooden-cutting-boards-hs-code-4419-4421-cusma) | D | agent3 |
| 441 | packagingregulation.org | [PPWR in France: Packaging EPR, SYDEREP IDU, Citeo and DGPR](https://packagingregulation.org/countries/france) | B | agent3 |
| 442 | packagingregulation.org | [LUCID Packaging Register: Data Update by 12 November 2026](https://packagingregulation.org/countries/germany/lucid) | B | agent3 |
| 443 | packagintel.com | [Reusable Water Bottle Market Size, Share and Forecast 2026-2036 - PackagIntel](https://packagintel.com/reports/reusable-water-bottle-market-report-2026-2036) | C | agent2 |
| 444 | persistencemarketresearch.com | [Wooden Cutlery Market Size, Trends & Forecast to 2033 - Persistence Market Research](https://www.persistencemarketresearch.com/market-research/wooden-cutlery-market.asp) | C | agent2 |
| 445 | pib.gov.in | [PIB Release: India secures lowest headline tariff (17%) among competing economies (16 Dec 2026)](https://pib.gov.in/PressReleasePage.aspx?PRID=2350526) | A | agent3 |
| 446 | pib.gov.in | [India-UK CETA and Agreement on Social Security Enter into Force - PIB](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2285085&lang=1&reg=3) | A | agent2 |
| 447 | plantables.store | [Corporate Gifts - Plantables](https://www.plantables.store/collections/corporate-gifts) | B | agent2 |
| 448 | pmarketresearch.com | [Biodegradable Cotton Buds Market - PW Consulting Health Care Research Center](https://pmarketresearch.com/hc/biodegradable-cotton-buds-market) | C | agent2 |
| 449 | pmarketresearch.com | [Wooden Spoons Market - PW Consulting Health Care Research Center](https://pmarketresearch.com/hc/wooden-spoons-market) | C | agent2 |
| 450 | pmarketresearch.com | [Worldwide Hair Brushes & Combs Market 2026 - PW Consulting](https://pmarketresearch.com/worldwide-hair-brushes-combs-market-research) | C | agent2 |
| 451 | ppqs.gov.in | [Import & Export Procedure - DPPQS (Plant Quarantine) India](https://ppqs.gov.in/divisions/plant-quarantine/import-export-procedure?language_content_entity=en) | A | agent3 |
| 452 | questions-statements.parliament.uk | [UK Parliament written statement: UK-India CETA entry into force 15 July 2026](https://questions-statements.parliament.uk/written-statements/detail/2026-07-15/HCWS262) | A | agent3 |
| 453 | qyresearch.in | [Coconut Shell Bowls - Global Market Share and Ranking, Overall Sales and Demand Forecast 2026-203...](https://qyresearch.in/report-details/4379051/consumer-goods-coconut-shell-bowls-global-market-share-and-ranking-overall-sales-and-demand-forecast-2026-2032) | C | agent2 |
| 454 | raspinternational.in | [RoDTEP Rates 2026: Full Rate List by HS Code & DGFT Schedule](https://raspinternational.in/blog/rodtep-rates-2026) | B | agent3 |
| 455 | raspinternational.in | [US Tariff on Indian Goods 2026: 22 Product Rates Checked](https://raspinternational.in/blog/us-tariff-indian-goods) | B | agent3 |
| 456 | raspinternational.in | [Cross Border E-commerce Export Setup in India: 2026 Guide](https://raspinternational.in/cross-border-ecommerce-export-setup) | B | agent3 |
| 457 | raspinternational.in | [Export to Australia from India: Zero Duty and Key Rules](https://raspinternational.in/export-guide-australia) | B | agent3 |
| 458 | raspinternational.in | [Export to Saudi Arabia from India: Duty and Rules Explained](https://raspinternational.in/export-guide-saudi-arabia) | B | agent3 |
| 459 | researchandmarkets.com | [Bamboo Toothbrush - Market Share Analysis, Industry Trends & Statistics, Growth Forecasts (2026-2...](https://www.researchandmarkets.com/reports/6260088/bamboo-toothbrush-market-share-analysis) | C | agent2 |
| 460 | reuters.com | [US to cap India tariff at 17% if trade deal is reached, USTR says](https://www.reuters.com/world/india/us-cap-india-tariff-17-if-trade-deal-is-reached-ustr-says-2026-11-25) | C | agent3 |
| 461 | rvo.nl | [Verpakkings- en recycleregels in Frankrijk / RVO.nl](https://www.rvo.nl/onderwerpen/landen-en-gebieden/frankrijk/verpakkings-en-recycleregels) | A | agent3 |
| 462 | saber.sa | [SABER platform - Saudi Arabia](https://saber.sa/Home/Index?culture=en-US) | A | agent3 |
| 463 | sansad.in | [Lok Sabha Unstarred Question 2765 answered 10 Mar 2026 - FTAs](https://sansad.in/getFile/loksabhaquestions/annex/187/AU2765_CUAvmx.pdf?source=pqals) | A | agent3 |
| 464 | shiivimports.com.au | [AI-ECTA tariff preference for imported grocery / Shiiv Imports](https://www.shiivimports.com.au/insights/australia-india-ecta-tariff-preference-imported-grocery) | B | agent3 |
| 465 | smartsaudigate.com | [Import Goods into Saudi Arabia: Customs, Duty and SABER](https://smartsaudigate.com/en/blog/import-goods-saudi-arabia-customs-saber) | B | agent3 |
| 466 | snsinsider.com | [Wooden Cutlery Market Size, Share & Growth, 2026-2035 - SNS Insider](https://www.snsinsider.com/reports/wooden-cutlery-market-12002) | C | agent2 |
| 467 | strategicrevenueinsights.com | [Wooden Cutlery Market Projected to Scale to $2.80 billion by 2034 - SRI](https://www.strategicrevenueinsights.com/industry/wooden-cutlery-market) | C | agent2 |
| 468 | suaidglobal.com | [India to USA Shipping Cost 2026 / Suaid Global](https://www.suaidglobal.com/insights/india-to-usa-shipping-cost) | B | agent2 |
| 469 | tariff-sense.com | [What does the Section 301 forced-labor duty add to an entry line?](https://tariff-sense.com/insights/section-301-forced-labor-duties-on-a-real-line) | D | agent3 |
| 470 | tariff-sense.com | [Which Canadian tariff treatment applies to goods from the UK, EU, Japan and India?](https://tariff-sense.com/insights/tariff-treatment-for-goods-from-the-uk-eu-japan-and-india) | B | agent3 |
| 471 | tariffcodecheck.com | [HS Code 4421.99 / US Duty Free - 10.7% +, UK Codes](https://tariffcodecheck.com/hs-code/442199) | D | agent3 |
| 472 | tariffs.tandom.ai | [Combs, hair-slides and the like, other duty rates / HTS 9615.19](https://tariffs.tandom.ai/hts-catalog/9615.19/other) | D | agent3 |
| 473 | tariffschart.com | [HTS 5601.21.00 Duty Rate: 3.6% - Of cotton / 2026](https://tariffschart.com/hs/5601-21-00) | D | agent3 |
| 474 | techeters.com | [HTS 9617: Vacuum flasks and other vacuum vessels, complete / US Import Duty and Tariff Rates 2026](https://techeters.com/tariffs/9617) | D | agent3 |
| 475 | techsciresearch.com | [Bamboo Toothbrush Market Size, Share, and Forecast 2031 - TechSci Research](https://www.techsciresearch.com/report/bamboo-toothbrush-market/14221.html) | C | agent2 |
| 476 | thebigboxbroker.com | [UNFI vs KeHE: Fees, Margins and Which to Pick First - The Big Box Broker](https://thebigboxbroker.com/blog/unfi-vs-kehe-cpg-distributors) | B | agent2 |
| 477 | thehindubusinessline.com | [India-US trade deal timeline: Key dates and developments](https://www.thehindubusinessline.com/news/india-us-trade-pact-a-timeline-of-negotiations-tariff-hikes-and-the-final-breakthrough/article71816339.ece) | C | agent3 |
| 478 | theinsightpartners.com | [Bamboo Toothbrush Market Size, Share & Forecast 2034 - The Insight Partners](https://www.theinsightpartners.com/reports/bamboo-toothbrush-market) | C | agent2 |
| 479 | theinsightpartners.com | [Loofah Market Size, Share & Forecast 2031 - The Insight Partners](https://www.theinsightpartners.com/reports/loofah-market) | C | agent2 |
| 480 | tid.gov.hk | [US: Section 232 Tariff on Steel, Aluminium and Copper](https://www.tid.gov.hk/en/tradecircular/2026/ci3122026.html?categoryId=58) | A | agent3 |
| 481 | trad.co.in | [UAE Import Duty on Indian Goods Under CEPA (2026)](https://www.trad.co.in/blog/uae-import-duty-indian-goods-cepa) | B | agent3 |
| 482 | trade-war.org | [Copper: the US tariff, the refined-metal gap and where the cathodes go - Trade War](https://www.trade-war.org/copper) | B | agent2 |
| 483 | trade.ec.europa.eu | [Delay until December 2026 and other developments in the implementation of the EUDR Regulation / A...](https://trade.ec.europa.eu/access-to-markets/en/news/delay-until-december-2026-and-other-developments-implementation-eudr-regulation) | A | agent3 |
| 484 | transparencymarketresearch.com | [Bamboo Fiber Towel Market Analysis, Size, Share, Growth, Trends, Forecast 2017-2025 - TMR](https://www.transparencymarketresearch.com/bamboo-fiber-towel-market.html) | C | agent2 |
| 485 | triplefrontiers.com | [EU and India sign trade deal as US pact awaits text](https://www.triplefrontiers.com/business/eu-india-free-trade-agreement-signed) | B | agent3 |
| 486 | tulli.fi | [Deforestation Regulation (EUDR) - Finnish Customs](https://tulli.fi/en/deforestation-regulation-eudr) | A | agent3 |
| 487 | u.ae | [Customs duty and tariff / UAE Official Government Portal](https://u.ae/en/information-and-services/finance-and-investment/taxation/clearing-the-customs-and-paying-customs-duty) | A | agent3 |
| 488 | usispf.org | [Important U.S.-India Trade Update - US-India Strategic Partnership Forum](https://usispf.org/press-release/usispf-important-u-s-india-trade-update) | B | agent3 |
| 489 | ustr.gov | [Fact Sheet: USTR Section 301 Action in Response to Failure of 60 Economies to Ban Imports Produce...](https://ustr.gov/about/policy-offices/press-office/fact-sheets/2026/july/fact-sheet-ustr-section-301-action-response-failure-60-economies-ban-imports-produced-forced-labor?m) | A | agent3 |
| 490 | ustr.gov | [USTR Takes Action in Forced Labor Section 301 Investigations](https://ustr.gov/about/policy-offices/press-office/press-releases/2026/july/ustr-takes-action-forced-labor-section-301-investigations?rdst_srcid=3186109) | A | agent3 |
| 491 | ustr.gov | [USTR Makes Determinations and Proposes Actions in 14 Section 301 Investigations Relating to Struc...](https://ustr.gov/about/policy-offices/press-office/press-releases/2026/november/ustr-makes-determinations-and-proposes-actions-14-section-301-investigations-relating-structural) | A | agent3 |
| 492 | ustr.gov | [USTR India Federal Register Notice (structural excess capacity)](https://ustr.gov/sites/default/files/files/Press/Releases/2026/India%20FRN.pdf) | A | agent3 |
| 493 | ustr.gov | [Joint Statement on an Interim Bilateral Trade Agreement US-India (14 Dec 2026)](https://ustr.gov/sites/default/files/files/Press/Releases/2026/JS%20on%20Interim%20BTA%2012.14.2026.pdf) | A | agent3 |
| 494 | ustr.gov | [USTR Report: Section 301 Investigation of India - Structural Excess Capacity and Production in Ma...](https://ustr.gov/sites/default/files/files/Press/Releases/2026/USTR%20Report%20Sec.%20301%20Investigation%20Acts%20Policies%20Practices%20INDIA%20relating%20to%20Struc%20Excess%20Cap%20and%20Prod%20in%20Mfr%20Sectors.pdf) | A | agent3 |
| 495 | veefiling.com | [RoDTEP Scheme 2026: Rates, Period, e-Scrip, Examples](https://veefiling.com/guides/rodtep-export-incentive) | B | agent3 |
| 496 | wearewarp.com | [Chennai to USA shipping - Warp](https://www.wearewarp.com/global/india/chennai) | B | agent2 |
| 497 | wearewarp.com | [HS Code 4419: Tableware and kitchenware, of wood](https://www.wearewarp.com/hs-code/4419) | D | agent3 |
| 498 | wearewarp.com | [HS Code 4421: Other articles of wood / HTS Duty Rates](https://www.wearewarp.com/hs-code/4421) | D | agent3 |
| 499 | wearewarp.com | [HS Code 5601: Wadding of textile materials / HTS Duty Rates](https://www.wearewarp.com/hs-code/5601) | D | agent3 |
| 500 | wearewarp.com | [HS Code 9603: Brooms, brushes / HTS Duty Rates](https://www.wearewarp.com/hs-code/9603) | D | agent3 |
| 501 | wearewarp.com | [HS Code 9617: Vacuum flasks and other vacuum vessels / HTS Duty Rates](https://www.wearewarp.com/hs-code/9617) | D | agent3 |
| 502 | wearewarp.com | [Shipping From India to the USA: 40 ft Container From $6,268 / Warp](https://www.wearewarp.com/shipping-from-india-to-the-us) | B | agent2 |
| 503 | webgate.ec.europa.eu | [Safety Gate: Guidelines on application of EU GPSR by businesses](https://webgate.ec.europa.eu/safety/consumers/consumers_safety_gate/obligationsForBusinesses/documents/Guidelines%20on%20the%20application%20of%20the%20EU%20general%20product%20safety%20legislative%20framework%20by%20businesses.pdf) | A | agent3 |
| 504 | whitehouse.gov | [Suspending Duty-Free De Minimis Treatment for All Countries (EO 14324)](https://www.whitehouse.gov/presidential-actions/2025/07/suspending-duty-free-de-minimis-treatment-for-all-countries) | A | agent3 |
| 505 | whitehouse.gov | [ANNEX: HTSUS modifications effective 24 July 2026 (forced labour Section 301)](https://www.whitehouse.gov/wp-content/uploads/2026/07/ANNEX.pdf) | A | agent3 |
| 506 | wildandstone.com | [Medium Bristle Bamboo Toothbrush - 4 Pack / Wild & Stone](https://www.wildandstone.com/products/bamboo-toothbrush-adult-medium) | B | agent2 |
| 507 | wiseguyreports.com | [Tongue Scrapers Cleaners Market Growth Drivers & Trends 2035 - WiseGuyReports](https://www.wiseguyreports.com/reports/tongue-scrapers-cleaners-market) | C | agent2 |
