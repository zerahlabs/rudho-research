/* RUDHO Workflow Module */
(() => {
  'use strict';
  const NS = 'rudho_atlas_v4_';
  const K = {
    watch: NS + 'watchlist',
    views: NS + 'saved_views',
    snap: NS + 'atlas_snapshot',
    alertsSeen: NS + 'alerts_seen',
  };

  let ctx = {};
  let atlas = null;
  let mounted = false;
  let state = { tab: 'watchlist', searchQ: '', shortlist: null, briefCountry: null, briefFamily: '' };

  // ---------- storage ----------
  function loadJSON(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (_) { return fallback; }
  }
  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function todayISO() { return new Date().toISOString().slice(0, 10); }
  function norm(s) { return String(s || '').trim().toLowerCase(); }
  function esc(s) {
    if (ctx.esc) return ctx.esc(s);
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function slugify(s) {
    if (ctx.slugify) return ctx.slugify(s);
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  function copyText(txt, btn) {
    if (ctx.copyText) return ctx.copyText(txt, btn);
    const done = () => { if (btn) { const o = btn.textContent; btn.textContent = 'copied'; setTimeout(() => btn.textContent = o, 900); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(() => fallbackCopy(txt, done));
    else fallbackCopy(txt, done);
  }
  function fallbackCopy(txt, cb) {
    const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (_) {} document.body.removeChild(ta); cb && cb();
  }
  function getSelectedCountry() { try { return ctx.getSelectedCountry ? ctx.getSelectedCountry() : null; } catch (_) { return null; } }
  function getSelectedFamilyId() {
    try { if (ctx.getSelectedFamilyId) return ctx.getSelectedFamilyId(); } catch (_) {}
    return state.briefFamily || '';
  }
  function getFilters() { try { return ctx.getFilters ? ctx.getFilters() : {}; } catch (_) { return {}; } }
  function getAtlas() { return atlas || ctx.atlas || window.__RUDHO_ATLAS__ || null; }

  function loadWatch() {
    const w = loadJSON(K.watch, null);
    if (w && typeof w === 'object') {
      return {
        countries: Array.isArray(w.countries) ? w.countries : [],
        families: Array.isArray(w.families) ? w.families : [],
        corridors: Array.isArray(w.corridors) ? w.corridors : [],
      };
    }
    return { countries: [], families: [], corridors: [] };
  }
  function saveWatch(w) { saveJSON(K.watch, w); renderDockBadge(); }
  function loadViews() { const v = loadJSON(K.views, []); return Array.isArray(v) ? v : []; }
  function saveViews(v) { saveJSON(K.views, v); }

  // ---------- watchlist ops ----------
  function hasCountry(name) { const w = loadWatch(); return w.countries.some(x => norm(x) === norm(name)); }
  function toggleCountry(name) {
    if (!name) return false;
    const w = loadWatch();
    const i = w.countries.findIndex(x => norm(x) === norm(name));
    if (i >= 0) w.countries.splice(i, 1); else w.countries.push(name);
    saveWatch(w); return i < 0;
  }
  function toggleFamily(fid) {
    if (!fid) return false;
    const w = loadWatch();
    const i = w.families.findIndex(x => norm(x) === norm(fid));
    if (i >= 0) w.families.splice(i, 1); else w.families.push(fid);
    saveWatch(w); return i < 0;
  }
  function toggleCorridor(country, familyId) {
    if (!country || !familyId) return false;
    const w = loadWatch();
    const i = w.corridors.findIndex(x => norm(x.country) === norm(country) && norm(x.familyId) === norm(familyId));
    if (i >= 0) w.corridors.splice(i, 1); else w.corridors.push({ country, familyId, addedAt: todayISO() });
    saveWatch(w); return i < 0;
  }

  // ---------- data helpers ----------
  function countryByName(name) {
    const a = getAtlas(); if (!a) return null;
    return (a.countries || []).find(c => norm(c.country) === norm(name)) || null;
  }
  function familyById(fid) {
    const a = getAtlas(); if (!a) return null;
    return (a.families || []).find(f => norm(f.family_id) === norm(fid)) || null;
  }
  function familyLabel(fid) {
    const f = familyById(fid);
    return f ? (f.family || fid) : fid;
  }
  function contactsForCountry(name) {
    const a = getAtlas(); if (!a) return [];
    return (a.contacts || []).filter(c => norm(c.country) === norm(name));
  }
  function vendorsForCountry(name) {
    const a = getAtlas(); if (!a) return [];
    return (a.vendor_flows || []).filter(v => norm(v.buyer_country) === norm(name) || norm(v.country) === norm(name) || norm(v.country_norm) === norm(name));
  }
  function platformsForCountry(name) {
    const a = getAtlas(); if (!a) return [];
    return (a.platforms || []).filter(p => norm(p.country) === norm(name) || norm(p.market) === norm(name) || (p.countries || []).map(norm).includes(norm(name)));
  }
  function eventsForMarket(countryName) {
    const a = getAtlas(); if (!a) return [];
    const c = countryByName(countryName);
    const iso = c ? c.iso3 : '';
    return (a.events || []).filter(ev => {
      const m = String(ev.market || '');
      return norm(m) === norm(countryName) || (iso && m.indexOf(iso) >= 0) || m === 'EU' || m === 'ALL' || m === 'GLOBAL';
    });
  }
  function freightForCountry(name) {
    const a = getAtlas(); if (!a) return [];
    return (a.freight_lanes || []).filter(f => norm(f.country_norm || f.dest_country) === norm(name));
  }
  function pricesForCountry(name, fid) {
    const a = getAtlas(); if (!a) return [];
    return (a.price_benchmarks || []).filter(p => norm(p.country) === norm(name) && (!fid || norm(p.family_id) === norm(fid)));
  }
  function heatForCountry(name, fid) {
    const a = getAtlas(); if (!a || !a.heatmap || !a.heatmap.cells) return null;
    const c = countryByName(name); if (!c) return null;
    if (fid) return a.heatmap.cells[fid + '__' + c.iso3] || null;
    // aggregate best opportunity across families for country
    let best = null;
    for (const fam of (a.families || [])) {
      const cell = a.heatmap.cells[fam.family_id + '__' + c.iso3];
      if (cell && (!best || (cell.opp_score || 0) > (best.opp_score || 0))) best = { ...cell, family_id: fam.family_id };
    }
    return best;
  }
  function parseDate(s) {
    if (!s) return null;
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }
  function daysUntil(s) {
    const d = parseDate(s); if (!d) return null;
    return Math.round((d - new Date()) / 86400000);
  }
  function fmtNum(n, digits) { return (n === null || n === undefined || isNaN(Number(n))) ? '-' : Number(n).toFixed(digits === undefined ? 0 : digits); }
  function fmtMoney(n) { const v = Number(n); if (!isFinite(v)) return '-'; return '$' + v.toLocaleString(undefined, { maximumFractionDigits: 2 }); }

  // ---------- change alerts ----------
  function buildSnapshot() {
    const a = getAtlas(); if (!a) return null;
    const contacts = a.contacts || [];
    const events = a.events || [];
    const freight = a.freight_lanes || [];
    const prices = a.price_benchmarks || [];
    const vendors = a.vendor_flows || [];
    const upcoming = events.filter(e => { const d = daysUntil(e.sort_date); return d !== null && d >= 0 && d <= 90; }).map(e => e.title + '|' + e.sort_date).sort();
    const staleFreight = freight.filter(f => {
      // quote_date like 2026-12
      const q = String(f.quote_date || '');
      const m = q.match(/(\d{4})-(\d{2})/);
      if (!m) return true;
      const ageDays = Math.round((new Date() - new Date(Number(m[1]), Number(m[2]) - 1, 1)) / 86400000);
      return ageDays > 120;
    }).length;
    const highOpp = [];
    if (a.heatmap && a.heatmap.cells) {
      for (const [k, cell] of Object.entries(a.heatmap.cells)) {
        if ((cell.opp_score || 0) >= 60 && (cell.comp_level || '') !== 'High') {
          highOpp.push(k + ':' + cell.opp_score);
        }
      }
    }
    highOpp.sort();
    return {
      generated: a.meta && a.meta.generated,
      version: a.meta && a.meta.version,
      counts: {
        countries: (a.countries || []).length,
        contacts: contacts.length,
        commercial: contacts.filter(c => ['importer','distributor','wholesaler','retailer','eco_retail','ecommerce','marketplace','sourcing_agent'].includes(c.org_type)).length,
        emails: contacts.filter(c => c.email).length,
        platforms: (a.platforms || []).length,
        events: events.length,
        vendors: vendors.length,
        freight: freight.length,
        prices: prices.length,
      },
      upcoming90: upcoming.slice(0, 30),
      staleFreight,
      highOppCount: highOpp.length,
      highOppTop: highOpp.slice(0, 20),
    };
  }
  function diffSnapshots(prev, cur) {
    const alerts = [];
    if (!cur) return alerts;
    if (!prev) {
      alerts.push({ level: 'info', text: 'First snapshot saved. Future opens will show changes since ' + (cur.generated || 'this snapshot') + '.' });
      return alerts;
    }
    if (prev.generated !== cur.generated) alerts.push({ level: 'info', text: `Atlas data timestamp changed: ${prev.generated || 'unknown'} -> ${cur.generated || 'unknown'}.` });
    const c = prev.counts || {}, n = cur.counts || {};
    const keys = [['countries','countries'],['contacts','contacts'],['commercial','commercial buyers'],['emails','reachable emails'],['platforms','platforms'],['events','events'],['vendors','vendor flows'],['freight','freight lanes'],['prices','price benchmarks']];
    for (const [k, label] of keys) {
      const d = (n[k] || 0) - (c[k] || 0);
      if (d !== 0) alerts.push({ level: d > 0 ? 'good' : 'warn', text: `${label}: ${c[k] || 0} -> ${n[k] || 0} (${d > 0 ? '+' : ''}${d}).` });
    }
    const prevUp = new Set(prev.upcoming90 || []);
    const newUp = (cur.upcoming90 || []).filter(x => !prevUp.has(x));
    if (newUp.length) alerts.push({ level: 'warn', text: `${newUp.length} upcoming event/deadline(s) within 90 days are new since last view.` });
    if ((cur.staleFreight || 0) > 0) alerts.push({ level: (cur.staleFreight === prev.staleFreight ? 'info' : 'warn'), text: `${cur.staleFreight} freight quote lane(s) look stale (>120 days old) or undated. Review before quoting.` });
    if ((cur.highOppCount || 0) !== (prev.highOppCount || 0)) alerts.push({ level: 'good', text: `High-opportunity low-competition heatmap cells: ${prev.highOppCount || 0} -> ${cur.highOppCount || 0}.` });
    if (!alerts.length) alerts.push({ level: 'info', text: 'No count/timestamp changes detected since last snapshot.' });
    return alerts;
  }
  function getAlerts() {
    const cur = buildSnapshot();
    const prev = loadJSON(K.snap, null);
    const alerts = diffSnapshots(prev, cur);
    // upcoming deadlines detail
    const a = getAtlas();
    const upcoming = (a && a.events ? a.events : []).map(e => ({ ...e, days: daysUntil(e.sort_date) }))
      .filter(e => e.days !== null && e.days >= 0 && e.days <= 90)
      .sort((x, y) => x.days - y.days).slice(0, 8);
    return { alerts, upcoming, cur, prev };
  }
  function commitSnapshot() {
    const cur = buildSnapshot();
    if (cur) saveJSON(K.snap, cur);
  }
  // ---------- scoring ----------
  function scoreContact(contact, opts) {
    const o = opts || {};
    const reasons = [];
    let score = 0;
    const tier = String(contact.priority_tier || '').toUpperCase();
    const tierScore = { P0: 40, P1: 25, P2: 15, P3: 10 }[tier] || 0;
    score += tierScore; if (tierScore) reasons.push(`tier ${tier} +${tierScore}`);

    if (contact.email) { score += 18; reasons.push('email +18'); }
    if (contact.phone) { score += 8; reasons.push('phone +8'); }
    if (contact.website) { score += 4; reasons.push('website +4'); }
    if (contact.contact_page_url) { score += 3; reasons.push('contact page +3'); }
    if (contact.direct_source_url) { score += 2; reasons.push('source +2'); }

    const ot = norm(contact.org_type);
    const otScore = { importer: 14, distributor: 13, wholesaler: 12, retailer: 10, ecommerce: 10, marketplace: 9, eco_retail: 9, sourcing_agent: 8, buying_office: 8 }[ot] || 0;
    if (otScore) { score += otScore; reasons.push(`${ot} +${otScore}`); }

    const grade = String(contact.grade || '').toUpperCase();
    const gScore = { A: 10, B: 6, C: 2 }[grade] || 0;
    if (gScore) { score += gScore; reasons.push(`grade ${grade} +${gScore}`); }

    if (o.country && norm(contact.country) === norm(o.country)) { score += 8; reasons.push('selected market +8'); }
    if (o.familyId) {
      const fam = familyById(o.familyId);
      const hay = ((contact.notes || '') + ' ' + (contact.community_basis || '') + ' ' + (contact.org_name || '')).toLowerCase();
      const famWords = norm(fam ? fam.family : o.familyId).split(/[^a-z0-9]+/).filter(w => w.length > 3);
      const hit = famWords.some(w => hay.includes(w));
      if (hit) { score += 4; reasons.push('family/context keyword +4'); }
    }
    // freshness-ish: has direct source and non-generic
    if (contact.city) { score += 1; }
    return { score, reasons, tier, grade, contactable: Boolean(contact.email || contact.phone) };
  }

  function outreachAngle(contact) {
    const ot = norm(contact.org_type);
    const tier = String(contact.priority_tier || '').toUpperCase();
    const country = contact.country || 'target market';
    if (ot === 'importer' || ot === 'distributor' || ot === 'wholesaler') {
      return `Lead with landed-cost reliability and consistent supply for ${country}. Offer CIF/FOB quote, MOQ, lead time, and compliance docs.`;
    }
    if (ot === 'retailer' || ot === 'eco_retail' || ot === 'ecommerce' || ot === 'marketplace') {
      return `Lead with retail-ready packaging, margin/price ladder, and fast replenishment for ${country}. Offer samples + SKU sell sheet.`;
    }
    if (ot === 'sourcing_agent' || ot === 'buying_office') {
      return `Lead with factory transparency, spec sheet, and ability to match buyer briefs for ${country}. Offer quick sample dispatch.`;
    }
    return tier === 'P0'
      ? `Lead with verified supply capability and a low-friction sample/order path for ${country}.`
      : `Lead with concise product-fit intro and ask for the right buyer/category contact for ${country}.`;
  }

  function getShortlistRows(opts) {
    const a = getAtlas(); if (!a) return [];
    const o = opts || {};
    const q = norm(o.q);
    let rows = (a.contacts || []).map(contact => {
      const s = scoreContact(contact, { country: o.country, familyId: o.familyId });
      return { ...contact, _score: s.score, _reasons: s.reasons, _contactable: s.contactable, _angle: outreachAngle(contact) };
    });
    if (o.country && o.country !== 'all') rows = rows.filter(r => norm(r.country) === norm(o.country));
    if (o.tier && o.tier !== 'all') rows = rows.filter(r => String(r.priority_tier || '').toUpperCase() === String(o.tier).toUpperCase());
    if (o.orgType && o.orgType !== 'all') rows = rows.filter(r => norm(r.org_type) === norm(o.orgType));
    if (o.hasEmail) rows = rows.filter(r => !!r.email);
    if (o.hasPhone) rows = rows.filter(r => !!r.phone);
    if (o.commercialOnly) rows = rows.filter(r => ['importer','distributor','wholesaler','retailer','eco_retail','ecommerce','marketplace','sourcing_agent'].includes(norm(r.org_type)));
    if (q) {
      rows = rows.filter(r => {
        const hay = [r.org_name, r.country, r.org_type, r.priority_tier, r.city, r.email, r.website, r.notes, r.community_basis].join(' ').toLowerCase();
        return hay.includes(q);
      });
    }
    rows.sort((a, b) => (b._score - a._score) || String(a.org_name).localeCompare(String(b.org_name)));
    return rows;
  }

  function actionList(rows, limit) {
    const top = rows.slice(0, limit || 10);
    return top.map((r, i) => ({
      rank: i + 1,
      org_name: r.org_name,
      country: r.country,
      org_type: r.org_type,
      priority_tier: r.priority_tier,
      email: r.email || '',
      phone: r.phone || '',
      score: r._score,
      angle: r._angle,
      reason: (r._reasons || []).slice(0, 4).join('; '),
    }));
  }

  // ---------- CSV ----------
  function toCsv(rows, cols) {
    const escCell = (v) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const head = cols.map(c => escCell(c.label)).join(',');
    const body = rows.map(r => cols.map(c => escCell(typeof c.value === 'function' ? c.value(r) : r[c.key])).join(',')).join('\n');
    return head + '\n' + body;
  }
  function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }
  function exportContactsCsv(rows, filename) {
    const cols = [
      { label: 'score', key: '_score' },
      { label: 'country', key: 'country' },
      { label: 'org_name', key: 'org_name' },
      { label: 'org_type', key: 'org_type' },
      { label: 'priority_tier', key: 'priority_tier' },
      { label: 'grade', key: 'grade' },
      { label: 'city', key: 'city' },
      { label: 'email', key: 'email' },
      { label: 'phone', key: 'phone' },
      { label: 'website', key: 'website' },
      { label: 'contact_page_url', key: 'contact_page_url' },
      { label: 'direct_source_url', key: 'direct_source_url' },
      { label: 'community_basis', key: 'community_basis' },
      { label: 'notes', key: 'notes' },
      { label: 'score_reasons', value: r => (r._reasons || []).join(' | ') },
    ];
    downloadBlob(filename || 'rudho-buyer-shortlist.csv', toCsv(rows || [], cols), 'text/csv;charset=utf-8');
  }
  // ---------- UI shell ----------
  function ensureMount() {
    if (mounted) return;
    const styleHref = '/workflow.css';
    if (!document.querySelector('link[data-rw-style]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet'; link.href = styleHref; link.dataset.rwStyle = '1';
      document.head.appendChild(link);
    }
    if (!document.getElementById('rwDock')) {
      const dock = document.createElement('div');
      dock.id = 'rwDock';
      dock.innerHTML = `
        <button type="button" class="rw-dock-btn" data-rw-open="watchlist" title="Watchlist and change alerts"><span class="rw-dot" id="rwAlertDot" style="display:none"></span>Watchlist</button>
        <button type="button" class="rw-dock-btn" data-rw-open="shortlist">Buyer shortlist</button>
        <button type="button" class="rw-dock-btn" data-rw-open="brief">Brief builder</button>
        <button type="button" class="rw-dock-btn" data-rw-open="ask">Ask Atlas</button>`;
      document.body.appendChild(dock);
      dock.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-rw-open]');
        if (!btn) return;
        const kind = btn.dataset.rwOpen;
        if (kind === 'watchlist') openWatchlist();
        else if (kind === 'shortlist') openBuyerShortlist();
        else if (kind === 'brief') openBriefBuilder();
        else if (kind === 'ask') openAskAtlas();
      });
    }
    if (!document.getElementById('rwModal')) {
      const wrap = document.createElement('div');
      wrap.id = 'rwModal';
      wrap.innerHTML = `
        <div class="rw-modal" role="dialog" aria-modal="true" aria-label="RUDHO workflow panel">
          <div class="rw-modal-head">
            <div>
              <h2 class="rw-modal-title" id="rwTitle">Workflow</h2>
              <div class="rw-modal-sub" id="rwSub"></div>
            </div>
            <div class="rw-head-actions">
              <div id="rwHeadActions" class="rw-row"></div>
              <button type="button" class="rw-x" id="rwClose" aria-label="Close">x</button>
            </div>
          </div>
          <div class="rw-modal-body" id="rwBody"></div>
        </div>`;
      document.body.appendChild(wrap);
      wrap.addEventListener('click', (e) => { if (e.target === wrap) closeModal(); });
      wrap.querySelector('#rwClose').addEventListener('click', closeModal);
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && wrap.classList.contains('rw-open')) {
          // don't conflict if main modal open; main handles its own
          const amk = ctx.activeModalKind;
          if (typeof amk === 'function' ? amk() : amk) return;
          closeModal();
        }
      });
    }
    mounted = true;
    renderDockBadge();
  }

  function openModalShell(title, sub, headActionsHtml) {
    ensureMount();
    document.getElementById('rwTitle').textContent = title;
    document.getElementById('rwSub').textContent = sub || '';
    document.getElementById('rwHeadActions').innerHTML = headActionsHtml || '';
    document.getElementById('rwModal').classList.add('rw-open');
  }
  function closeModal() {
    const m = document.getElementById('rwModal');
    if (m) m.classList.remove('rw-open');
    document.body.classList.remove('rw-print-brief');
  }
  function setBody(html) { document.getElementById('rwBody').innerHTML = html; bindBodyActions(); }
  function appendBody(html) { document.getElementById('rwBody').insertAdjacentHTML('beforeend', html); }

  function renderDockBadge() {
    const dot = document.getElementById('rwAlertDot');
    if (!dot) return;
    const prev = loadJSON(K.snap, null);
    const cur = buildSnapshot();
    const alerts = diffSnapshots(prev, cur).filter(a => a.level !== 'info');
    dot.style.display = alerts.length ? 'inline-block' : 'none';
  }

  function bindBodyActions() {
    const body = document.getElementById('rwBody');
    if (!body) return;
    body.querySelectorAll('[data-copy]').forEach(btn => {
      btn.onclick = () => copyText(btn.getAttribute('data-copy'), btn);
    });
    body.querySelectorAll('[data-country-open]').forEach(btn => {
      btn.onclick = () => {
        const name = btn.getAttribute('data-country-open');
        if (ctx.selectCountryByName) ctx.selectCountryByName(name);
        else if (window.RUDHO_selectCountryByName) window.RUDHO_selectCountryByName(name);
      };
    });
  }
  // ---------- Watchlist + alerts UI ----------
  function openWatchlist(opts) {
    opts = opts || {};
    ensureMount();
    state.tab = 'watchlist';
    openModalShell('Watchlist & change alerts', 'Saved markets, product families, corridors, and data-driven review alerts (local to this browser).');
    renderWatchlist();
  }

  function renderWatchlist() {
    const a = getAtlas(); if (!a) { setBody('<div class="rw-empty">Atlas data not loaded yet.</div>'); return; }
    const w = loadWatch();
    const selCountry = (getSelectedCountry() && getSelectedCountry().country) || '';
    const selFamily = getSelectedFamilyId() || state.briefFamily || (a.families[0] && a.families[0].family_id) || '';
    const { alerts, upcoming, cur, prev } = getAlerts();
    const famOptions = (a.families || []).map(f => `<option value="${esc(f.family_id)}" ${f.family_id===selFamily?'selected':''}>${esc(f.family)}</option>`).join('');

    const countryChips = w.countries.length ? w.countries.map(c => `
      <li class="rw-list-item">
        <div>
          <div class="rw-item-title">${esc(c)}</div>
          <div class="rw-item-meta">${esc((countryByName(c) || {}).region || 'Country watch')}</div>
        </div>
        <div class="rw-row">
          <button class="rw-btn" data-country-open="${esc(c)}">Open</button>
          <button class="rw-btn" data-rw-brief-country="${esc(c)}">Brief</button>
          <button class="rw-btn rw-btn-danger" data-rw-del-country="${esc(c)}">Remove</button>
        </div>
      </li>`).join('') : '<div class="rw-empty">No saved countries. Use "Save current country".</div>';

    const familyChips = w.families.length ? w.families.map(fid => `
      <li class="rw-list-item">
        <div>
          <div class="rw-item-title">${esc(familyLabel(fid))}</div>
          <div class="rw-item-meta">${esc(fid)}</div>
        </div>
        <div class="rw-row">
          <button class="rw-btn rw-btn-danger" data-rw-del-family="${esc(fid)}">Remove</button>
        </div>
      </li>`).join('') : '<div class="rw-empty">No saved product families.</div>';

    const corridors = w.corridors.length ? w.corridors.map((x, i) => {
      const h = heatForCountry(x.country, x.familyId);
      return `<li class="rw-list-item">
        <div>
          <div class="rw-item-title">${esc(x.country)} <span class="rw-muted">/</span> ${esc(familyLabel(x.familyId))}</div>
          <div class="rw-item-meta">${h ? `Opportunity ${fmtNum(h.opp_score)} · Competition ${esc(h.comp_level || '-')} · India share ${fmtNum(h.india_pct,1)}%` : 'No heatmap cell found for this corridor (check country/family).'} ${x.addedAt ? `· saved ${esc(x.addedAt)}` : ''}</div>
        </div>
        <div class="rw-row">
          <button class="rw-btn" data-rw-brief-country="${esc(x.country)}" data-rw-brief-family="${esc(x.familyId)}">Brief</button>
          <button class="rw-btn rw-btn-danger" data-rw-del-corridor="${i}">Remove</button>
        </div>
      </li>`;
    }).join('') : '<div class="rw-empty">No saved corridors. Save a country+family pair you want to monitor.</div>';

    const alertHtml = alerts.map(al => {
      const cls = al.level === 'good' ? 'rw-badge-green' : al.level === 'warn' ? 'rw-badge-amber' : 'rw-badge-dim';
      return `<li class="rw-list-item"><div class="rw-item-meta"><span class="rw-badge ${cls}">${esc(al.level)}</span> ${esc(al.text)}</div></li>`;
    }).join('');

    const upcomingHtml = upcoming.length ? upcoming.map(ev => {
      const d = ev.days;
      const cls = d <= 14 ? 'rw-badge-red' : d <= 45 ? 'rw-badge-amber' : 'rw-badge-dim';
      return `<li class="rw-list-item">
        <div>
          <div class="rw-item-title">${esc(ev.title || ev.name || 'Event')}</div>
          <div class="rw-item-meta">${esc(ev.market || '')} ${ev.sort_date ? `· ${esc(ev.sort_date)}` : ''} ${ev.kind ? `· ${esc(ev.kind)}` : ''}</div>
        </div>
        <span class="rw-badge ${cls}">${d === 0 ? 'today' : d + 'd'}</span>
      </li>`;
    }).join('') : '<div class="rw-empty">No upcoming events/deadlines in the next 90 days (based on atlas event dates).</div>';

    const views = loadViews();
    const viewsHtml = views.length ? views.map(v => `
      <li class="rw-list-item">
        <div>
          <div class="rw-item-title">${esc(v.name)}</div>
          <div class="rw-item-meta">${esc(v.route || '/atlas')} ${v.country ? `· ${esc(v.country)}` : ''} ${v.familyId ? `· ${esc(v.familyId)}` : ''} · ${esc(v.savedAt || '')}</div>
        </div>
        <div class="rw-row">
          <button class="rw-btn" data-rw-restore-view="${esc(v.id)}">Restore</button>
          <button class="rw-btn" data-copy="${esc(shareUrlForView(v))}">Copy link</button>
          <button class="rw-btn rw-btn-danger" data-rw-del-view="${esc(v.id)}">Delete</button>
        </div>
      </li>`).join('') : '<div class="rw-empty">No saved views yet. Save the current route/filters/country selection.</div>';

    setBody(`
      <div class="rw-grid rw-grid-2">
        <div class="rw-panel">
          <h3>Save current context</h3>
          <div class="rw-small">Current country: <b style="color:var(--rw-ink)">${esc(selCountry || 'none selected')}</b> · Family: <b style="color:var(--rw-ink)">${esc(selFamily || 'none')}</b></div>
          <div class="rw-divider"></div>
          <div class="rw-row">
            <button class="rw-btn rw-btn-primary" id="rwSaveCountry" ${!selCountry ? 'disabled' : ''}>Save current country</button>
            <button class="rw-btn" id="rwSaveFamily">Save current family</button>
            <button class="rw-btn" id="rwSaveCorridor" ${!selCountry || !selFamily ? 'disabled' : ''}>Save country+family corridor</button>
          </div>
          <div class="rw-divider"></div>
          <label class="rw-label">Family for corridor / brief
            <select class="rw-select" id="rwWatchFamily">${famOptions}</select>
          </label>
        </div>
        <div class="rw-panel">
          <h3>Change alerts / review</h3>
          <div class="rw-small">Based on atlas timestamps/counts and event/freight dates. No live feed.</div>
          <div class="rw-divider"></div>
          <div class="rw-kpis">
            <div class="rw-kpi"><b>${fmtNum(cur && cur.counts && cur.counts.contacts)}</b><span>Contacts</span></div>
            <div class="rw-kpi"><b>${fmtNum(cur && cur.counts && cur.counts.events)}</b><span>Events</span></div>
            <div class="rw-kpi"><b>${fmtNum(cur && cur.staleFreight)}</b><span>Stale freight</span></div>
            <div class="rw-kpi"><b>${fmtNum(upcoming.length)}</b><span>Next 90d</span></div>
          </div>
          <div class="rw-row" style="margin-top:10px">
            <button class="rw-btn" id="rwMarkSeen">Mark snapshot as reviewed</button>
            <button class="rw-btn" id="rwRefreshAlerts">Refresh</button>
          </div>
        </div>
      </div>

      <div class="rw-grid rw-grid-2" style="margin-top:12px">
        <div class="rw-panel"><h3>Saved countries</h3><ul class="rw-list">${countryChips}</ul></div>
        <div class="rw-panel"><h3>Saved families</h3><ul class="rw-list">${familyChips}</ul></div>
      </div>
      <div class="rw-panel" style="margin-top:12px"><h3>Saved corridors</h3><ul class="rw-list">${corridors}</ul></div>

      <div class="rw-grid rw-grid-2" style="margin-top:12px">
        <div class="rw-panel"><h3>What's changed / what to review</h3><ul class="rw-list">${alertHtml}</ul></div>
        <div class="rw-panel"><h3>Upcoming 90-day events/deadlines</h3><ul class="rw-list">${upcomingHtml}</ul></div>
      </div>

      <div class="rw-panel" style="margin-top:12px">
        <div class="rw-row-between">
          <h3>Saved views</h3>
          <div class="rw-row">
            <input class="rw-input" id="rwViewName" placeholder="View name (e.g. UAE P0 buyers)" style="width:min(280px,100%)">
            <button class="rw-btn rw-btn-primary" id="rwSaveView">Save current view</button>
          </div>
        </div>
        <ul class="rw-list" style="margin-top:10px">${viewsHtml}</ul>
      </div>
    `);

    const famSel = document.getElementById('rwWatchFamily');
    if (famSel) famSel.onchange = () => { state.briefFamily = famSel.value; };
    const saveC = document.getElementById('rwSaveCountry');
    if (saveC) saveC.onclick = () => { if (selCountry) { toggleCountry(selCountry); renderWatchlist(); } };
    const saveF = document.getElementById('rwSaveFamily');
    if (saveF) saveF.onclick = () => { const fid = (document.getElementById('rwWatchFamily') || {}).value || selFamily; if (fid) { toggleFamily(fid); renderWatchlist(); } };
    const saveCorr = document.getElementById('rwSaveCorridor');
    if (saveCorr) saveCorr.onclick = () => { const fid = (document.getElementById('rwWatchFamily') || {}).value || selFamily; if (selCountry && fid) { toggleCorridor(selCountry, fid); renderWatchlist(); } };
    const mark = document.getElementById('rwMarkSeen');
    if (mark) mark.onclick = () => { commitSnapshot(); renderDockBadge(); renderWatchlist(); };
    const ref = document.getElementById('rwRefreshAlerts');
    if (ref) ref.onclick = () => renderWatchlist();
    const saveViewBtn = document.getElementById('rwSaveView');
    if (saveViewBtn) saveViewBtn.onclick = () => {
      const name = (document.getElementById('rwViewName').value || '').trim() || `View ${new Date().toLocaleString()}`;
      const view = captureCurrentView(name);
      const arr = loadViews(); arr.unshift(view); saveViews(arr.slice(0, 30)); renderWatchlist();
    };

    bodyQueryAll('[data-rw-del-country]').forEach(b => b.onclick = () => { toggleCountry(b.dataset.rwDelCountry); renderWatchlist(); });
    bodyQueryAll('[data-rw-del-family]').forEach(b => b.onclick = () => { toggleFamily(b.dataset.rwDelFamily); renderWatchlist(); });
    bodyQueryAll('[data-rw-del-corridor]').forEach(b => b.onclick = () => { const w2 = loadWatch(); w2.corridors.splice(Number(b.dataset.rwDelCorridor),1); saveWatch(w2); renderWatchlist(); });
    bodyQueryAll('[data-rw-brief-country]').forEach(b => b.onclick = () => openBriefBuilder({ country: b.dataset.rwBriefCountry, familyId: b.dataset.rwBriefFamily || (document.getElementById('rwWatchFamily')||{}).value || '' }));
    bodyQueryAll('[data-rw-del-view]').forEach(b => b.onclick = () => { saveViews(loadViews().filter(v => v.id !== b.dataset.rwDelView)); renderWatchlist(); });
    bodyQueryAll('[data-rw-restore-view]').forEach(b => b.onclick = () => { const v = loadViews().find(x => x.id === b.dataset.rwRestoreView); if (v) restoreView(v); });
  }
  function bodyQueryAll(sel) { return Array.from((document.getElementById('rwBody') || document).querySelectorAll(sel)); }

  function captureCurrentView(name) {
    const sel = getSelectedCountry();
    const filters = getFilters() || {};
    const route = (window.location.pathname || '/atlas') + (window.location.search || '');
    return {
      id: uid(),
      name,
      savedAt: new Date().toISOString(),
      route: window.location.pathname || '/atlas',
      query: window.location.search || '',
      country: sel ? sel.country : (filters.country || ''),
      familyId: getSelectedFamilyId() || state.briefFamily || '',
      filters,
    };
  }
  function shareUrlForView(v) {
    const url = new URL(window.location.origin + (v.route || '/atlas'));
    const f = v.filters || {};
    if (v.country) url.searchParams.set('country', v.country);
    if (v.familyId) url.searchParams.set('family', v.familyId);
    if (f.region && f.region !== 'all') url.searchParams.set('region', f.region);
    if (f.tier && f.tier !== 'all') url.searchParams.set('tier', f.tier);
    if (f.fta && f.fta !== 'all') url.searchParams.set('fta', f.fta);
    if (f.orgType && f.orgType !== 'all') url.searchParams.set('orgType', f.orgType);
    if (f.hasEmail) url.searchParams.set('hasEmail', '1');
    if (f.hasPhone) url.searchParams.set('hasPhone', '1');
    if (f.q) url.searchParams.set('q', f.q);
    if (v.query && !v.route) return window.location.origin + v.route + v.query;
    return url.toString();
  }
  function restoreView(v) {
    const url = shareUrlForView(v);
    window.history.pushState({ path: url }, '', url);
    applyUrlState();
    if (v.country && ctx.selectCountryByName) ctx.selectCountryByName(v.country);
    renderWatchlist();
  }
  // ---------- Buyer shortlist UI ----------
  function openBuyerShortlist(opts) {
    opts = opts || {};
    ensureMount();
    const selCountry = (getSelectedCountry() && getSelectedCountry().country) || '';
    const filters = getFilters() || {};
    state.shortlist = {
      country: opts.country || selCountry || 'all',
      familyId: opts.familyId || getSelectedFamilyId() || state.briefFamily || '',
      tier: opts.tier || filters.tier || 'all',
      orgType: opts.orgType || filters.orgType || 'all',
      q: opts.q || '',
      hasEmail: !!opts.hasEmail,
      hasPhone: !!opts.hasPhone,
      commercialOnly: opts.commercialOnly !== undefined ? !!opts.commercialOnly : true,
      limit: opts.limit || 200,
    };
    openModalShell('Buyer shortlist scoring', 'Ranked buyers from atlas contacts. Scoring is transparent: tier, contactability, org type, grade, context match, source completeness.');
    renderShortlist();
  }

  function renderShortlist() {
    const a = getAtlas(); if (!a) { setBody('<div class="rw-empty">Atlas data not loaded yet.</div>'); return; }
    const s = state.shortlist;
    const countries = ['all', ...Array.from(new Set((a.contacts || []).map(c => c.country).filter(Boolean))).sort()];
    const orgTypes = ['all', ...Array.from(new Set((a.contacts || []).map(c => c.org_type).filter(Boolean))).sort()];
    const tiers = ['all','P0','P1','P2','P3','none'];
    const famOptions = ['<option value="">(no family context)</option>'].concat((a.families||[]).map(f => `<option value="${esc(f.family_id)}" ${s.familyId===f.family_id?'selected':''}>${esc(f.family)}</option>`)).join('');

    const rows = getShortlistRows(s);
    const shown = rows.slice(0, s.limit || 200);
    const commercialCount = rows.filter(r => ['importer','distributor','wholesaler','retailer','eco_retail','ecommerce','marketplace','sourcing_agent'].includes(norm(r.org_type))).length;
    const emailCount = rows.filter(r => r.email).length;

    const table = shown.length ? `
      <div class="rw-table-wrap">
        <table class="rw-table">
          <thead><tr>
            <th>Score</th><th>Country</th><th>Organization</th><th>Type</th><th>Tier</th><th>Contact</th><th>Why / next angle</th><th>Action</th>
          </tr></thead>
          <tbody>
            ${shown.map(r => `
              <tr>
                <td class="rw-score">${r._score}</td>
                <td>${esc(r.country || '')}</td>
                <td>
                  <div style="color:var(--rw-ink);font-weight:600">${esc(r.org_name || '')}</div>
                  <div class="rw-small">${esc(r.city || '')}${r.city && r.grade ? ' · ' : ''}${r.grade ? `grade ${esc(r.grade)}` : ''}</div>
                </td>
                <td>${esc(r.org_type || '')}</td>
                <td>${esc(r.priority_tier || '')}</td>
                <td>
                  ${r.email ? `<div><a class="rw-link" href="mailto:${esc(r.email)}">${esc(r.email)}</a></div>` : '<div class="rw-muted">no email</div>'}
                  ${r.phone ? `<div class="rw-small">${esc(r.phone)}</div>` : ''}
                  ${r.website ? `<div><a class="rw-link" href="${esc(r.website)}" target="_blank" rel="noopener noreferrer">website</a></div>` : ''}
                </td>
                <td>
                  <div class="rw-small">${esc((r._reasons||[]).slice(0,4).join(' · '))}</div>
                  <div class="rw-small" style="margin-top:4px;color:#d4d4d4">${esc(r._angle || '')}</div>
                </td>
                <td><div class="rw-row">
                  <button class="rw-btn" data-copy="${esc([r.org_name,r.email,r.phone,r.website].filter(Boolean).join(' | '))}">Copy</button>
                  ${r.direct_source_url ? `<a class="rw-btn" href="${esc(r.direct_source_url)}" target="_blank" rel="noopener noreferrer">Source</a>` : ''}
                </div></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>` : '<div class="rw-empty">No contacts match the current shortlist filters.</div>';

    const actions = actionList(rows, 10);
    const actionHtml = actions.length ? `<div class="rw-table-wrap"><table class="rw-table" style="min-width:680px"><thead><tr><th>#</th><th>Org</th><th>Market</th><th>Contact</th><th>Outreach angle</th></tr></thead><tbody>
      ${actions.map(a => `<tr><td>${a.rank}</td><td><div style="color:var(--rw-ink);font-weight:600">${esc(a.org_name)}</div><div class="rw-small">${esc(a.org_type)} · ${esc(a.priority_tier||'')} · score ${a.score}</div></td><td>${esc(a.country)}</td><td>${a.email?`<div>${esc(a.email)}</div>`:''}${a.phone?`<div class="rw-small">${esc(a.phone)}</div>`:''}${(!a.email&&!a.phone)?'<span class="rw-muted">no direct contact</span>':''}</td><td class="rw-small" style="color:#d4d4d4">${esc(a.angle)}</td></tr>`).join('')}
    </tbody></table></div>` : '<div class="rw-empty">No action list rows.</div>';

    setBody(`
      <div class="rw-panel">
        <div class="rw-grid rw-grid-3">
          <label class="rw-label">Country
            <select class="rw-select" id="slCountry">${countries.map(c => `<option value="${esc(c)}" ${s.country===c?'selected':''}>${esc(c==='all'?'All countries':c)}</option>`).join('')}</select>
          </label>
          <label class="rw-label">Family context (scoring)
            <select class="rw-select" id="slFamily">${famOptions}</select>
          </label>
          <label class="rw-label">Search
            <input class="rw-input" id="slQ" value="${esc(s.q||'')}" placeholder="name, city, notes, email...">
          </label>
          <label class="rw-label">Tier
            <select class="rw-select" id="slTier">${tiers.map(t => `<option value="${esc(t)}" ${s.tier===t?'selected':''}>${esc(t==='all'?'All tiers':t)}</option>`).join('')}</select>
          </label>
          <label class="rw-label">Org type
            <select class="rw-select" id="slOrg">${orgTypes.map(t => `<option value="${esc(t)}" ${s.orgType===t?'selected':''}>${esc(t==='all'?'All org types':t)}</option>`).join('')}</select>
          </label>
          <label class="rw-label">Max rows
            <select class="rw-select" id="slLimit">${[50,100,200,500,1000].map(n=>`<option value="${n}" ${Number(s.limit)===n?'selected':''}>${n}</option>`).join('')}</select>
          </label>
        </div>
        <div class="rw-row" style="margin-top:10px">
          <label class="rw-check"><input type="checkbox" id="slEmail" ${s.hasEmail?'checked':''}>Has email</label>
          <label class="rw-check"><input type="checkbox" id="slPhone" ${s.hasPhone?'checked':''}>Has phone</label>
          <label class="rw-check"><input type="checkbox" id="slComm" ${s.commercialOnly?'checked':''}>Commercial only</label>
          <span class="rw-small">Commercial = importer/distributor/wholesaler/retailer/eco_retail/ecommerce/marketplace/sourcing_agent</span>
        </div>
        <div class="rw-row" style="margin-top:10px">
          <button class="rw-btn rw-btn-primary" id="slApply">Apply</button>
          <button class="rw-btn" id="slReset">Reset</button>
          <button class="rw-btn" id="slExport">Export CSV</button>
          <button class="rw-btn" id="slCopyEmails">Copy emails</button>
          <button class="rw-btn" id="slSaveMarket">Save market to watchlist</button>
        </div>
      </div>

      <div class="rw-kpis" style="margin-top:12px">
        <div class="rw-kpi"><b>${rows.length}</b><span>Matches</span></div>
        <div class="rw-kpi"><b>${commercialCount}</b><span>Commercial</span></div>
        <div class="rw-kpi"><b>${emailCount}</b><span>With email</span></div>
        <div class="rw-kpi"><b>${rows.length ? rows[0]._score : 0}</b><span>Top score</span></div>
      </div>

      <div class="rw-panel" style="margin-top:12px">
        <div class="rw-row-between">
          <h3>Action list (top 10)</h3>
          <div class="rw-small">Templated outreach angles based on org type/tier/country. No personalization claims.</div>
        </div>
        ${actionHtml}
      </div>

      <div class="rw-panel" style="margin-top:12px">
        <div class="rw-row-between">
          <h3>Ranked shortlist</h3>
          <div class="rw-small">Showing ${shown.length} of ${rows.length}. Export uses current filtered rows.</div>
        </div>
        ${table}
      </div>
    `);

    const bind = (id, key, type) => {
      const el = document.getElementById(id); if (!el) return;
      const ev = type === 'check' ? 'change' : (el.tagName === 'SELECT' ? 'change' : 'input');
      el.addEventListener(ev, () => { s[key] = type === 'check' ? el.checked : el.value; });
    };
    bind('slCountry','country'); bind('slFamily','familyId'); bind('slQ','q'); bind('slTier','tier'); bind('slOrg','orgType'); bind('slLimit','limit');
    bind('slEmail','hasEmail','check'); bind('slPhone','hasPhone','check'); bind('slComm','commercialOnly','check');
    const apply = () => { s.limit = Number(s.limit || 200); renderShortlist(); };
    document.getElementById('slApply').onclick = apply;
    document.getElementById('slQ').addEventListener('keydown', (e) => { if (e.key === 'Enter') apply(); });
    document.getElementById('slReset').onclick = () => openBuyerShortlist({ country: 'all', commercialOnly: true });
    document.getElementById('slExport').onclick = () => exportContactsCsv(rows, `rudho-shortlist-${slugify(s.country||'all')}.csv`);
    document.getElementById('slCopyEmails').onclick = (e) => {
      const emails = Array.from(new Set(rows.map(r => (r.email||'').trim()).filter(Boolean)));
      copyText(emails.join('\n'), e.currentTarget);
    };
    document.getElementById('slSaveMarket').onclick = () => { if (s.country && s.country !== 'all') { toggleCountry(s.country); renderDockBadge(); eToast('Saved market to watchlist.'); } else { eToast('Select a specific country first.'); } };
  }
  function eToast(msg) { const sub = document.getElementById('rwSub'); if (sub) { const old = sub.textContent; sub.textContent = msg; setTimeout(()=>{ if (sub.textContent===msg) sub.textContent = old; }, 1400); } }
  // ---------- Brief builder ----------
  function briefHtml(countryName, familyId) {
    const a = getAtlas(); if (!a) return '<div class="rw-empty">Atlas not loaded.</div>';
    const c = countryByName(countryName);
    if (!c) return '<div class="rw-empty">Select a country to build a brief.</div>';
    const fam = familyId ? familyById(familyId) : null;
    const contacts = contactsForCountry(countryName).map(x => ({...x, ...scoreContact(x, {country:countryName, familyId})})).sort((x,y)=>y.score-x.score);
    const topBuyers = contacts.slice(0, 8);
    const vendors = vendorsForCountry(countryName).slice(0, 8);
    const plats = platformsForCountry(countryName).slice(0, 8);
    const freight = freightForCountry(countryName).slice(0, 8);
    const prices = pricesForCountry(countryName, familyId).slice(0, 8);
    const evs = eventsForMarket(countryName).map(e=>({...e, days:daysUntil(e.sort_date)})).sort((x,y)=>(x.days??9999)-(y.days??9999)).slice(0,8);
    const heat = heatForCountry(countryName, familyId);
    const comm = contacts.filter(r => ['importer','distributor','wholesaler','retailer','eco_retail','ecommerce','marketplace','sourcing_agent'].includes(norm(r.org_type)));
    const emailCount = comm.filter(r=>r.email).length;
    const gen = (a.meta && a.meta.generated) || 'unknown';
    const sourcesTotal = (a.meta && a.meta.summary && (a.meta.summary.sources_combined_unique || a.meta.summary.sources_phase2)) || 0;
    const dossier = (c.dossier_key || c.source_dossier || '').toString();

    const kpi = (label, val) => `<div class="rw-brief-kpi"><b>${esc(val)}</b><span>${esc(label)}</span></div>`;
    const topBuyerRows = topBuyers.length ? topBuyers.map(r => `<tr><td>${esc(r.org_name)}</td><td>${esc(r.org_type||'')}</td><td>${esc(r.priority_tier||'')}</td><td>${esc(r.email||r.phone||'no direct contact')}</td><td>${esc((r._reasons||r.reasons||[]).slice(0,3).join('; '))}</td></tr>`).join('') : '<tr><td colspan="5">No contacts in atlas for this country.</td></tr>';
    const vendorRows = vendors.length ? vendors.map(v => `<tr><td>${esc(v.buyer_company || v.supplier_company || v.vendor_name || 'Vendor')}</td><td>${esc(v.supplier_country || v.country || '')}</td><td>${esc(v.product_desc || v.family_id || '')}</td><td>${esc(v.monthly_import_rate || v.observed_value_usd || v.shipments_count || '')}</td></tr>`).join('') : '<tr><td colspan="4">No vendor flow rows mapped for this country in atlas.</td></tr>';
    const freightRows = freight.length ? freight.map(f => `<tr><td>${esc(f.origin_port||'')}</td><td>${esc(f.dest_port||'')}</td><td>${esc(f.mode||'')}</td><td>${esc(f.transit_days||'')}</td><td>${esc(f.indicative_rate_usd? '$'+f.indicative_rate_usd : (f.rate_usd_num? '$'+f.rate_usd_num : '-'))}</td><td>${esc(f.quote_date||'')}</td></tr>`).join('') : '<tr><td colspan="6">No freight lanes mapped.</td></tr>';
    const priceRows = prices.length ? prices.map(p => `<tr><td>${esc(p.family_id||'')}</td><td>${esc(p.retailer_or_brand||'')}</td><td>${esc(p.product_title||'')}</td><td>${esc(p.currency||'')} ${esc(p.retail_price_local||'')}</td><td>$${esc(p.per_unit_usd||'')}</td></tr>`).join('') : '<tr><td colspan="5">No price benchmarks for this selection.</td></tr>';
    const evRows = evs.length ? evs.map(e => `<tr><td>${esc(e.sort_date||e.date_label||'')}</td><td>${esc(e.title||'')}</td><td>${esc(e.kind||'')}</td><td>${esc(e.market||'')}</td></tr>`).join('') : '<tr><td colspan="4">No mapped events/deadlines.</td></tr>';

    const risks = [];
    if ((c.risk_notes || c.risks)) risks.push(c.risk_notes || c.risks);
    if (freight.some(f => { const m=String(f.quote_date||'').match(/(\d{4})-(\d{2})/); if(!m) return true; return ((new Date()-new Date(+m[1],+m[2]-1,1))/86400000)>120; })) risks.push('Some freight quotes are stale/undated (>120 days) - refresh before quoting.');
    if (evs.some(e => e.days !== null && e.days >= 0 && e.days <= 45)) risks.push('Near-term event/regulatory deadline within 45 days - review action timing.');
    if (!risks.length) risks.push('No automatic risk flags from available data. Validate compliance and landed cost before outreach.');

    return `
      <div class="rw-brief" id="rwBriefRoot">
        <h1>RUDHO Export Brief: ${esc(c.country)}</h1>
        <div class="rw-brief-meta">Generated ${esc(todayISO())} from atlas snapshot ${esc(gen)}. ${fam ? `Family focus: ${esc(fam.family)}.` : 'All-family market view.'} This brief is data-derived; verify before commercial commitment.</div>
        <div class="rw-brief-kpis">
          ${kpi('Priority / Tier', (c.tier || c.priority_tier || c.market_tier || '-'))}
          ${kpi('Opportunity', heat ? fmtNum(heat.opp_score) : '-')}
          ${kpi('Commercial buyers', comm.length)}
          ${kpi('Reachable emails', emailCount)}
        </div>

        <div class="rw-brief-grid">
          <div>
            <h2>Market snapshot</h2>
            <table>
              <tr><th>Country / ISO</th><td>${esc(c.country)} (${esc(c.iso3||'')})</td></tr>
              <tr><th>Region</th><td>${esc(c.region||'')}</td></tr>
              <tr><th>FTA / duty status</th><td>${esc(c.fta_status || c.fta_note || c.trade_agreement || '-')}</td></tr>
              <tr><th>Import/compliance note</th><td>${esc(c.compliance_note || c.import_notes || c.notes || '-')}</td></tr>
              <tr><th>Dossier / source</th><td>${esc(dossier || '-')}</td></tr>
              <tr><th>Family focus</th><td>${esc(fam ? fam.family : 'None selected')}</td></tr>
            </table>
          </div>
          <div>
            <h2>Score / evidence hooks</h2>
            <table>
              <tr><th>Heatmap signal</th><td>${heat ? `Opp ${fmtNum(heat.opp_score)}, competition ${esc(heat.comp_level||'-')}, India share ${fmtNum(heat.india_pct,1)}%, top source ${esc(heat.top1_country||'-')} ${fmtNum(heat.top1_pct,1)}%` : 'No heatmap cell for this selection.'}</td></tr>
              <tr><th>Price benchmarks</th><td>${prices.length} row(s)${prices[0] ? `; sample: ${esc(prices[0].retailer_or_brand||'')} ${esc(prices[0].currency||'')} ${esc(prices[0].retail_price_local||'')}` : ''}</td></tr>
              <tr><th>Freight evidence</th><td>${freight.length} lane(s)${freight[0] ? `; sample: ${esc(freight[0].mode||'')} ${esc(freight[0].origin_port||'')}→${esc(freight[0].dest_port||'')} $${esc(freight[0].indicative_rate_usd||freight[0].rate_usd_num||'-')}` : ''}</td></tr>
              <tr><th>Evidence counts</th><td>${sourcesTotal} unique sources in atlas meta; ${contacts.length} contacts; ${vendors.length} vendor rows; ${plats.length} platforms; ${evs.length} mapped events.</td></tr>
            </table>
          </div>
        </div>

        <h2>Top buyers / contacts (ranked)</h2>
        <table><thead><tr><th>Organization</th><th>Type</th><th>Tier</th><th>Contact</th><th>Score reasons</th></tr></thead><tbody>${topBuyerRows}</tbody></table>

        <h2>Top vendors / supply signals</h2>
        <table><thead><tr><th>Buyer/Vendor</th><th>Supplier country</th><th>Product signal</th><th>Volume/value note</th></tr></thead><tbody>${vendorRows}</tbody></table>

        <h2>Freight / price benchmarks</h2>
        <table><thead><tr><th>Origin</th><th>Dest port</th><th>Mode</th><th>Transit</th><th>Indicative rate</th><th>Quote date</th></tr></thead><tbody>${freightRows}</tbody></table>
        <table><thead><tr><th>Family</th><th>Retailer/brand</th><th>Product</th><th>Retail</th><th>Unit USD</th></tr></thead><tbody>${priceRows}</tbody></table>

        <h2>Compliance / tariff / events</h2>
        <table><thead><tr><th>Date</th><th>Event / deadline</th><th>Kind</th><th>Market</th></tr></thead><tbody>${evRows}</tbody></table>

        <h2>Risks / review flags</h2>
        <ul>${risks.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>

        <h2>Next actions</h2>
        <ul>
          <li>Validate top 10 contacts: confirm importer/distributor fit and current buying category.</li>
          <li>Refresh stale freight quotes and confirm incoterm (FOB/CIF) before pricing.</li>
          <li>Attach compliance docs relevant to ${esc(c.country)} (${esc(c.fta_status || c.fta_note || 'FTA/compliance note')} ).</li>
          <li>Prepare a 1-page offer for ${esc(fam ? fam.family : 'lead product family')} with MOQ, lead time, and sample policy.</li>
          <li>Log outreach outcomes and update watchlist snapshot after next atlas refresh.</li>
        </ul>
        <p class="rw-note">RUDHO Export Atlas brief. Data source: local atlas.json/meta timestamp ${esc(gen)}. No live market feed.</p>
      </div>`;
  }

  function openBriefBuilder(opts) {
    opts = opts || {};
    ensureMount();
    const a = getAtlas(); if (!a) { openModalShell('Brief builder',''); setBody('<div class="rw-empty">Atlas data not loaded.</div>'); return; }
    const selCountry = (getSelectedCountry() && getSelectedCountry().country) || (a.countries[0] && a.countries[0].country) || '';
    state.briefCountry = opts.country || selCountry;
    state.briefFamily = opts.familyId || getSelectedFamilyId() || '';
    openModalShell('Brief builder', 'Generate a printable country brief from atlas data. Export as print/PDF, HTML, or text; copy a share link with URL state.');
    renderBrief();
  }

  function renderBrief() {
    const a = getAtlas(); if (!a) return;
    const countries = (a.countries || []).map(c => c.country).filter(Boolean);
    const fams = a.families || [];
    const ctry = state.briefCountry || countries[0] || '';
    const fid = state.briefFamily || '';
    const share = shareUrlForState({ country: ctry, familyId: fid, view: 'brief' });
    setBody(`
      <div class="rw-panel rw-no-print">
        <div class="rw-grid rw-grid-3">
          <label class="rw-label">Country
            <select class="rw-select" id="brCountry">${countries.map(c=>`<option value="${esc(c)}" ${c===ctry?'selected':''}>${esc(c)}</option>`).join('')}</select>
          </label>
          <label class="rw-label">Family focus (optional)
            <select class="rw-select" id="brFamily"><option value="">All families</option>${fams.map(f=>`<option value="${esc(f.family_id)}" ${f.family_id===fid?'selected':''}>${esc(f.family)}</option>`).join('')}</select>
          </label>
          <label class="rw-label">Share link
            <input class="rw-input" id="brShare" value="${esc(share)}" readonly>
          </label>
        </div>
        <div class="rw-row" style="margin-top:10px">
          <button class="rw-btn rw-btn-primary" id="brPrint">Print / Save PDF</button>
          <button class="rw-btn" id="brHtml">Download .html</button>
          <button class="rw-btn" id="brCopyText">Copy brief text</button>
          <button class="rw-btn" id="brCopyLink" data-copy="${esc(share)}">Copy share link</button>
          <button class="rw-btn" id="brSaveWatch">Save country+family</button>
        </div>
      </div>
      <div style="margin-top:12px">${briefHtml(ctry, fid)}</div>
    `);

    document.getElementById('brCountry').onchange = (e) => { state.briefCountry = e.target.value; renderBrief(); };
    document.getElementById('brFamily').onchange = (e) => { state.briefFamily = e.target.value; renderBrief(); };
    document.getElementById('brPrint').onclick = () => { document.body.classList.add('rw-print-brief'); window.print(); setTimeout(()=>document.body.classList.remove('rw-print-brief'), 400); };
    document.getElementById('brHtml').onclick = () => downloadBriefHtml(ctry, fid);
    document.getElementById('brCopyText').onclick = (e) => copyText(briefText(ctry, fid), e.currentTarget);
    document.getElementById('brSaveWatch').onclick = () => { if (ctry) toggleCountry(ctry); if (fid) toggleCorridor(ctry, fid); renderDockBadge(); eToast('Saved to watchlist.'); };
  }

  function briefText(countryName, familyId) {
    const root = document.getElementById('rwBriefRoot');
    if (root) return root.innerText.replace(/\n{3,}/g, '\n\n').trim();
    // fallback
    const c = countryByName(countryName);
    return `RUDHO Export Brief: ${countryName || ''}\nFamily: ${familyId || 'All'}\nGenerated: ${todayISO()}\nCountry: ${c ? c.country : ''}`;
  }
  function downloadBriefHtml(countryName, familyId) {
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RUDHO Brief - ${esc(countryName)}</title>
      <style>body{font-family:Arial,Helvetica,sans-serif;margin:24px;color:#111}table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #ddd;padding:5px 6px;text-align:left;vertical-align:top;font-size:12px}h1{margin:0 0 4px 0;font-size:24px}h2{margin:18px 0 8px;font-size:12px;text-transform:uppercase;letter-spacing:.06em;border-bottom:1px solid #ccc;padding-bottom:4px}.rw-brief-meta{font-size:11px;color:#555;margin-bottom:14px}.rw-brief-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.rw-brief-kpi{border:1px solid #ccc;padding:8px}.rw-brief-kpi b{display:block;font-size:18px}.rw-brief-kpi span{font-size:10px;color:#555;text-transform:uppercase}.rw-brief-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media(max-width:700px){.rw-brief-grid,.rw-brief-kpis{grid-template-columns:1fr}}</style></head><body>${briefHtml(countryName, familyId)}</body></html>`;
    downloadBlob(`rudho-brief-${slugify(countryName||'market')}${familyId?'-'+slugify(familyId):''}.html`, html, 'text/html;charset=utf-8');
  }
  // ---------- Ask Atlas ----------
  function scoreTextMatch(text, tokens) {
    const hay = norm(text);
    if (!hay) return 0;
    let score = 0;
    for (const t of tokens) {
      if (!t) continue;
      if (hay === t) score += 12;
      else if (hay.startsWith(t)) score += 8;
      else if (hay.includes(t)) score += 5;
      // word boundary boost
      const re = new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`, 'i');
      if (re.test(text)) score += 3;
    }
    return score;
  }
  function searchAtlas(query, limit) {
    const a = getAtlas(); if (!a) return [];
    const q = String(query || '').trim();
    if (!q) return [];
    const tokens = q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
    const out = [];
    const push = (type, title, snippet, score, action) => { if (score > 0) out.push({ type, title, snippet, score, action }); };

    for (const c of (a.countries || [])) {
      let s = 0;
      s += scoreTextMatch(c.country, tokens) * 8;
      s += scoreTextMatch(c.iso3, tokens) * 6;
      s += scoreTextMatch(c.region, tokens) * 3;
      s += scoreTextMatch(c.fta_status || c.fta_note, tokens) * 2;
      s += scoreTextMatch(c.compliance_note || c.notes, tokens) * 1;
      push('country', c.country, `${c.region || ''}${c.fta_status ? ' · FTA: '+c.fta_status : ''}${c.tier ? ' · Tier: '+c.tier : ''}`, s, { kind:'country', country:c.country });
    }
    for (const f of (a.families || [])) {
      let s = 0;
      s += scoreTextMatch(f.family, tokens) * 8;
      s += scoreTextMatch(f.family_id, tokens) * 5;
      s += scoreTextMatch((f.hs_codes||[]).join(' '), tokens) * 3;
      s += scoreTextMatch(f.description || f.notes, tokens) * 1;
      push('family', f.family, `${f.family_id}${f.hs_codes && f.hs_codes.length ? ' · HS: '+f.hs_codes.slice(0,3).join(', ') : ''}`, s, { kind:'family', familyId:f.family_id });
    }
    for (const c of (a.contacts || [])) {
      let s = 0;
      s += scoreTextMatch(c.org_name, tokens) * 7;
      s += scoreTextMatch(c.country, tokens) * 2;
      s += scoreTextMatch(c.org_type, tokens) * 2;
      s += scoreTextMatch(c.city, tokens) * 2;
      s += scoreTextMatch(c.email, tokens) * 2;
      s += scoreTextMatch(c.notes, tokens) * 1;
      push('contact', c.org_name, `${c.country || ''} · ${c.org_type || ''} · ${c.priority_tier || ''}${c.email ? ' · '+c.email : ''}`, s, { kind:'contact', country:c.country, org:c.org_name });
    }
    for (const v of (a.vendor_flows || [])) {
      let s = 0;
      s += scoreTextMatch(v.buyer_company, tokens) * 6;
      s += scoreTextMatch(v.supplier_company, tokens) * 5;
      s += scoreTextMatch(v.product_desc, tokens) * 3;
      s += scoreTextMatch(v.buyer_country, tokens) * 2;
      s += scoreTextMatch(v.supplier_country, tokens) * 2;
      push('vendor', v.buyer_company || v.supplier_company || 'Vendor flow', `${v.buyer_country || ''} <- ${v.supplier_country || ''} · ${String(v.product_desc||'').slice(0,90)}`, s, { kind:'vendor', country:v.buyer_country || '' });
    }
    for (const p of (a.platforms || [])) {
      let s = 0;
      s += scoreTextMatch(p.name || p.platform_name, tokens) * 7;
      s += scoreTextMatch(p.country || p.market, tokens) * 2;
      s += scoreTextMatch(p.category || p.type, tokens) * 2;
      s += scoreTextMatch(p.notes, tokens) * 1;
      push('platform', p.name || p.platform_name || 'Platform', `${p.country || p.market || ''} · ${p.category || p.type || ''}`, s, { kind:'platform', country:p.country || p.market || '' });
    }
    for (const e of (a.events || [])) {
      let s = 0;
      s += scoreTextMatch(e.title, tokens) * 7;
      s += scoreTextMatch(e.market, tokens) * 2;
      s += scoreTextMatch(e.kind, tokens) * 2;
      s += scoreTextMatch(e.city_or_scope, tokens) * 2;
      push('event', e.title || 'Event', `${e.sort_date || e.date_label || ''} · ${e.market || ''} · ${e.kind || ''}`, s, { kind:'event', country:e.market || '' });
    }
    for (const p of (a.price_benchmarks || [])) {
      let s = 0;
      s += scoreTextMatch(p.product_title, tokens) * 6;
      s += scoreTextMatch(p.retailer_or_brand, tokens) * 4;
      s += scoreTextMatch(p.country, tokens) * 2;
      s += scoreTextMatch(p.family_id, tokens) * 3;
      push('price', p.product_title || 'Price benchmark', `${p.country || ''} · ${p.retailer_or_brand || ''} · ${p.currency || ''} ${p.retail_price_local || ''}`, s, { kind:'price', country:p.country, familyId:p.family_id });
    }
    for (const f of (a.freight_lanes || [])) {
      let s = 0;
      s += scoreTextMatch(f.dest_country, tokens) * 4;
      s += scoreTextMatch(f.dest_port, tokens) * 4;
      s += scoreTextMatch(f.origin_port, tokens) * 2;
      s += scoreTextMatch(f.mode, tokens) * 2;
      push('freight', `${f.origin_port || ''} -> ${f.dest_port || f.dest_country || ''}`, `${f.mode || ''} · ${f.transit_days || ''} · $${f.indicative_rate_usd || ''}`, s, { kind:'freight', country:f.country_norm || f.dest_country || '' });
    }

    // async sources (lazy loaded)
    const sources = (ctx.getSources && ctx.getSources()) || window.__RUDHO_SOURCES__ || [];
    for (const srow of (sources || [])) {
      let s = 0;
      s += scoreTextMatch(srow.title, tokens) * 6;
      s += scoreTextMatch(srow.what_it_shows, tokens) * 3;
      s += scoreTextMatch(srow.domain, tokens) * 2;
      s += scoreTextMatch((srow.countries||[]).join(' '), tokens) * 2;
      push('source', srow.title || srow.url || 'Source', `${srow.domain || ''} · ${(srow.countries||[]).slice(0,3).join(', ')} · ${String(srow.what_it_shows||'').slice(0,90)}`, s, { kind:'source', url:srow.url });
    }

    out.sort((a,b)=>b.score-a.score || a.type.localeCompare(b.type));
    const byType = new Map();
    for (const r of out) {
      if (!byType.has(r.type)) byType.set(r.type, []);
      const arr = byType.get(r.type);
      if (arr.length < (limit || 8)) arr.push(r);
    }
    return byType;
  }

  function openAskAtlas(opts) {
    opts = opts || {};
    ensureMount();
    state.searchQ = opts.q || state.searchQ || '';
    openModalShell('Ask the Atlas', 'Search countries, families, contacts, vendors, platforms, events, sources, prices, and freight lanes. Local relevance ranking, no network calls.');
    renderAsk();
    const input = document.getElementById('rwAskInput');
    if (input) { input.focus(); input.select(); }
  }

  function renderAsk() {
    const q = state.searchQ || '';
    const a = getAtlas();
    if (!a) { setBody('<div class="rw-empty">Atlas data not loaded.</div>'); return; }
    const groups = q.trim() ? searchAtlas(q, 8) : new Map();
    const total = Array.from(groups.values()).reduce((n, arr) => n + arr.length, 0);
    const resultsHtml = !q.trim()
      ? '<div class="rw-empty">Try: "UAE bamboo toothbrush buyers", "Germany freight", "copper", "Biofach", "Australia importer email". Results are grouped by type.</div>'
      : (total ? `<div class="rw-results">${Array.from(groups.entries()).map(([type, rows]) => `
          <div class="rw-result-group">
            <div class="rw-result-group-h"><span>${esc(type)}</span><span>${rows.length}</span></div>
            ${rows.map((r, idx) => `
              <div class="rw-result" data-rw-result="${esc(type)}" data-rw-idx="${idx}">
                <div>
                  <div class="rw-result-title">${esc(r.title)}</div>
                  <div class="rw-result-snippet">${esc(r.snippet || '')}</div>
                </div>
                <span class="rw-type">${esc(type)}</span>
              </div>`).join('')}
          </div>`).join('')}</div>`
        : '<div class="rw-empty">No matches. Try a country, product family, HS code, org type, port, or event name.</div>');

    setBody(`
      <div class="rw-search-bar">
        <input class="rw-input" id="rwAskInput" value="${esc(q)}" placeholder="Search atlas: country, family, buyer, vendor, platform, event, source, freight..." />
        <button class="rw-btn rw-btn-primary" id="rwAskGo">Search</button>
      </div>
      <div class="rw-small" style="margin-bottom:10px">${q.trim() ? `${total} grouped results for "${esc(q)}".` : 'Keyboard: Enter to search. Click a result to open related context.'}</div>
      ${resultsHtml}
    `);

    const input = document.getElementById('rwAskInput');
    const go = () => { state.searchQ = input.value; renderAsk(); document.getElementById('rwAskInput').focus(); };
    document.getElementById('rwAskGo').onclick = go;
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });

    // attach result actions
    const freshGroups = q.trim() ? searchAtlas(q, 8) : new Map();
    bodyQueryAll('[data-rw-result]').forEach(el => {
      el.onclick = () => {
        const type = el.getAttribute('data-rw-result');
        const idx = Number(el.getAttribute('data-rw-idx'));
        const row = (freshGroups.get(type) || [])[idx];
        if (row) handleResultAction(row);
      };
    });
  }

  function handleResultAction(row) {
    const a = row.action || {};
    if (a.kind === 'source' && a.url) { window.open(a.url, '_blank', 'noopener'); return; }
    if (a.kind === 'family') {
      state.briefFamily = a.familyId || '';
      if (getSelectedCountry()) openBriefBuilder({ country: getSelectedCountry().country, familyId: a.familyId });
      else openBuyerShortlist({ familyId: a.familyId, commercialOnly: true, country: 'all' });
      return;
    }
    if (a.kind === 'contact') {
      openBuyerShortlist({ country: a.country || 'all', q: a.org || '', commercialOnly: false });
      return;
    }
    if (a.kind === 'vendor' || a.kind === 'platform' || a.kind === 'event' || a.kind === 'price' || a.kind === 'freight') {
      if (a.country && countryByName(a.country)) { if (ctx.selectCountryByName) ctx.selectCountryByName(a.country); openBriefBuilder({ country: a.country, familyId: a.familyId || state.briefFamily || '' }); }
      else { state.searchQ = row.title; renderAsk(); }
      return;
    }
    if (a.kind === 'country' && a.country) {
      if (ctx.selectCountryByName) ctx.selectCountryByName(a.country);
      openBriefBuilder({ country: a.country, familyId: state.briefFamily || '' });
      return;
    }
  }
  // ---------- URL/share state ----------
  function parseUrlState(url) {
    try {
      const u = new URL(url || window.location.href);
      const p = u.searchParams;
      const hash = new URLSearchParams((u.hash || '').replace(/^#/, ''));
      const get = (k) => p.get(k) || hash.get(k) || '';
      return {
        country: get('country'),
        family: get('family') || get('familyId'),
        view: get('view'),
        q: get('q'),
        tier: get('tier'),
        orgType: get('orgType'),
        hasEmail: get('hasEmail') === '1',
        hasPhone: get('hasPhone') === '1',
        commercialOnly: get('commercialOnly') === '1',
        region: get('region'),
        fta: get('fta'),
      };
    } catch (_) {
      return { country:'', family:'', view:'', q:'', tier:'', orgType:'', hasEmail:false, hasPhone:false, commercialOnly:false, region:'', fta:'' };
    }
  }

  function shareUrlForState(s) {
    const st = s || {};
    const url = new URL(window.location.origin + (window.location.pathname || '/atlas'));
    if (st.country) url.searchParams.set('country', st.country);
    if (st.familyId || st.family) url.searchParams.set('family', st.familyId || st.family);
    if (st.view) url.searchParams.set('view', st.view);
    if (st.q) url.searchParams.set('q', st.q);
    if (st.tier) url.searchParams.set('tier', st.tier);
    if (st.orgType) url.searchParams.set('orgType', st.orgType);
    if (st.hasEmail) url.searchParams.set('hasEmail', '1');
    if (st.hasPhone) url.searchParams.set('hasPhone', '1');
    return url.toString();
  }

  function applyUrlState() {
    const st = parseUrlState();
    if (st.family) state.briefFamily = st.family;
    // apply filters to DOM if present (non-destructive; only when param exists)
    const setVal = (id, val) => { const el = document.getElementById(id); if (el && val) el.value = val; };
    const setChk = (id, val) => { const el = document.getElementById(id); if (el && val) el.checked = true; };
    if (st.region) setVal('fRegion', st.region);
    if (st.tier) setVal('fTier', st.tier);
    if (st.fta) setVal('fFta', st.fta);
    if (st.orgType) setVal('fOrgType', st.orgType);
    if (st.q) setVal('globalSearch', st.q);
    if (st.hasEmail) setChk('fHasEmail', true);
    if (st.hasPhone) setChk('fHasPhone', true);

    if (st.country && ctx.selectCountryByName) {
      // delay slightly so atlas/app may be ready
      setTimeout(() => { try { ctx.selectCountryByName(st.country); } catch (_) {} }, 0);
    }

    if (st.view === 'brief') {
      setTimeout(() => openBriefBuilder({ country: st.country || (getSelectedCountry()||{}).country, familyId: st.family || '' }), 50);
    } else if (st.view === 'shortlist') {
      setTimeout(() => openBuyerShortlist({ country: st.country || 'all', familyId: st.family || '', q: st.q || '', tier: st.tier || 'all', orgType: st.orgType || 'all', hasEmail: st.hasEmail, hasPhone: st.hasPhone, commercialOnly: st.commercialOnly }), 50);
    } else if (st.view === 'watchlist') {
      setTimeout(() => openWatchlist(), 50);
    } else if (st.view === 'ask') {
      setTimeout(() => openAskAtlas({ q: st.q || '' }), 50);
    }
    return st;
  }

  // ---------- sources loader bridge ----------
  async function ensureSourcesLoaded() {
    if (window.__RUDHO_SOURCES__ && window.__RUDHO_SOURCES__.length) return window.__RUDHO_SOURCES__;
    if (ctx.getSources) { const s = ctx.getSources(); if (s && s.length) return s; }
    if (ctx.sourcesLoader) {
      try {
        const s = await ctx.sourcesLoader();
        if (Array.isArray(s)) { window.__RUDHO_SOURCES__ = s; return s; }
      } catch (_) {}
    }
    // safe fallback: try common global used by app lazily
    if (Array.isArray(window.lazySources)) { window.__RUDHO_SOURCES__ = window.lazySources; return window.lazySources; }
    return [];
  }

  // ---------- init ----------
  function init(context) {
    ctx = context || {};
    atlas = ctx.atlas || atlas || window.__RUDHO_ATLAS__ || null;
    ensureMount();
    // expose atlas for console/debugging without side effects
    if (atlas) window.__RUDHO_ATLAS__ = atlas;
    // initial alert badge
    renderDockBadge();
    // apply URL state (shareable view)
    const st = parseUrlState();
    // load sources in background for ask-atlas (best effort, no fake UI)
    ensureSourcesLoaded().then(() => { /* sources ready for search */ });
    // if URL indicates a view, apply after mount
    if (st.view || st.country || st.family) {
      // defer so app selection can settle
      setTimeout(applyUrlState, 60);
    }
    // update badge when storage changes in other tabs
    window.addEventListener('storage', (e) => { if (e.key && e.key.indexOf(NS) === 0) renderDockBadge(); });
    return api;
  }

  // ---------- public API ----------
  const api = {
    init,
    openWatchlist: (opts) => { ensureMount(); openWatchlist(opts || {}); },
    openBuyerShortlist: (opts) => { ensureMount(); openBuyerShortlist(opts || {}); },
    openBriefBuilder: (opts) => { ensureMount(); openBriefBuilder(opts || {}); },
    openAskAtlas: (opts) => { ensureMount(); openAskAtlas(opts || {}); },
    getWatchlist: () => loadWatch(),
    exportContactsCsv: (rows, filename) => exportContactsCsv(rows || [], filename),
    // helpers exposed for integration/share
    parseUrlState,
    shareUrlForState,
    applyUrlState,
    getAlerts,
    buildSnapshot,
    searchAtlas,
    scoreContact,
  };

  window.RudhoWorkflow = api;

  // auto-init if atlas is already available (non-invasive)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      if (!mounted && (window.__RUDHO_ATLAS__ || (window.atlas))) {
        init({ atlas: window.__RUDHO_ATLAS__ || window.atlas });
      } else if (!mounted) {
        // still mount dock so it is discoverable; will show empty states until init
        ensureMount();
      }
    });
  } else {
    if (!mounted) ensureMount();
  }
})();


