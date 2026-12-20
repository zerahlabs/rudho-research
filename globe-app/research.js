/* research.js - RUDHO Evidence / Deep Research / Trust module (self-contained)
 * Exposes: window.RudhoResearch
 * No edits to index.html/app.js/styles.css/data required.
 */
(() => {
  'use strict';

  const ATLAS_GENERATED = '2026-12-19';
  const LAST_VISIT_KEY_DEFAULT = 'rudho_research_last_visit_v1';
  const GRADE_RANK = { A: 4, B: 3, C: 2, D: 1 };
  const MARKET_TOKENS = {
    USA: ['US', 'USA', 'UNITED STATES'], CAN: ['CA', 'CAN', 'CANADA'], GBR: ['UK', 'GB', 'GBR', 'UNITED KINGDOM'],
    IRL: ['IE', 'IRL', 'IRELAND', 'EU', 'EU 27'], FRA: ['FR', 'FRA', 'FRANCE', 'EU', 'EU 27'], DEU: ['DE', 'DEU', 'GERMANY', 'EU', 'EU 27'],
    NLD: ['NL', 'NLD', 'NETHERLANDS', 'EU', 'EU 27'], DNK: ['DK', 'DNK', 'DENMARK', 'EU', 'EU 27'], SWE: ['SE', 'SWE', 'SWEDEN', 'EU', 'EU 27'],
    ITA: ['IT', 'ITA', 'ITALY', 'EU', 'EU 27'], ESP: ['ES', 'ESP', 'SPAIN', 'EU', 'EU 27'], POL: ['PL', 'POL', 'POLAND', 'EU', 'EU 27'],
    CHE: ['CH', 'CHE', 'SWITZERLAND', 'EFTA'], AUS: ['AU', 'AUS', 'AUSTRALIA'], NZL: ['NZ', 'NZL', 'NEW ZEALAND'],
    SGP: ['SG', 'SGP', 'SINGAPORE', 'ASEAN'], MYS: ['MY', 'MYS', 'MALAYSIA', 'ASEAN'], JPN: ['JP', 'JPN', 'JAPAN'],
    KOR: ['KR', 'KOR', 'SOUTH KOREA'], ARE: ['AE', 'UAE', 'ARE', 'GCC'], SAU: ['SA', 'SAU', 'SAUDI', 'GCC', 'SAUDI ARABIA'],
    QAT: ['QA', 'QAT', 'GCC'], KWT: ['KW', 'KWT', 'GCC'], BHR: ['BH', 'BHR', 'GCC'], OMN: ['OM', 'OMN', 'GCC'],
    MDV: ['MV', 'MDV', 'MALDIVES'], LKA: ['LK', 'LKA', 'SRI LANKA'], ZAF: ['ZA', 'ZAF', 'SOUTH AFRICA'],
    KEN: ['KE', 'KEN', 'KENYA'], MUS: ['MU', 'MUS', 'MAURITIUS'], IND: ['IN', 'IND', 'INDIA'], NOR: ['NO', 'NOR', 'NORWAY', 'EFTA'],
    AUT: ['AT', 'AUT', 'AUSTRIA', 'EU', 'EU 27'], BEL: ['BE', 'BEL', 'BELGIUM', 'EU', 'EU 27'], THA: ['TH', 'THA', 'THAILAND', 'ASEAN'],
    BRA: ['BR', 'BRA', 'BRAZIL'], MEX: ['MX', 'MEX', 'MEXICO'], NGA: ['NG', 'NGA', 'NIGERIA'], TWN: ['TW', 'TWN', 'TAIWAN'],
    TZA: ['TZ', 'TZA', 'TANZANIA'], CHL: ['CL', 'CHL', 'CHILE'], CZE: ['CZ', 'CZE', 'CZECHIA', 'EU', 'EU 27'],
    ISR: ['IL', 'ISR', 'ISRAEL'], NPL: ['NP', 'NPL', 'NEPAL'],
  };
  const COUNTRY_ALIASES = { 'United States': ['US', 'USA', 'America'], 'United Kingdom': ['UK', 'Britain', 'GB'], 'United Arab Emirates': ['UAE', 'Dubai'], 'South Korea': ['Korea', 'KR'] };

  let ctx = {};
  let sourcesCache = null;
  let dossiersCache = null;
  let sourcesPromise = null;
  let dossiersPromise = null;

  function esc(s) { return (ctx.esc || ((v) => String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')))(s); }
  function fmtDate(v) { return ctx.fmtDate ? ctx.fmtDate(v) : (v || 'n/a'); }
  function norm(s) { return String(s || '').toLowerCase().trim(); }
  function has(hay, needle) { return norm(hay).includes(norm(needle)); }
  function uniq(arr) { return [...new Set((arr || []).filter(Boolean))]; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function num(v) { const n = Number(v); return Number.isFinite(n) ? n : null; }
  function parseDate(v) {
    if (!v) return null;
    const s = String(v).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) { const d = new Date(s + 'T00:00:00Z'); return isNaN(d) ? null : d; }
    if (/^\d{4}-\d{2}$/.test(s)) { const d = new Date(s + '-01T00:00:00Z'); return isNaN(d) ? null : d; }
    const d = new Date(s); return isNaN(d) ? null : d;
  }
  function daysSince(dateStr) {
    const d = parseDate(dateStr); if (!d) return null;
    const base = parseDate(ATLAS_GENERATED) || new Date();
    return Math.round((base - d) / 86400000);
  }
  function freshnessFromDate(dateStr) {
    const days = daysSince(dateStr);
    if (days == null) return { label: 'Unknown', cls: 'rr-badge-neutral', days: null, detail: 'no dated record' };
    if (days <= 90) return { label: 'Fresh', cls: 'rr-badge-fresh', days, detail: `${days}d old` };
    if (days <= 180) return { label: 'Aging', cls: 'rr-badge-aging', days, detail: `${days}d old` };
    return { label: 'Stale', cls: 'rr-badge-stale', days, detail: `${days}d old` };
  }
  function gradeBadge(g) {
    const grade = String(g || 'D').toUpperCase();
    const cls = {A:'rr-badge-a',B:'rr-badge-b',C:'rr-badge-c',D:'rr-badge-d'}[grade] || 'rr-badge-d';
    const meaning = {A:'primary/official',B:'reputable secondary',C:'indicative',D:'weak'}[grade] || 'weak';
    return `<span class="rr-badge ${cls}" title="Confidence ${grade}: ${meaning}">${grade}</span>`;
  }
  function confidenceMeta(grade, sourceCount, lastDate) {
    const fresh = freshnessFromDate(lastDate || ATLAS_GENERATED);
    return `<span class="rr-badges">${gradeBadge(grade)}<span class="rr-badge rr-badge-neutral" title="Supporting source records">${sourceCount || 0} src</span><span class="rr-badge ${fresh.cls}" title="Freshness based on last known date">${fresh.label}${fresh.days != null ? ` · ${fresh.days}d` : ''}</span></span>`;
  }
  function gradeFromSources(items) {
    let best = 'D';
    for (const it of items || []) {
      const g = String(it.grade || it.evidence_grade || 'D').toUpperCase();
      if ((GRADE_RANK[g] || 0) > (GRADE_RANK[best] || 0)) best = g;
    }
    return best;
  }
  function avgGrade(items) {
    const vals = (items || []).map(i => GRADE_RANK[String(i.grade || 'D').toUpperCase()] || 1);
    if (!vals.length) return 'D';
    const a = vals.reduce((s,v)=>s+v,0)/vals.length;
    if (a >= 3.5) return 'A'; if (a >= 2.5) return 'B'; if (a >= 1.5) return 'C'; return 'D';
  }

  function getAtlas() { return ctx.atlas || window.__RUDHO_ATLAS__ || window.atlas || null; }
  function getCountries() { const a = getAtlas(); return (a && a.countries) || []; }
  function resolveCountry(input) {
    const countries = getCountries();
    if (!input) return (typeof ctx.getSelectedCountry === 'function' ? ctx.getSelectedCountry() : null) || null;
    if (typeof input === 'object') return input;
    const needle = norm(input);
    return countries.find(c => norm(c.iso3) === needle || norm(c.country) === needle || norm(c.iso) === needle) || null;
  }
  function countryTokens(country) {
    if (!country) return [];
    const toks = [country.country, country.iso3, country.iso, ...(COUNTRY_ALIASES[country.country] || []), ...((MARKET_TOKENS[country.iso3] || []))];
    return uniq(toks.map(norm).filter(t => t && t.length >= 2));
  }
  function countryNameMatch(value, country) {
    if (!country) return false;
    const v = norm(value);
    if (!v) return false;
    const name = norm(country.country);
    if (v === name || v.includes(name) || name.includes(v)) return true;
    for (const a of (COUNTRY_ALIASES[country.country] || [])) { const aa = norm(a); if (aa && (v === aa || v.includes(aa))) return true; }
    return false;
  }
  function eventMatchesCountry(ev, country) {
    if (!country) return true;
    const market = String(ev.market || '').toUpperCase();
    const toks = (MARKET_TOKENS[country.iso3] || [country.iso3, country.country]).map(t => String(t).toUpperCase());
    const parts = market.split(/[^A-Z0-9]+/).filter(Boolean);
    for (const t of toks) {
      if (t.includes(' ')) { if (market.includes(t)) return true; continue; }
      if (parts.includes(t)) return true;
      // EU/GCC broad tokens count as match for member markets
      if ((t === 'EU 27' || t === 'EU') && (parts.includes('EU') || market.includes('EU 27'))) return true;
      if (t === 'GCC' && market.includes('GCC')) return true;
      if (t === 'EFTA' && market.includes('EFTA')) return true;
    }
    // also title/scope fallback
    const blob = `${ev.title || ''} ${ev.city_or_scope || ''} ${ev.action_required || ''}`.toLowerCase();
    if (blob.includes(norm(country.country))) return true;
    return false;
  }
  function familyMatches(value, familyId, familyLabel) {
    const v = norm(value);
    const fid = norm(familyId);
    const fl = norm(familyLabel);
    if (!fid && !fl) return true;
    if (fid && (v === fid || v.includes(fid))) return true;
    // loose label words
    if (fl) {
      const words = fl.split(/[^a-z0-9]+/).filter(w => w.length >= 4);
      let hits = 0;
      for (const w of words) if (v.includes(w)) hits++;
      if (hits >= 1 && (words.length <= 2 || hits >= 2)) return true;
    }
    return false;
  }
  function sourceMatches(source, country, familyId, familyLabel) {
    const blob = `${source.title || ''} ${source.what_it_shows || ''} ${source.url || ''} ${source.domain || ''}`.toLowerCase();
    let countryOk = !country;
    if (country) {
      const name = norm(country.country);
      const iso3 = norm(country.iso3);
      countryOk = blob.includes(name) || blob.includes(iso3) || (COUNTRY_ALIASES[country.country] || []).some(a => blob.includes(norm(a)));
      // special cases
      if (!countryOk && country.iso3 === 'USA') countryOk = /\b(us|usa|united states|fda|usda|cbp|cpsc)\b/.test(blob);
      if (!countryOk && country.iso3 === 'GBR') countryOk = /\b(uk|united kingdom|hmrc|defra|ofsi)\b/.test(blob);
      if (!countryOk && country.iso3 === 'ARE') countryOk = /\b(uae|dubai|emirates|gso|moiat)\b/.test(blob);
    }
    let familyOk = !(familyId || familyLabel);
    if (!familyOk) {
      familyOk = familyMatches(blob, familyId, familyLabel);
      if (!familyOk && familyId === 'copper') familyOk = /copper|tongue|oral/.test(blob);
      if (!familyOk && familyId === 'toothbrush') familyOk = /toothbrush|bamboo brush|oral/.test(blob);
      if (!familyOk && familyId === 'towel') familyOk = /towel|textile|bath/.test(blob);
    }
    return countryOk && familyOk;
  }

  async function loadSources() {
    if (sourcesCache) return sourcesCache;
    if (!sourcesPromise) {
      sourcesPromise = (async () => {
        try {
          if (typeof ctx.sourcesLoader === 'function') sourcesCache = await ctx.sourcesLoader();
          else if (getAtlas() && Array.isArray(getAtlas().sources)) sourcesCache = getAtlas().sources;
          else { const r = await fetch('./data/sources.json'); sourcesCache = await r.json(); }
        } catch (_) { sourcesCache = []; }
        return sourcesCache || [];
      })();
    }
    return sourcesPromise;
  }
  async function loadDossiers() {
    if (dossiersCache) return dossiersCache;
    if (!dossiersPromise) {
      dossiersPromise = (async () => {
        try {
          if (typeof ctx.dossiersLoader === 'function') dossiersCache = await ctx.dossiersLoader();
          else { const r = await fetch('./data/dossiers.json'); dossiersCache = await r.json(); }
        } catch (_) { dossiersCache = {}; }
        return dossiersCache || {};
      })();
    }
    return dossiersPromise;
  }
  function getFamily(atlas, familyId) {
    if (!atlas || !familyId) return null;
    return (atlas.families || []).find(f => f.family_id === familyId) || null;
  }
  function getHeatCell(atlas, familyId, iso3) {
    if (!atlas || !atlas.heatmap || !familyId || !iso3) return null;
    return (atlas.heatmap[familyId] || {})[iso3] || null;
  }

  function collectEvidence(country, familyId) {
    const atlas = getAtlas() || {};
    const fam = getFamily(atlas, familyId);
    const familyLabel = fam ? (fam.family || fam.family_id) : (familyId || '');
    const countries = atlas.countries || [];
    const byIso = new Map(countries.map(c => [c.iso3, c]));
    const flows = (atlas.vendor_flows || []).filter(r => {
      const cOk = !country || countryNameMatch(r.buyer_country, country);
      const fOk = !(familyId || familyLabel) || norm(r.family_id) === norm(familyId) || familyMatches(`${r.product_desc || ''} ${r.family_id || ''}`, familyId, familyLabel);
      return cOk && fOk;
    });
    const fob = (atlas.fob_benchmarks || []).filter(r => {
      const cOk = !country || countryNameMatch(r.dest_country, country) || norm(r.corridor).includes(norm(country.country));
      const fOk = !(familyId || familyLabel) || norm(r.family_id) === norm(familyId) || familyMatches(`${r.product_desc || ''} ${r.family_id || ''}`, familyId, familyLabel);
      return cOk && fOk;
    });
    const retail = (atlas.price_benchmarks || []).filter(r => {
      const cOk = !country || countryNameMatch(r.country, country);
      const fOk = !(familyId || familyLabel) || norm(r.family_id) === norm(familyId) || familyMatches(`${r.product_title || ''} ${r.family_id || ''}`, familyId, familyLabel);
      return cOk && fOk;
    });
    const freight = (atlas.freight_lanes || []).filter(r => {
      if (!country) return true;
      return countryNameMatch(r.dest_country, country) || norm(r.country_norm) === norm(country.country);
    });
    const events = (atlas.events || []).filter(r => eventMatchesCountry(r, country));
    const priceLines = (atlas.price_lines || []).filter(r => {
      if (!(familyId || familyLabel)) return false;
      const blob = `${r.family || ''} ${r.product || ''} ${r.hs_recommended || ''} ${r.hs_given || ''}`;
      return familyMatches(blob, familyId, familyLabel) || (fam && norm(r.family).includes(norm(fam.family).split(' ')[0]));
    });
    const familyRows = (atlas.families || []).filter(f => !familyId || f.family_id === familyId);
    // contacts/platforms counts for market facts
    const contacts = (atlas.contacts || []).filter(r => !country || countryNameMatch(r.country, country));
    const platforms = (atlas.platforms || []).filter(r => !country || countryNameMatch(r.country, country) || norm(r.country) === 'global');

    // dedupe/sort helpers
    flows.sort((a,b) => (Number(b.has_monthly_rate) - Number(a.has_monthly_rate)) || ((GRADE_RANK[b.grade]||0)-(GRADE_RANK[a.grade]||0)) || String(a.buyer_company).localeCompare(String(b.buyer_company)));
    fob.sort((a,b)=> (parseDate(b.observation_window) - parseDate(a.observation_window)) || ((GRADE_RANK[b.grade]||0)-(GRADE_RANK[a.grade]||0)));
    retail.sort((a,b)=> (Number(b.per_unit_usd_num||0) - Number(a.per_unit_usd_num||0)));
    freight.sort((a,b)=> (parseDate(b.quote_date) - parseDate(a.quote_date)) || ((GRADE_RANK[b.grade]||0)-(GRADE_RANK[a.grade]||0)));
    events.sort((a,b)=> String(b.sort_date||'').localeCompare(String(a.sort_date||'')));

    return { atlas, country, familyId, family: fam, familyLabel, flows, fob, retail, freight, events, priceLines, familyRows, contacts, platforms, byIso };
  }

  function computeResearchDepth(ev, matchedSources) {
    const types = [
      { key: 'market', label: 'Market facts', present: !!ev.country || ev.familyRows.length > 0 },
      { key: 'tariff', label: 'Tariff/compliance', present: !!(ev.country && (ev.country.fta || ev.country.compliance || ev.country.vat)) },
      { key: 'flows', label: 'Vendor/import flows', present: ev.flows.length > 0 },
      { key: 'fob', label: 'FOB benchmarks', present: ev.fob.length > 0 },
      { key: 'retail', label: 'Retail benchmarks', present: ev.retail.length > 0 },
      { key: 'freight', label: 'Freight lanes', present: ev.freight.length > 0 },
      { key: 'events', label: 'Events/deadlines', present: ev.events.length > 0 },
      { key: 'sources', label: 'Source records', present: matchedSources.length > 0 },
      { key: 'dossier', label: 'Dossier narrative', present: !!(ev.country && ev.country.dossier) },
    ];
    const presentCount = types.filter(t => t.present).length;
    const gradeScore = (() => {
      const g = avgGrade(matchedSources.length ? matchedSources : [...ev.flows, ...ev.fob, ...ev.retail, ...ev.freight, ...ev.events]);
      return ({A:1,B:.75,C:.5,D:.25}[g] || .25);
    })();
    const freshness = freshnessFromDate(mostRecentDate(ev));
    const freshnessScore = freshness.label === 'Fresh' ? 1 : freshness.label === 'Aging' ? .6 : freshness.label === 'Stale' ? .25 : .4;
    const diversity = domainDiversity(matchedSources);
    const diversityScore = clamp(diversity.count / 8, 0, 1);
    const score = Math.round((presentCount / types.length) * 55 + gradeScore * 20 + freshnessScore * 15 + diversityScore * 10);
    let band = 'Weak';
    if (score >= 80) band = 'Deep';
    else if (score >= 60) band = 'Workable';
    else if (score >= 40) band = 'Thin';
    return { score, band, presentCount, totalTypes: types.length, types, grade: avgGrade(matchedSources.length ? matchedSources : ev.flows), freshness, diversityCount: diversity.count, domains: diversity.domains };
  }

  function mostRecentDate(ev) {
    const dates = [];
    dates.push((ev.atlas.meta || {}).generated || ATLAS_GENERATED);
    ev.events.forEach(e => dates.push(e.sort_date));
    ev.freight.forEach(f => dates.push(f.quote_date));
    // observation windows can be ranges; take the right side / last 4-digit year-month/day chunk
    const pickObs = (v) => {
      const s = String(v || '');
      const m = s.match(/(\d{4}-\d{2}-\d{2}|\d{4}-\d{2}|\d{4})/g);
      return m ? m[m.length - 1] : null;
    };
    ev.fob.forEach(r => dates.push(pickObs(r.observation_window)));
    ev.flows.forEach(r => dates.push(pickObs(r.observation_window)));
    ev.retail.forEach(r => dates.push((ev.atlas.meta || {}).generated));
    const valid = dates.map(parseDate).filter(Boolean).sort((a,b)=>b-a);
    return valid[0] ? valid[0].toISOString().slice(0,10) : ATLAS_GENERATED;
  }

  function domainDiversity(sources) {
    const domains = uniq((sources || []).map(s => (s.domain || '').toLowerCase()).filter(Boolean));
    return { count: domains.length, domains: domains.slice(0, 12) };
  }

  function triangulationFor(ev, matchedSources) {
    const typeSupport = [
      ev.flows.length > 0,
      ev.fob.length > 0,
      ev.retail.length > 0,
      ev.freight.length > 0,
      ev.events.length > 0,
      matchedSources.length > 0,
      !!(ev.country && ev.country.dossier)
    ].filter(Boolean).length;
    const srcDomains = domainDiversity(matchedSources).count;
    const primaryish = matchedSources.filter(s => ['A','B'].includes(String(s.grade||'').toUpperCase())).length;
    let label = 'Single-source';
    let cls = 'rr-badge-d';
    if (typeSupport >= 4 && srcDomains >= 3) { label = 'Multi-source verified'; cls = 'rr-badge-a'; }
    else if (typeSupport >= 2 || srcDomains >= 2) { label = '2-source corroborated'; cls = 'rr-badge-b'; }
    return { label, cls, typeSupport, srcDomains, primaryish };
  }

  function getAssumptions(ev) {
    const country = ev.country;
    const fam = ev.family;
    const duty = country ? (country.iso3 === 'USA' && ev.familyId === 'copper' ? 'US copper line: 53% duty risk (Sec 232 context) used as caution default; verify HTS/tariff at quote time.' : (country.fta_cat === 'fta' || country.fta_cat === 'hub' ? 'Duty default 0% for active FTA/origin hub lanes; actual duty depends on exact HS + origin proof/COO.' : (country.iso3 === 'USA' ? 'US default 10% baseline used where no line-specific override exists; verify current HTS/Section 301/AD-CVD.' : 'Default duty from lane/FTA category; verify exact HS and current schedule before pricing.'))) : 'Duty defaults are lane-specific; no country selected.';
    return [
      { key: 'Atlas baseline date', value: `Atlas generated ${ATLAS_GENERATED}. Records older than this are age-stamped from this baseline.`, basis: 'atlas.meta.generated', confidence: 'A' },
      { key: 'Duty / tariff', value: duty, basis: 'country.fta_cat + family override rules', confidence: country ? 'B' : 'C' },
      { key: 'Freight', value: 'Freight rates shown are indicative port-to-port quotes (not landed). Use quote_date and lane notes; re-quote before booking.', basis: 'atlas.freight_lanes.quote_date/notes', confidence: 'B' },
      { key: 'FX / retail markup', value: 'Retail per-unit USD values are normalized benchmarks for signal only; FX, VAT/sales tax, promo pricing, and channel margin vary by retailer/date.', basis: 'atlas.price_benchmarks', confidence: 'B' },
      { key: 'Lead times', value: `Transit shown as lane range${country && country.transit ? ` (${country.transit})` : ''}; production, stuffing, customs, and last-mile add time and are not fully modeled.`, basis: 'country.transit + freight_lanes.transit_days', confidence: 'C' },
      { key: 'MOQ / supplier terms', value: 'MOQ/payment terms are often missing in scraped/import records; treat as unknown until vendor confirms in writing.', basis: 'vendor_flows/fob_benchmarks incomplete MOQ', confidence: 'D' },
      { key: 'Evidence precedence', value: 'Official/primary sources (A) outrank secondary (B), indicative (C), and weak (D). A single record is never treated as market truth.', basis: 'source.grade', confidence: 'A' },
      { key: 'HS mapping', value: `HS mapping is product-family guidance${fam && fam.hs_codes ? ` (${fam.hs_codes.join(', ')})` : ''}; confirm final HS with customs broker before shipment.`, basis: 'atlas.families.hs_codes / price_lines', confidence: 'B' },
    ];
  }

  function getFreshnessSummary(inputCountry) {
    const ev = collectEvidence(resolveCountry(inputCountry), null);
    const recent = mostRecentDate(ev);
    const fresh = freshnessFromDate(recent);
    const domains = domainDiversity((getAtlas()?.sources || []));
    return { atlasGenerated: ATLAS_GENERATED, mostRecentEvidence: recent, freshness: fresh, sourceDomainCount: (getAtlas()?.meta?.summary?.sources_unique_domains) || domains.count };
  }

  function buildChangeLog(ev, lastVisitIso) {
    const items = [];
    items.push({ date: ATLAS_GENERATED, kind: 'baseline', grade: 'A', title: 'Atlas generated baseline', detail: `RUDHO atlas dataset generated (${ATLAS_GENERATED}).`, source: 'atlas.meta.generated' });
    ev.events.slice(0, 8).forEach(e => items.push({ date: e.sort_date || '', kind: e.kind || 'event', grade: e.grade || 'B', title: e.title || 'Event', detail: `${e.market || ''}${e.action_required ? ` — ${e.action_required}` : ''}`, source: e.official_url || '' }));
    ev.freight.slice(0, 4).forEach(f => items.push({ date: f.quote_date || '', kind: 'freight_quote', grade: f.grade || 'B', title: `Freight quote: ${f.origin_port || 'Origin'} -> ${f.dest_port || f.dest_country || ''}`, detail: `${f.mode || ''} ${f.indicative_rate_usd ? `USD ${f.indicative_rate_usd}` : ''} (${f.transit_days || '?'} days)`.trim(), source: f.source_url || '' }));
    // de-dupe by title+date
    const seen = new Set();
    const dedup = [];
    for (const it of items) {
      const k = `${it.date}|${it.title}|${it.kind}`;
      if (seen.has(k)) continue; seen.add(k); dedup.push(it);
    }
    dedup.sort((a,b)=> String(b.date||'').localeCompare(String(a.date||'')));
    const lastVisit = parseDate(lastVisitIso);
    const annotated = dedup.map(it => {
      const d = parseDate(it.date);
      const isNew = !!(lastVisit && d && d > lastVisit);
      return { ...it, isNewSinceVisit: isNew };
    });
    return { items: annotated.slice(0, 10), lastVisitIso: lastVisitIso || null, newCount: annotated.filter(i=>i.isNewSinceVisit).length };
  }
  function renderMarketFacts(ev, depth, tri) {
    const c = ev.country;
    const f = ev.family;
    const hs = (f && f.hs_codes && f.hs_codes.length) ? f.hs_codes.join(', ') : ((ev.priceLines[0] && (ev.priceLines[0].hs_recommended || ev.priceLines[0].hs_given)) || 'n/a');
    const topLane = ev.freight[0];
    const topFlow = ev.flows[0];
    const topFob = ev.fob[0];
    const lastDate = mostRecentDate(ev);
    const facts = [];
    if (c) {
      facts.push({ label: 'Market / lane', value: `${c.country} (${c.iso3}) · ${c.region || 'n/a'}`, note: `Tier ${c.tier || 'n/a'} · hub ${c.hub || 'n/a'}`, grade: 'A', sources: 1, date: ATLAS_GENERATED });
      facts.push({ label: 'Trade access', value: c.fta_label || c.fta_cat || 'n/a', note: c.fta || 'No FTA note in atlas.', grade: c.fta ? 'A' : 'C', sources: c.fta ? 1 : 0, date: ATLAS_GENERATED });
      facts.push({ label: 'Compliance gate', value: c.compliance || 'No compliance note in atlas.', note: `VAT/GST: ${c.vat || 'n/a'} · De minimis: ${c.deminimis || 'n/a'} · EPR: ${c.epr || 'n/a'}`, grade: c.compliance ? 'B' : 'C', sources: c.compliance ? 1 : 0, date: ATLAS_GENERATED });
      facts.push({ label: 'Ports / transit', value: c.ports || 'n/a', note: `Transit: ${c.transit || 'n/a'}`, grade: 'B', sources: 1, date: ATLAS_GENERATED });
    } else {
      facts.push({ label: 'Market selection', value: 'No country selected', note: 'Select a country in the atlas to build a country-specific evidence pack.', grade: 'D', sources: 0, date: ATLAS_GENERATED });
    }
    if (f) {
      const cell = c ? getHeatCell(ev.atlas, f.family_id, c.iso3) : null;
      const demand = cell ? `Demand ${cell.imports > 0 ? `$${cell.imports.toFixed(2)}M` : (cell.imports === 0 ? '$0M (no import line)' : 'n/a')} · India ${cell.india > 0 ? `$${cell.india.toFixed(2)}M` : 'n/a'} · gap ${cell.gap > 0 ? `$${cell.gap.toFixed(2)}M` : 'n/a'}` : `Family: ${f.family || f.family_id}`;
      facts.push({ label: 'Product / HS focus', value: `${f.family || f.family_id}`, note: `HS: ${hs}. ${demand}`, grade: f.evidence_grade ? String(f.evidence_grade).split('/')[0].trim() : 'B', sources: 1, date: ATLAS_GENERATED });
    } else {
      facts.push({ label: 'Product / HS focus', value: 'No product family selected', note: 'Choose a family to narrow flows, benchmarks, and HS evidence.', grade: 'C', sources: 0, date: ATLAS_GENERATED });
    }
    facts.push({ label: 'Top observed flow', value: topFlow ? `${topFlow.buyer_company} <- ${topFlow.supplier_company}` : 'No vendor/import flow match', note: topFlow ? `${topFlow.product_desc || ''} (${topFlow.observation_window || 'window n/a'})` : 'No matching vendor_flows row for current filter.', grade: topFlow ? (topFlow.grade || 'B') : 'D', sources: topFlow ? 1 : 0, date: topFlow ? (String(topFlow.observation_window||'').match(/(\d{4}-\d{2}-\d{2}|\d{4}-\d{2}|\d{4})/g)||[]).pop() : null });
    facts.push({ label: 'Top FOB benchmark', value: topFob ? `${topFob.corridor || (topFob.origin_country+' -> '+topFob.dest_country)}` : 'No FOB benchmark match', note: topFob ? `${topFob.product_desc || ''} · ${topFob.unit_price_usd || 'price n/a'} (${topFob.observation_window || 'n/a'})` : 'No matching fob_benchmarks row.', grade: topFob ? (topFob.grade || 'B') : 'D', sources: topFob ? 1 : 0, date: topFob ? (String(topFob.observation_window||'').match(/(\d{4}-\d{2}-\d{2}|\d{4}-\d{2}|\d{4})/g)||[]).pop() : null });
    facts.push({ label: 'Freight signal', value: topLane ? `${topLane.origin_port || 'Origin'} -> ${topLane.dest_port || topLane.dest_country}` : 'No freight lane match', note: topLane ? `${topLane.mode || ''} · USD ${topLane.indicative_rate_usd || 'n/a'} · ${topLane.transit_days || '?'} days · ${topLane.notes || ''}` : 'No matching freight_lanes row.', grade: topLane ? (topLane.grade || 'B') : 'D', sources: topLane ? 1 : 0, date: topLane ? topLane.quote_date : null });

    return `
      <div class="rr-card rr-card-full">
        <div class="rr-card-h">
          <div>
            <div class="rr-card-t">Market Facts / Evidence Pack</div>
            <div class="rr-meta">Corridor: ${esc(c ? c.country : 'All markets')}${f ? ` / ${esc(f.family_id)}` : ''} · last known ${esc(lastDate)}</div>
          </div>
          <div class="rr-badges">
            <span class="rr-badge ${tri.cls}" title="Triangulation based on evidence types and source domains">${esc(tri.label)}</span>
            ${confidenceMeta(depth.grade, (ev.matchedSourcesCount||0), lastDate)}
          </div>
        </div>
        <ul class="rr-list">
          ${facts.map(x => `
            <li class="rr-item">
              <div class="rr-item-top">
                <div class="rr-item-title"><strong>${esc(x.label)}:</strong> ${esc(x.value)}</div>
                ${confidenceMeta(x.grade, x.sources, x.date || lastDate)}
              </div>
              <div class="rr-item-body">${esc(x.note)}</div>
            </li>`).join('')}
        </ul>
      </div>`;
  }

  function renderDepthCard(depth, tri, ev) {
    const freshness = depth.freshness;
    const lastDate = mostRecentDate(ev);
    const pct = clamp(depth.score, 0, 100);
    return `
      <div class="rr-card">
        <div class="rr-card-h"><div class="rr-card-t">Research Depth</div><div class="rr-meta">score is computed from atlas evidence</div></div>
        <div class="rr-depth">
          <div class="rr-depth-score"><b>${pct}</b><span>/100</span></div>
          <div class="rr-depth-meta">
            <div class="rr-line"><span>Band</span><strong>${esc(depth.band)}</strong></div>
            <div class="rr-line"><span>Evidence types</span><strong>${depth.presentCount}/${depth.totalTypes}</strong></div>
            <div class="rr-line"><span>Triangulation</span><strong>${esc(tri.label)}</strong></div>
            <div class="rr-line"><span>Freshness</span><strong>${esc(freshness.label)}${freshness.days!=null?` (${freshness.days}d)`:''}</strong></div>
            <div class="rr-bar"><span style="width:${pct}%"></span></div>
          </div>
        </div>
        <div class="rr-chips" style="margin-top:8px;">
          ${depth.types.map(t => `<span class="rr-chip">${esc(t.label)}<b>${t.present ? 'yes' : 'no'}</b></span>`).join('')}
        </div>
        <div class="rr-item-foot" style="margin-top:8px;">
          <span>source domains: ${depth.diversityCount}</span>
          <span>last known: ${esc(lastDate)}</span>
          <span>atlas generated: ${esc(ATLAS_GENERATED)}</span>
        </div>
      </div>`;
  }

  function renderTrustCard(ev, tri, matchedSources) {
    const lastDate = mostRecentDate(ev);
    const fresh = freshnessFromDate(lastDate);
    const domains = domainDiversity(matchedSources);
    const gradeCounts = {A:0,B:0,C:0,D:0};
    matchedSources.forEach(s => { const g = String(s.grade||'D').toUpperCase(); gradeCounts[g] = (gradeCounts[g]||0)+1; });
    const sourceTotal = matchedSources.length;
    return `
      <div class="rr-card">
        <div class="rr-card-h"><div class="rr-card-t">Trust / Quality</div><div class="rr-meta">no fabricated external facts</div></div>
        <div class="rr-kpis">
          <div class="rr-kpi"><div class="rr-kpi-v">${sourceTotal}</div><div class="rr-kpi-l">Matched sources</div><div class="rr-kpi-s">A:${gradeCounts.A} B:${gradeCounts.B} C:${gradeCounts.C} D:${gradeCounts.D}</div></div>
          <div class="rr-kpi"><div class="rr-kpi-v">${domains.count}</div><div class="rr-kpi-l">Source domains</div><div class="rr-kpi-s">diversity signal</div></div>
          <div class="rr-kpi"><div class="rr-kpi-v">${tri.typeSupport}</div><div class="rr-kpi-l">Evidence types</div><div class="rr-kpi-s">supporting corridor</div></div>
          <div class="rr-kpi"><div class="rr-kpi-v">${fresh.days == null ? 'n/a' : fresh.days+'d'}</div><div class="rr-kpi-l">Age</div><div class="rr-kpi-s">${esc(fresh.label)}</div></div>
        </div>
        <div style="margin-top:8px; display:flex; gap:6px; flex-wrap:wrap;">
          <span class="rr-badge ${tri.cls}">${esc(tri.label)}</span>
          <span class="rr-badge ${fresh.cls}">${esc(fresh.label)}</span>
          <span class="rr-badge rr-badge-neutral">last known ${esc(lastDate)}</span>
        </div>
        <div class="rr-note" style="margin-top:8px;">
          Confidence labels: A official/primary, B reputable secondary, C indicative, D weak. Triangulation is based on independent evidence types + source domains present in atlas data.
        </div>
      </div>`;
  }
  function renderTableCard(title, meta, rowsHtml, minWidth=520) {
    return `
      <div class="rr-card rr-card-full">
        <div class="rr-card-h"><div class="rr-card-t">${esc(title)}</div><div class="rr-meta">${esc(meta)}</div></div>
        <div class="rr-table-wrap"><table class="rr-table" style="min-width:${minWidth}px">${rowsHtml}</table></div>
      </div>`;
  }

  function renderEvidenceTables(ev) {
    const flowRows = ev.flows.slice(0, 8);
    const fobRows = ev.fob.slice(0, 8);
    const retailRows = ev.retail.slice(0, 8);
    const freightRows = ev.freight.slice(0, 8);
    const eventRows = ev.events.slice(0, 8);

    const flows = flowRows.length ? renderTableCard('Vendor / Import Flows', `${ev.flows.length} match(es) · showing ${flowRows.length}`, `
      <thead><tr><th>Buyer</th><th>Supplier</th><th>Product</th><th>Signal</th><th>Confidence</th></tr></thead>
      <tbody>${flowRows.map(r => {
        const last = (String(r.observation_window||'').match(/(\d{4}-\d{2}-\d{2}|\d{4}-\d{2}|\d{4})/g)||[]).pop() || ATLAS_GENERATED;
        const signal = [r.monthly_import_rate ? `${r.monthly_import_rate}/mo` : '', r.unit_price_usd ? `@ ${r.unit_price_usd}` : '', r.observation_window || ''].filter(Boolean).join(' · ');
        const src = r.source_url ? `<a class="rr-link" href="${esc(r.source_url)}" target="_blank" rel="noopener noreferrer">source</a>` : '';
        return `<tr>
          <td>${esc(r.buyer_company || '')}<div class="rr-meta">${esc(r.buyer_country || '')}</div></td>
          <td>${esc(r.supplier_company || '')}<div class="rr-meta">${esc(r.supplier_country || '')}</div></td>
          <td>${esc(r.product_desc || r.family_id || '')}<div class="rr-meta">HS ${esc(r.hs_code || 'n/a')}</div></td>
          <td>${esc(signal || 'n/a')}<div class="rr-meta">${src}</div></td>
          <td>${confidenceMeta(r.grade || 'B', 1, last)}</td>
        </tr>`;
      }).join('')}</tbody>`, 760) : `<div class="rr-card rr-card-full"><div class="rr-card-h"><div class="rr-card-t">Vendor / Import Flows</div><div class="rr-meta">0 matches</div></div><div class="rr-empty">No vendor/import flow rows match this country+family filter. Keep this as an evidence gap, not a negative claim.</div></div>`;

    const fob = fobRows.length ? renderTableCard('FOB / Shipment Benchmarks', `${ev.fob.length} match(es) · showing ${fobRows.length}`, `
      <thead><tr><th>Corridor</th><th>Product</th><th>Observed</th><th>Source</th><th>Confidence</th></tr></thead>
      <tbody>${fobRows.map(r => {
        const last = (String(r.observation_window||'').match(/(\d{4}-\d{2}-\d{2}|\d{4}-\d{2}|\d{4})/g)||[]).pop() || ATLAS_GENERATED;
        const obs = [r.unit_price_usd, r.observed_volume_qty, r.observed_value_usd ? `USD ${r.observed_value_usd}` : ''].filter(Boolean).join(' · ');
        return `<tr>
          <td>${esc(r.corridor || `${r.origin_country||''} -> ${r.dest_country||''}`)}<div class="rr-meta">${esc(r.observation_window || '')}</div></td>
          <td>${esc(r.product_desc || r.family_id || '')}<div class="rr-meta">HS ${esc(r.hs_code || 'n/a')}</div></td>
          <td>${esc(obs || 'n/a')}</td>
          <td>${r.source_url ? `<a class="rr-link" href="${esc(r.source_url)}" target="_blank" rel="noopener noreferrer">${esc(r.source_aggregator || 'source')}</a>` : esc(r.source_aggregator || 'n/a')}</td>
          <td>${confidenceMeta(r.grade || 'B', 1, last)}</td>
        </tr>`;
      }).join('')}</tbody>`, 760) : `<div class="rr-card rr-card-full"><div class="rr-card-h"><div class="rr-card-t">FOB / Shipment Benchmarks</div><div class="rr-meta">0 matches</div></div><div class="rr-empty">No FOB benchmark rows match this filter.</div></div>`;

    const retailBench = retailRows.length ? renderTableCard('Retail Price Benchmarks', `${ev.retail.length} match(es) · showing ${retailRows.length}`, `
      <thead><tr><th>Retailer / brand</th><th>Product</th><th>Retail</th><th>Source</th><th>Confidence</th></tr></thead>
      <tbody>${retailRows.map(r => {
        const price = [r.currency, r.retail_price_local].filter(Boolean).join(' ') + (r.per_unit_usd ? ` (USD ${r.per_unit_usd}/unit)` : '');
        return `<tr>
          <td>${esc(r.retailer_or_brand || '')}<div class="rr-meta">${esc(r.country || '')}</div></td>
          <td>${esc(r.product_title || r.family_id || '')}<div class="rr-meta">Pack ${esc(r.pack_qty || 'n/a')}</div></td>
          <td>${esc(price || 'n/a')}</td>
          <td>${r.source_url ? `<a class="rr-link" href="${esc(r.source_url)}" target="_blank" rel="noopener noreferrer">retail page</a>` : 'n/a'}</td>
          <td>${confidenceMeta(r.grade || 'B', 1, ATLAS_GENERATED)}</td>
        </tr>`;
      }).join('')}</tbody>`, 760) : `<div class="rr-card rr-card-full"><div class="rr-card-h"><div class="rr-card-t">Retail Price Benchmarks</div><div class="rr-meta">0 matches</div></div><div class="rr-empty">No retail benchmark rows match this filter.</div></div>`;

    const freight = freightRows.length ? renderTableCard('Freight / Lead-Time Evidence', `${ev.freight.length} match(es) · showing ${freightRows.length}`, `
      <thead><tr><th>Lane</th><th>Mode / transit</th><th>Indicative rate</th><th>Source</th><th>Confidence</th></tr></thead>
      <tbody>${freightRows.map(r => {
        return `<tr>
          <td>${esc(r.origin_port || 'Origin')} -> ${esc(r.dest_port || r.dest_country || '')}<div class="rr-meta">${esc(r.notes || '')}</div></td>
          <td>${esc(r.mode || '')}<div class="rr-meta">${esc(r.transit_days || 'n/a')} days</div></td>
          <td>${r.indicative_rate_usd ? `USD ${esc(r.indicative_rate_usd)}` : 'n/a'}<div class="rr-meta">${esc(r.unit_basis || '')}</div></td>
          <td>${r.source_url ? `<a class="rr-link" href="${esc(r.source_url)}" target="_blank" rel="noopener noreferrer">quote/source</a>` : 'n/a'}<div class="rr-meta">${esc(r.quote_date || '')}</div></td>
          <td>${confidenceMeta(r.grade || 'B', 1, r.quote_date || ATLAS_GENERATED)}</td>
        </tr>`;
      }).join('')}</tbody>`, 760) : `<div class="rr-card rr-card-full"><div class="rr-card-h"><div class="rr-card-t">Freight / Lead-Time Evidence</div><div class="rr-meta">0 matches</div></div><div class="rr-empty">No freight lane rows match this filter.</div></div>`;

    const events = eventRows.length ? renderTableCard('Events / Regulatory / Timing Signals', `${ev.events.length} match(es) · showing ${eventRows.length}`, `
      <thead><tr><th>Date</th><th>Market</th><th>Event</th><th>Action</th><th>Confidence</th></tr></thead>
      <tbody>${eventRows.map(r => `
        <tr>
          <td class="rr-mono">${esc(r.sort_date || r.date_label || '')}</td>
          <td>${esc(r.market || '')}<div class="rr-meta">${esc(r.kind || '')}</div></td>
          <td>${esc(r.title || '')}<div class="rr-meta">${r.official_url ? `<a class="rr-link" href="${esc(r.official_url)}" target="_blank" rel="noopener noreferrer">official link</a>` : ''}</div></td>
          <td>${esc(r.action_required || '')}</td>
          <td>${confidenceMeta(r.grade || 'B', 1, r.sort_date || ATLAS_GENERATED)}</td>
        </tr>`).join('')}</tbody>`, 840) : `<div class="rr-card rr-card-full"><div class="rr-card-h"><div class="rr-card-t">Events / Regulatory / Timing Signals</div><div class="rr-meta">0 matches</div></div><div class="rr-empty">No event rows match this country filter.</div></div>`;

    return flows + fob + retailBench + freight + events;
  }
  function renderSourcesCard(matchedSources, ev) {
    const top = matchedSources.slice(0, 10);
    const domains = domainDiversity(matchedSources);
    return `
      <div class="rr-card rr-card-full">
        <div class="rr-card-h"><div class="rr-card-t">Source Records (Matched)</div><div class="rr-meta">${matchedSources.length} matched · ${domains.count} domains</div></div>
        ${top.length ? `
          <div class="rr-table-wrap"><table class="rr-table" style="min-width:680px">
            <thead><tr><th>Grade</th><th>Source</th><th>What it shows</th><th>Domain / origin</th></tr></thead>
            <tbody>${top.map(s => `
              <tr>
                <td>${gradeBadge(s.grade || 'D')}</td>
                <td>${s.url ? `<a class="rr-link" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title || s.domain || 'Source')}</a>` : esc(s.title || 'Source')}</td>
                <td>${esc(s.what_it_shows || '')}</td>
                <td class="rr-mono">${esc(s.domain || '')}<div class="rr-meta">${esc(s.origin || '')}</div></td>
              </tr>`).join('')}</tbody>
          </table></div>
          <div class="rr-note" style="margin-top:8px;">Showing top ${top.length} matched sources. Source matching is keyword-based against atlas sources.json (title/what_it_shows/url/domain) for the selected country/family; verify relevance before external use.</div>
        ` : `<div class="rr-empty">No matching source records found for this filter. Use global sources or broaden country/family selection.</div>`}
        ${domains.domains.length ? `<div class="rr-chips" style="margin-top:8px;">${domains.domains.map(d => `<span class="rr-chip">${esc(d)}</span>`).join('')}</div>` : ''}
      </div>`;
  }

  function renderAssumptionsCard(ev) {
    const assumptions = getAssumptions(ev);
    return `
      <div class="rr-card">
        <div class="rr-card-h"><div class="rr-card-t">Assumptions Register</div><div class="rr-meta">explicit / inspect before quoting</div></div>
        <div>
          ${assumptions.map(a => `
            <div class="rr-assumption">
              <div class="rr-a-k">${esc(a.key)} ${gradeBadge(a.confidence)}</div>
              <div class="rr-a-v">${esc(a.value)}</div>
              <div class="rr-a-m">basis: ${esc(a.basis)}</div>
            </div>`).join('')}
        </div>
      </div>`;
  }

  function renderChangeLogCard(ev, lastVisitKey) {
    const key = lastVisitKey || LAST_VISIT_KEY_DEFAULT;
    let lastVisit = null;
    try { lastVisit = localStorage.getItem(key); } catch (_) {}
    const log = buildChangeLog(ev, lastVisit);
    // store current visit after computing
    try { localStorage.setItem(key, new Date().toISOString().slice(0,10)); } catch (_) {}
    return `
      <div class="rr-card">
        <div class="rr-card-h"><div class="rr-card-t">Change Log / Freshness</div><div class="rr-meta">${log.lastVisitIso ? `last visit ${esc(log.lastVisitIso)}` : 'first visit'}</div></div>
        <div class="rr-note" style="margin-bottom:8px;">
          ${log.lastVisitIso ? `<span class="rr-badge ${log.newCount ? 'rr-badge-aging' : 'rr-badge-fresh'}">${log.newCount} new since last visit</span>` : `<span class="rr-badge rr-badge-neutral">Since last visit hook active</span>`}
          <span class="rr-badge rr-badge-neutral">localStorage: ${esc(key)}</span>
        </div>
        <ul class="rr-list">
          ${log.items.map(it => {
            const fresh = freshnessFromDate(it.date || ATLAS_GENERATED);
            return `<li class="rr-item">
              <div class="rr-item-top">
                <div class="rr-item-title">${it.isNewSinceVisit ? '<span class="rr-badge rr-badge-aging">new</span> ' : ''}<span class="rr-mono">${esc(it.date || 'n/a')}</span> · ${esc(it.title)}</div>
                ${confidenceMeta(it.grade, 1, it.date || ATLAS_GENERATED)}
              </div>
              <div class="rr-item-body">${esc(it.detail || '')}</div>
              ${it.source ? `<div class="rr-item-foot"><span>${it.source.startsWith('http') ? `<a class="rr-link" href="${esc(it.source)}" target="_blank" rel="noopener noreferrer">source</a>` : esc(it.source)}</span><span>${esc(fresh.detail)}</span></div>` : `<div class="rr-item-foot"><span>${esc(fresh.detail)}</span></div>`}
            </li>`;
          }).join('')}
        </ul>
      </div>`;
  }

  function dossierTextForCountry(dossiers, country) {
    if (!dossiers || !country || !country.dossier) return { key: null, text: '', excerpt: '' };
    const key = country.dossier;
    const text = String(dossiers[key] || '');
    const excerpt = text ? text.slice(0, 380).replace(/\s+/g, ' ').trim() + (text.length > 380 ? '...' : '') : '';
    return { key, text, excerpt };
  }

  function renderDossierCard(ev, dossiers) {
    const d = dossierTextForCountry(dossiers, ev.country);
    const present = !!d.text;
    return `
      <div class="rr-card">
        <div class="rr-card-h"><div class="rr-card-t">Dossier / Narrative Evidence</div><div class="rr-meta">${present ? esc(d.key) : 'not selected'}</div></div>
        ${present ? `
          <div class="rr-note">${esc(d.excerpt)}</div>
          <div class="rr-item-foot" style="margin-top:8px;">
            <span>dossier key: ${esc(d.key)}</span>
            <span>length: ${d.text.length} chars</span>
            <span>confidence: mixed (see source records)</span>
          </div>
        ` : `<div class="rr-empty">No dossier mapped for this selection. Country dossier mapping is used when available (country.dossier -> dossiers.json key).</div>`}
      </div>`;
  }
  function methodologyHtml() {
    return `
      <div class="rr-method">
        <div class="rr-method-card">
          <h3>Decision Question (start here)</h3>
          <p>For a specific RUDHO SKU family and destination country: <strong>can we win a profitable, compliant, repeat order?</strong> Answer by separating <span class="rr-mono">fact</span> (observed record), <span class="rr-mono">estimate</span> (calculated from facts), and <span class="rr-mono">assumption</span> (needs validation).</p>
          <div class="rr-kv" style="margin-top:8px;">
            <div class="k">Primary question</div><div class="v">Who is already buying this product in-market, at what landed/retail price, through which channel, and what blocks shipment?</div>
            <div class="k">Go / no-go gates</div><div class="v">HS certainty, duty/tax impact, compliance docs, reachable buyer, MOQ/lead-time fit, and margin after freight + duties + channel fees.</div>
            <div class="k">Output</div><div class="v">Evidence pack with source links, confidence grade, freshness, assumptions, and next validation action.</div>
          </div>
        </div>

        <div class="rr-method-grid">
          <div class="rr-method-card">
            <h3>1) Primary Sources (RUDHO-specific)</h3>
            <ul>
              <li><strong>Demand / trade flows:</strong> UN Comtrade / WITS (HS-level imports, India share, trend), customs/bills of lading (ImportYeti/ImportInfo/Zauba/Seair/Volza style records).</li>
              <li><strong>Tariff / access:</strong> Access2Markets (EU), USITC HTS / CBP CROSS, MacMap/WTO tariff schedules, DGFT/ICEGATE eCOO rules, WTO ePing alerts.</li>
              <li><strong>Compliance:</strong> CPSC (US general product/children's), FDA (food-contact/cosmetic claims as applicable), USDA APHIS / DAFF Biosecurity (wood/plant items), EU REACH/POP/EPR rules.</li>
              <li><strong>Price reality:</strong> retailer product pages (Amazon, DTC, eco retailers), distributor catalogs, marketplace listings; capture pack size and per-unit normalization.</li>
              <li><strong>Freight / ops:</strong> Freightos/SeaRates quotes, forwarder quotes, port pair transit tables; confirm Incoterms and local charges.</li>
              <li><strong>Buyer discovery:</strong> trade shows/exhibitor lists, company registries, LinkedIn/company sites, importer databases, chamber directories.</li>
            </ul>
          </div>
          <div class="rr-method-card">
            <h3>2) Triangulation Rules</h3>
            <ul>
              <li><strong>Never trust one source.</strong> A claim becomes "usable" only when 2+ independent evidence types agree (e.g., trade flow + retail listing + freight lane).</li>
              <li><strong>Prefer primary records.</strong> Customs/official portals > reputable aggregators > marketplace/blog signals.</li>
              <li><strong>Match the exact lane.</strong> Same country, HS, product form, pack/channel, and time window before comparing prices.</li>
              <li><strong>Flag conflicts.</strong> If sources disagree (HS, duty, price), keep both values and mark confidence down until resolved.</li>
              <li><strong>Record provenance.</strong> Every fact stores URL/domain, grade, and last-known date.</li>
            </ul>
          </div>
        </div>

        <div class="rr-method-grid">
          <div class="rr-method-card">
            <h3>3) Fact vs Estimate vs Assumption</h3>
            <ul>
              <li><strong>Fact:</strong> observed in a source record (e.g., shipment row, tariff line, retailer price, quote date). Keep source + date.</li>
              <li><strong>Estimate:</strong> calculated from facts (landed cost, per-unit retail normalization, India share gap, margin). Show formula/inputs.</li>
              <li><strong>Assumption:</strong> missing input (MOQ, duty edge case, FX, lead time buffer, channel fee). Must be explicit and testable.</li>
              <li><strong>Rule:</strong> decisions can use estimates, but contracts/quotes must re-validate assumptions.</li>
            </ul>
          </div>
          <div class="rr-method-card">
            <h3>4) Field Validation (before committing)</h3>
            <ul>
              <li>Confirm buyer identity: legal entity, website/domain, category fit, and reachable contact.</li>
              <li>Request buyer spec: HS preference, packaging/labeling, certs, incoterm, MOQ, payment terms.</li>
              <li>Validate product compliance for the exact SKU/material/claim (especially wood/plant/food-contact/children's).</li>
              <li>Re-quote freight and duties for current week; confirm lead time and carton dimensions/weight.</li>
              <li>Run a sample/pilot order before scaling; log actual landed cost and defects.</li>
            </ul>
          </div>
        </div>

        <div class="rr-method-card">
          <h3>5) Deep Research Workflow (repeatable)</h3>
          <ol class="rr-steps">
            <li><div><strong>Define lane.</strong> Country + SKU family + HS candidate + channel + target buyer profile.</div></li>
            <li><div><strong>Pull primary evidence.</strong> Trade flow, tariff/compliance, 3+ retail price points, freight quote, 5+ buyer candidates.</div></li>
            <li><div><strong>Normalize.</strong> Convert units/currency/pack sizes; map to common HS and Incoterm assumptions.</div></li>
            <li><div><strong>Triangulate.</strong> Mark each claim A/B/C/D, count independent sources, resolve conflicts.</div></li>
            <li><div><strong>Model economics.</strong> FOB -> freight -> duty/tax -> channel/markup -> target margin; stress-test assumptions.</div></li>
            <li><div><strong>Decide next action.</strong> Outreach, sample, broker clarification, or drop lane. Store evidence and refresh date.</div></li>
          </ol>
        </div>

        <div class="rr-method-card">
          <h3>6) Refresh Cadence</h3>
          <ul>
            <li><strong>Weekly:</strong> freight quotes, FX, active buyer replies, stock/lead-time changes.</li>
            <li><strong>Monthly:</strong> retail prices, marketplace rankings, new importers/competitors, event deadlines.</li>
            <li><strong>Quarterly:</strong> Comtrade/WITS pulls, HS/tariff checks, compliance rule scans, dossier updates.</li>
            <li><strong>Immediate:</strong> when WTO ePing/official notice/regulator update affects a mapped SKU or market.</li>
          </ul>
          <p style="margin-top:8px;">RUDHO rule: no outreach claim or price promise without a dated source or an explicit assumption label.</p>
        </div>
      </div>`;
  }
  async function renderEvidencePack(container, opts = {}) {
    const root = typeof container === 'string' ? document.querySelector(container) : container;
    if (!root) return { ok: false, error: 'container not found' };
    root.classList.add('rr-panel');
    root.innerHTML = `<div class="rr-empty">Loading evidence pack...</div>`;

    const atlas = getAtlas();
    if (!atlas) {
      root.innerHTML = `<div class="rr-empty">Atlas data not available. Pass ctx.atlas or load atlas before rendering evidence pack.</div>`;
      return { ok: false, error: 'atlas missing' };
    }
    const country = resolveCountry(opts.country || opts.iso3 || opts.countryIso3 || (typeof ctx.getSelectedCountry === 'function' ? ctx.getSelectedCountry() : null));
    const familyId = opts.familyId || opts.family || (opts.productFamily && opts.productFamily.family_id) || null;
    const ev = collectEvidence(country, familyId);

    // lazy loads
    const [sources, dossiers] = await Promise.all([loadSources(), loadDossiers()]);
    const matchedSources = (sources || []).filter(s => sourceMatches(s, country, familyId, ev.familyLabel))
      .sort((a,b)=> (GRADE_RANK[String(b.grade||'D').toUpperCase()]||0) - (GRADE_RANK[String(a.grade||'D').toUpperCase()]||0));
    ev.matchedSourcesCount = matchedSources.length;

    const tri = triangulationFor(ev, matchedSources);
    const depth = computeResearchDepth(ev, matchedSources);
    const lastVisitKey = opts.lastVisitKey || LAST_VISIT_KEY_DEFAULT;
    const header = `
      <div class="rr-head">
        <div>
          <h3 class="rr-title">Evidence Pack / Deep Research</h3>
          <div class="rr-sub">${esc(country ? `${country.country} (${country.iso3})` : 'No country selected')} ${ev.family ? `· ${esc(ev.family.family || ev.family.family_id)}` : '· all product families'} · evidence is atlas-derived; no fabricated external facts.</div>
        </div>
        <div class="rr-actions">
          <button type="button" class="rr-btn rr-btn-ghost" data-rr-action="methodology">Methodology</button>
          <button type="button" class="rr-btn rr-btn-ghost" data-rr-action="refresh">Refresh</button>
        </div>
      </div>`;

    root.innerHTML = `
      ${header}
      <div class="rr-grid">
        ${renderMarketFacts(ev, depth, tri)}
        ${renderDepthCard(depth, tri, ev)}
        ${renderTrustCard(ev, tri, matchedSources)}
      </div>
      ${renderEvidenceTables(ev)}
      <div class="rr-grid">
        ${renderSourcesCard(matchedSources, ev)}
        ${renderDossierCard(ev, dossiers)}
        ${renderAssumptionsCard(ev)}
        ${renderChangeLogCard(ev, lastVisitKey)}
      </div>
      <div class="rr-note">Research depth score formula: evidence type coverage (55%) + source grade quality (20%) + freshness (15%) + source-domain diversity (10%). Use as prioritization signal, not proof of market truth.</div>
    `;

    // wire actions
    root.querySelectorAll('[data-rr-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-rr-action');
        if (action === 'methodology') openMethodologyModal();
        if (action === 'refresh') renderEvidencePack(root, opts);
      });
    });

    return { ok: true, country: country ? country.iso3 : null, familyId: ev.familyId || null, depth, triangulation: tri, sourceCount: matchedSources.length };
  }

  function openMethodologyModal(opts = {}) {
    const title = opts.title || 'RUDHO Deep Research Methodology';
    const content = methodologyHtml();
    if (typeof ctx.openModal === 'function') {
      // ctx.openModal signature in app may vary; support common forms
      try {
        ctx.openModal({ title, content, wide: true, kind: 'research-methodology' });
        return;
      } catch (_) {}
      try { ctx.openModal(title, content, opts); return; } catch (_) {}
    }
    // fallback lightweight modal
    let backdrop = document.getElementById('rr-method-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'rr-method-backdrop';
      backdrop.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.72);z-index:1200;display:none;align-items:center;justify-content:center;padding:16px;';
      backdrop.innerHTML = `<div id="rr-method-modal" role="dialog" aria-modal="true" aria-label="Research methodology" style="width:min(980px,100%);max-height:90vh;overflow:auto;background:#0a0a0a;border:1px solid #2e2e2e;border-radius:4px;padding:14px;color:#f5f5f5;font:12px/1.45 -apple-system,BlinkMacSystemFont,Segoe UI,Arial,sans-serif;">
        <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;border-bottom:1px solid #2e2e2e;padding-bottom:8px;margin-bottom:10px;">
          <div><div style="font:700 12px/1.2 var(--mono,ui-monospace,monospace);letter-spacing:.08em;text-transform:uppercase;">${esc(title)}</div><div style="color:#a3a3a3;font-size:11px;margin-top:4px;">Practical evidence standard for RUDHO bamboo export decisions.</div></div>
          <button type="button" id="rr-method-close" style="background:#121212;color:#f5f5f5;border:1px solid #2e2e2e;border-radius:4px;padding:4px 8px;cursor:pointer;font:11px var(--mono,ui-monospace,monospace);">Close</button>
        </div>
        <div id="rr-method-body"></div>
      </div>`;
      document.body.appendChild(backdrop);
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeMethodologyModal(); });
      backdrop.querySelector('#rr-method-close').addEventListener('click', closeMethodologyModal);
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && backdrop.style.display !== 'none') closeMethodologyModal(); });
    }
    backdrop.querySelector('#rr-method-body').innerHTML = content;
    backdrop.style.display = 'flex';
  }
  function closeMethodologyModal() {
    const backdrop = document.getElementById('rr-method-backdrop');
    if (backdrop) backdrop.style.display = 'none';
    if (typeof ctx.closeModal === 'function') {
      try { ctx.closeModal('research-methodology'); } catch (_) {}
    }
  }

  function init(nextCtx = {}) {
    ctx = { ...ctx, ...nextCtx };
    // expose quick render hook for host app
    if (ctx.autoMount) {
      const target = typeof ctx.autoMount === 'string' ? document.querySelector(ctx.autoMount) : ctx.autoMount;
      if (target) renderEvidencePack(target, ctx.autoMountOpts || {});
    }
    return api;
  }

  const api = {
    init,
    renderEvidencePack,
    openMethodologyModal,
    getFreshnessSummary,
    getAssumptions: (countryOrOpts) => {
      const country = resolveCountry(countryOrOpts && countryOrOpts.country ? countryOrOpts.country : countryOrOpts);
      const familyId = countryOrOpts && countryOrOpts.familyId ? countryOrOpts.familyId : null;
      return getAssumptions(collectEvidence(country, familyId));
    },
    _internal: { collectEvidence, computeResearchDepth, triangulationFor, freshnessFromDate }
  };

  window.RudhoResearch = api;
})();
