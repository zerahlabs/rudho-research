# RUDHO MARKET DOSSIER — SHARED BRIEF FOR RESEARCH AGENTS

Date context: 19 December 2026. Client: RUDHO Sustainable Living, Salem, Tamil Nadu, India (eco-friendly personal care, kitchen and home products). Data must be factual and sourced. Never invent a number, email address, phone number or person's name.

## Product families (14)
| Family | Examples | HS proxy |
|---|---|---|
| Bamboo toothbrushes | adult, kids, colourful, Phoenix | 9603.21 |
| Copper tongue cleaners | copper tongue cleaners / copperware | 7418.10 / 7419.80 |
| Bamboo-blend towels | bath towel, hand towel, kitchen towel roll, napkin | 6302.60 / 6302.91 / 6302.93 |
| Neem wood spoons & kitchen tools | spoons, spatulas, ladles | 4419.90 |
| Neem wood combs | handle, rat-tail, detangle, pocket, kids, LILLY | 9615.19 |
| Natural loofah | oval & rectangle packs of 2 | 4602.19 |
| Coconut coir scrubbers | pack of 5 | 5609 / 1404.90 |
| Bamboo hair brushes | rectangle, oval, kitty, kids | 9603.29 |
| Bamboo/seed pens | bamboo pen, plantable seed pen | 9608.10 / 9608.30 |
| Coconut shell tableware | bowls, cups, half-shells | 4419 / 4421 / 1404.90 |
| Plantable seed calendar & seed balls | seed paper, seed balls | 4910 / 1209.99 |
| Bamboo bottle with infuser | bamboo bottle | 9617.00 |
| Bamboo-stem cotton buds | paper-stem earbuds | 5601.21 |
| Paper tissues & napkins | facial, hand, pocket, circular | 4818 |

## What each agent must do
1. Research every assigned country using web search and direct page fetches (official regulators, customs, trade-promotion boards, marketplaces, company websites, diaspora associations).
2. For every fact (tariff, VAT, threshold, fee, market size, contact, date), capture the exact source URL and what the source says. Grade sources: A = official primary (regulator, treaty, customs, company's own site), B = reputable secondary/directory, C = vendor/consultancy/unverified snippet, D = weak.
3. Contacts: ONLY record an email address or phone number if it appears verbatim on a page you fetched (or in a search-result snippet, then try to fetch the page; if not fetched, grade B and say "search snippet"). NEVER construct, guess or pattern-complete an email/phone. If a site publishes only a contact form, leave email/phone blank and put the contact-page URL. Company website is enough for the "website" field.
4. Priority tier for every organisation in the contacts table (use exactly one of these): P0 = Tamil (organisation/business explicitly Tamil: Tamil Sangam, Tamil association, Chennai/Tamil Nadu origin stated, Tamil-language page, Tamil founder named as Tamil); P1 = South Indian (Telugu, Kannada, Malayalam, Kerala, Andhra, Karnataka, Hyderabad origin or explicitly "South Indian"); P3 = Indian (Indian-origin / Indian grocery / Indian importer or association with no specific South Indian evidence); none = mainstream non-Indian organisation. Record the evidence for the tier in `community_basis` (be specific, e.g., "Federation of Tamil Sangams of North America, Tamil association" or "Indian grocery chain, no South Indian evidence").
5. Priority: find as many relevant organisations as possible that can actually buy or distribute eco-friendly household/personal-care products: importers, distributors, wholesalers, Indian grocery / ethnic-chain buyers, eco/natural retail chains, D2C marketplaces, sourcing agents. Also list diaspora associations/chambers (they rarely buy directly but are useful networks and events) with contact details when published.
6. Include every country's "exporter playbook": import duty / preferential trade agreement status, VAT/GST/sales tax, product certification and labelling, packaging/EPR, wood/plant quarantine, de minimis / low-value import thresholds, payment/currency, trade shows, logistics/ports/transit, key marketplaces (B2C and B2B and IndiaMART-like local equivalents), and top retail chains. Be concise but complete, with numbers and sources.
7. Current-date awareness: it is December 2026. Prefer 2025-2026 pages; flag if a fact is from an older page.

## Output files (UTF-8, CSV with header row, quote fields containing commas)
Write all files into `C:\Users\M.MANISHA\Desktop\Zerah Labs\deepresearch\research\dossiers\` with your assigned prefix `<slug>`:
- `<slug>_findings.md` — structured markdown notes, country by country, with inline source URLs for every numeric claim. Include sections: market snapshot; exporter playbook; marketplaces & retail (B2C, B2B, ethnic, quick-commerce); importers/distributors & contacts table; Tamil/South Indian community associations; trade shows; logistics; open gaps/unverified items.
- `<slug>_contacts.csv` — columns (exact, in this order):
  `country,org_name,org_type,priority_tier,community_basis,city,email,phone,website,contact_page_url,direct_source_url,grade,notes`
  (`org_type` values: importer, distributor, wholesaler, retailer, ecommerce, marketplace, sourcing_agent, association, chamber, trade_show, logistics, government, other.)
- `<slug>_platforms.csv` — columns (exact):
  `country,category,name,url,what_it_is,notes,source_url,grade`
  (`category` values: B2C_marketplace, B2B_marketplace, quick_commerce, ethnic_grocery_online, retail_chain, eco_retail, trade_show, directory, association_platform, logistics, other.)
- `<slug>_sources.csv` — columns (exact):
  `url,domain,title,what_it_shows,grade`

Do not write any other files. Do not fabricate. If a value cannot be verified, leave it blank or write "not found" and list it in the gaps section. Final message: summarize counts (sources, contacts by tier per country) and key findings in under 400 words.
