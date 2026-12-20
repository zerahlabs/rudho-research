/* RUDHO Export Atlas — Monochrome Black & White Cartographic Globe
 * Interactive Color Reserved for Route Lines & Active Status Telemetry
 * Canvas 2D + d3-geo + TopoJSON · Zero External CDNs · Cloudflare Pages Ready
 */
(() => {
  'use strict';

  const canvas = document.getElementById('globeCanvas');
  const ctx = canvas.getContext('2d');

  // Constants
  const SMALL_HUBS = new Set(['Singapore', 'Maldives', 'Bahrain', 'Mauritius']);
  const DEFAULT_ROTATION = [-62, -16, 0];
  const COMMERCIAL_ORG_TYPES = new Set(['importer', 'distributor', 'wholesaler', 'retailer', 'eco_retail', 'ecommerce', 'marketplace', 'sourcing_agent']);
  const DOSSIER_LABELS = {
    phase2_500_source: 'Phase 2 Core Register',
    north_america: 'North America (US & CA)',
    anglosphere: 'Anglosphere (UK/IE/AU/NZ)',
    gulf_indian_ocean: 'Gulf & Indian Ocean',
    eu_core: 'EU Core & Switzerland',
    apac_africa: 'APAC & Africa',
    diaspora: 'Global Diaspora',
    v2_economics_emerging: 'V2 Emerging 14, Margins & Freight',
    v3_vendor_monthly_rates: 'V3 Monthly Rates & Vendor Flows',
  };
  const LABEL_SHORT = {
    'United States': 'USA',
    'United Kingdom': 'UK',
    'United Arab Emirates': 'UAE',
    'New Zealand': 'NZ',
    'South Africa': 'S. Africa',
    'Saudi Arabia': 'Saudi',
    'South Korea': 'S. Korea',
  };
  const LABEL_PLACEMENT = {
    Bahrain: { align: 'right', dx: -11, dy: -7 },
    Qatar: { align: 'left', dx: 10, dy: -6 },
    'United Arab Emirates': { align: 'left', dx: 11, dy: 6 },
    Oman: { align: 'left', dx: 10, dy: 6 },
    Kuwait: { align: 'right', dx: -10, dy: -2 },
    Maldives: { align: 'right', dx: -11, dy: 3 },
    'Sri Lanka': { align: 'left', dx: 10, dy: 7 },
    Singapore: { align: 'left', dx: 12, dy: 8 },
    Malaysia: { align: 'right', dx: -10, dy: -7 },
    Mauritius: { align: 'left', dx: 12, dy: 2 },
    India: { align: 'right', dx: -11, dy: -5 },
    Ireland: { align: 'right', dx: -10, dy: 2 },
    'United Kingdom': { align: 'left', dx: 10, dy: -5 },
    Netherlands: { align: 'right', dx: -10, dy: -5 },
    Denmark: { align: 'left', dx: 9, dy: -6 },
    Switzerland: { align: 'right', dx: -10, dy: 6 },
    Italy: { align: 'left', dx: 10, dy: 5 },
    France: { align: 'right', dx: -10, dy: 4 },
    Spain: { align: 'right', dx: -10, dy: 6 },
    Germany: { align: 'left', dx: 10, dy: -2 },
    Poland: { align: 'left', dx: 10, dy: 2 },
  };

  // App state
  let atlas = null;
  let landFeatures = [];
  let countryByIso = new Map();
  let countryByName = new Map();
  let contactsByCountry = new Map();
  let platformsByCountry = new Map();
  let lazySources = null;
  let lazyDossiers = null;

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Camera & viewport offset state
  let rotation = DEFAULT_ROTATION.slice();
  let vel = [0, 0];
  let zoomFactor = 1.0;
  let targetRotation = null;
  let targetZoom = null;
  let currentCx = width * 0.5;
  let currentCy = height * 0.505;
  let currentFitScale = 1.0;

  let autoSpin = true;
  let showArcs = true;
  let showLabels = true;
  let colorMode = 'fta'; // fta | p0 | total
  let focusMode = 'all'; // all | top_p0 | active_fta | fast_transit
  let selectedCountry = null;
  let hoveredCountry = null;
  let activeModalKind = null;

  // Cached filter results
  let cachedFilteredCountries = [];
  let cachedFilteredSet = new Set();
  let cachedContactMatches = new Map();
  let cachedTotalMatchingContacts = 0;
  let cachedContactNarrowed = false;

  // Inspector sub-state
  let inspectorTab = 'play';
  let inspContactState = { q: '', tier: 'all', orgType: 'all', commercialOnly: false, hasEmail: false, hasPhone: false };
  let inspPlatformState = { q: '', category: 'all' };

  let dragging = false;
  let dragStart = null;
  let dragMoved = false;
  let lastPtr = null;

  const projection = d3.geoOrthographic().clipAngle(90).precision(0.4);
  const geoPath = d3.geoPath(projection, ctx);
  const graticule = d3.geoGraticule().step([20, 20]);

  // Utilities
  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function escRegex(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  function safeUrl(u) {
    const s = String(u || '').trim();
    return /^https?:\/\//i.test(s) ? s : '';
  }
  function humanize(s) {
    return String(s || '')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, ch => ch.toUpperCase())
      .replace(/\bB2b\b/g, 'B2B')
      .replace(/\bB2c\b/g, 'B2C')
      .replace(/\bEu\b/g, 'EU');
  }
  function parseTransit(transitStr) {
    const nums = String(transitStr || '').match(/\d+/g);
    if (!nums || !nums.length) return { min: 999, max: 999, badge: '' };
    const min = Number(nums[0]);
    const max = nums.length > 1 ? Number(nums[1]) : min;
    const badge = min === 0 ? 'HUB' : (min === max ? `${min}d` : `${min}-${max}d`);
    return { min, max, badge };
  }
  function tierTagClass(tier) {
    if (tier === 'P0') return 'tag-P0';
    if (tier === 'P1') return 'tag-P1';
    if (tier === 'P3') return 'tag-P3';
    return 'tag-none';
  }
  function gradeTagClass(grade) {
    const g = String(grade || '').toUpperCase();
    if (g === 'A') return 'tag-grade-A';
    if (g === 'B') return 'tag-grade-B';
    return 'tag-grade-C';
  }
  function copyText(txt, btn) {
    const done = () => {
      if (!btn) return;
      const old = btn.dataset.origLabel || btn.textContent;
      btn.dataset.origLabel = old;
      btn.textContent = 'copied';
      btn.classList.add('copied');
      clearTimeout(btn._copyTimer);
      btn._copyTimer = setTimeout(() => {
        btn.textContent = old;
        btn.classList.remove('copied');
      }, 1100);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done).catch(() => fallbackCopy(txt, done));
    } else {
      fallbackCopy(txt, done);
    }
  }
  function fallbackCopy(txt, cb) {
    const ta = document.createElement('textarea');
    ta.value = txt;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
    if (cb) cb();
  }
  function copyMiniBtn(val, label = 'copy') {
    if (!val) return '';
    return `<button type="button" class="copy-mini" data-copy="${esc(val)}" title="Copy ${esc(val)}">${esc(label)}</button>`;
  }

  function skuFamilyId(sku) {
    const f = String(sku.family || '').toLowerCase();
    if (f.includes('toothbrush')) return 'toothbrush';
    if (f.includes('copper') || f.includes('tongue')) return 'copper';
    if (f.includes('towel')) return 'towel';
    if (f.includes('comb')) return 'combs';
    if (f.includes('hair brush')) return 'hairbrush';
    if (f.includes('earbud') || f.includes('bud')) return 'buds';
    if (f.includes('loofah')) return 'loofah';
    if (f.includes('coir')) return 'coir';
    if (f.includes('pen')) return 'pens';
    if (f.includes('bottle')) return 'bottle';
    if (f.includes('calendar') || f.includes('seed')) return 'seeds';
    return 'toothbrush';
  }

  function defaultDutyPct(countryObj, famId) {
    if (!countryObj) return 5;
    if (countryObj.iso3 === 'USA' && famId === 'copper') return 53;
    if (countryObj.fta_cat === 'fta' || countryObj.fta_cat === 'hub') return 0;
    if (countryObj.iso3 === 'USA') return 10;
    if (countryObj.region === 'EU Core & CH' || countryObj.iso3 === 'IRL') return 4;
    if (countryObj.fta_cat === 'pending') return 5;
    return 10;
  }

  function defaultFreightPerUnit(countryObj, famId) {
    const heavy = (famId === 'towel' || famId === 'bottle' || famId === 'seeds');
    if (!countryObj) return heavy ? 0.55 : 0.25;
    if (countryObj.fta_cat === 'hub') return 0;
    const tr = parseTransit(countryObj.transit).min;
    if (tr <= 10) return heavy ? 0.22 : 0.10;
    if (tr <= 25) return heavy ? 0.42 : 0.18;
    return heavy ? 0.65 : 0.26;
  }

  function mountMarginCalculator(container, countryObj, initSkuIdx = 0) {
    if (!container || !atlas || !atlas.price_lines || !atlas.price_lines.length) return;
    const skus = atlas.price_lines;
    const benchmarks = atlas.price_benchmarks || [];
    let skuIdx = Math.max(0, Math.min(skus.length - 1, initSkuIdx));
    let fid = skuFamilyId(skus[skuIdx]);
    let dutyPct = defaultDutyPct(countryObj, fid);
    let freightUsd = defaultFreightPerUnit(countryObj, fid);

    container.innerHTML = `
      <div class="calc-card">
        <div class="calc-head">
          <h4>Landed Cost &amp; Retail Margin Calculator (${esc(countryObj ? countryObj.country : 'Global')})</h4>
          <span class="tag">${esc(countryObj ? countryObj.fta_label : 'Benchmark')}</span>
        </div>
        <div class="calc-grid">
          <label class="field"><span>RUDHO SKU (29 Priced)</span>
            <select id="mcSku">${skus.map((sk, idx) => `<option value="${idx}" ${idx === skuIdx ? 'selected' : ''}>${esc(sk.product)} ($${Number(sk.exw_usd).toFixed(2)})</option>`).join('')}</select>
          </label>
          <label class="field"><span>Duty %</span>
            <input type="text" id="mcDuty" class="mono" value="${dutyPct}" inputmode="decimal">
          </label>
        </div>
        <div class="calc-grid-3">
          <label class="field"><span>Sea Freight / Unit ($)</span>
            <input type="text" id="mcFreight" class="mono" value="${freightUsd.toFixed(2)}" inputmode="decimal">
          </label>
          <label class="field"><span>Retail Benchmark ($)</span>
            <select id="mcBench"></select>
          </label>
          <label class="field"><span>Custom Retail ($)</span>
            <input type="text" id="mcRetailCustom" class="mono" value="" placeholder="Auto">
          </label>
        </div>
        <div class="calc-kpi-row" id="mcKpis"></div>
        <div class="calc-note" id="mcNote"></div>
      </div>`;

    const selSku = container.querySelector('#mcSku');
    const inpDuty = container.querySelector('#mcDuty');
    const inpFrt = container.querySelector('#mcFreight');
    const selBench = container.querySelector('#mcBench');
    const inpRet = container.querySelector('#mcRetailCustom');

    const populateBench = () => {
      fid = skuFamilyId(skus[skuIdx]);
      const localMatches = countryObj ? benchmarks.filter(b => b.family_id === fid && b.country === countryObj.country) : [];
      const globalMatches = benchmarks.filter(b => b.family_id === fid && (!countryObj || b.country !== countryObj.country));
      const allOpts = [...localMatches, ...globalMatches].slice(0, 12);
      if (allOpts.length) {
        selBench.innerHTML = allOpts.map((b, i) => `<option value="${b.per_unit_usd_num}">${esc(b.country)} · ${esc(b.retailer_or_brand.split('/')[0].trim())} ($${b.per_unit_usd_num.toFixed(2)})${i < localMatches.length ? ' ★' : ''}</option>`).join('');
      } else {
        const exw = Number(skus[skuIdx].exw_usd || 1);
        selBench.innerHTML = `<option value="${(exw * 5).toFixed(2)}">Est. 5x Target ($${(exw * 5).toFixed(2)})</option>`;
      }
    };

    const renderCalc = () => {
      const sk = skus[skuIdx];
      const exw = Number(sk.exw_usd || 0);
      const frt = Math.max(0, parseFloat(inpFrt.value) || 0);
      const dPct = Math.max(0, parseFloat(inpDuty.value) || 0);
      const cif = exw + frt;
      const dutyUsd = cif * (dPct / 100);
      const landed = cif + dutyUsd;
      const ret = parseFloat(inpRet.value) > 0 ? parseFloat(inpRet.value) : (parseFloat(selBench.value) || landed * 3);
      const spread = ret - landed;
      const mult = landed > 0 ? (ret / landed) : 0;
      const grossPct = ret > 0 ? ((spread / ret) * 100) : 0;

      container.querySelector('#mcKpis').innerHTML = `
        <div class="calc-kpi"><b>$${exw.toFixed(2)}</b><span>EXW Salem</span></div>
        <div class="calc-kpi"><b>$${landed.toFixed(2)}</b><span>Landed+Duty</span></div>
        <div class="calc-kpi"><b class="${spread > 0 ? 'pos' : 'warn'}">$${ret.toFixed(2)}</b><span>Retail/Unit</span></div>
        <div class="calc-kpi"><b class="${mult >= 3 ? 'pos' : 'warn'}">${mult.toFixed(1)}&times;</b><span>${grossPct.toFixed(0)}% Chain Margin</span></div>`;
      container.querySelector('#mcNote').textContent = `EXW ₹${sk.exw_inr} + $${frt.toFixed(2)} freight + ${dPct}% duty ($${dutyUsd.toFixed(2)}) = $${landed.toFixed(2)} landed vs $${ret.toFixed(2)} retail ($${spread.toFixed(2)} channel headroom). Illustrative estimate.`;
    };

    selSku.onchange = () => {
      skuIdx = Number(selSku.value);
      fid = skuFamilyId(skus[skuIdx]);
      inpDuty.value = defaultDutyPct(countryObj, fid);
      inpFrt.value = defaultFreightPerUnit(countryObj, fid).toFixed(2);
      inpRet.value = '';
      populateBench();
      renderCalc();
    };
    inpDuty.oninput = renderCalc;
    inpFrt.oninput = renderCalc;
    selBench.onchange = () => { inpRet.value = ''; renderCalc(); };
    inpRet.oninput = renderCalc;

    populateBench();
    renderCalc();
  }

  // Clean Markdown -> HTML renderer (for Dossiers reader)
  function renderInlineMd(raw) {
    let out = esc(raw);
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, (_, txt, url) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${txt}</a>`);
    out = out.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (_, pre, url) => `${pre}<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`);
    out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    return out;
  }

  function renderMarkdown(mdText) {
    const lines = String(mdText || '').replace(/\r\n/g, '\n').split('\n');
    const html = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) { i++; continue; }

      // Headings
      const hm = line.match(/^(#{1,3})\s+(.*)$/);
      if (hm) {
        const lvl = hm[1].length;
        html.push(`<h${lvl}>${renderInlineMd(hm[2])}</h${lvl}>`);
        i++;
        continue;
      }

      // Horizontal rule
      if (/^---+$/.test(line.trim())) {
        html.push('<hr style="border:none;border-top:1px solid #262626;margin:16px 0">');
        i++;
        continue;
      }

      // Markdown table
      if (line.trim().startsWith('|') && i + 1 < lines.length && /^\|?[\s:|-]+\|/.test(lines[i + 1])) {
        const parseRow = r => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
        const headers = parseRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(parseRow(lines[i]));
          i++;
        }
        html.push('<table><thead><tr>' + headers.map(h => `<th>${renderInlineMd(h)}</th>`).join('') + '</tr></thead><tbody>' +
          rows.map(r => '<tr>' + r.map(c => `<td>${renderInlineMd(c)}</td>`).join('') + '</tr>').join('') +
          '</tbody></table>');
        continue;
      }

      // Bullet list
      if (/^\s*[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          items.push(`<li>${renderInlineMd(lines[i].replace(/^\s*[-*]\s+/, ''))}</li>`);
          i++;
        }
        html.push('<ul>' + items.join('') + '</ul>');
        continue;
      }

      // Numbered list
      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push(`<li>${renderInlineMd(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`);
          i++;
        }
        html.push('<ol>' + items.join('') + '</ol>');
        continue;
      }

      // Paragraph
      const para = [line];
      i++;
      while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s+|[-*]\s+|\d+\.\s+|\||---+)/.test(lines[i])) {
        para.push(lines[i]);
        i++;
      }
      html.push(`<p>${renderInlineMd(para.join(' '))}</p>`);
    }
    return html.join('\n');
  }

  function highlightMatchesInContainer(container, query) {
    if (!query) return 0;
    const re = new RegExp(escRegex(query), 'gi');
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.trim()) textNodes.push(node);
    }
    let count = 0;
    for (const tn of textNodes) {
      re.lastIndex = 0;
      if (!re.test(tn.nodeValue)) continue;
      re.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let lastIdx = 0;
      let m;
      while ((m = re.exec(tn.nodeValue)) !== null) {
        if (m.index > lastIdx) frag.appendChild(document.createTextNode(tn.nodeValue.slice(lastIdx, m.index)));
        const mk = document.createElement('mark');
        mk.textContent = m[0];
        frag.appendChild(mk);
        count++;
        lastIdx = m.index + m[0].length;
        if (m[0].length === 0) re.lastIndex++;
      }
      if (lastIdx < tn.nodeValue.length) frag.appendChild(document.createTextNode(tn.nodeValue.slice(lastIdx)));
      tn.parentNode.replaceChild(frag, tn);
    }
    return count;
  }

  function syncHudOffset() {
    const hud = document.querySelector('.hud-top');
    if (!hud) return;
    const bottom = Math.max(0, Math.round(hud.getBoundingClientRect().bottom));
    document.documentElement.style.setProperty('--hud-bottom', `${bottom}px`);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    syncHudOffset();
  }
  window.addEventListener('resize', resize);
  resize();

  function computeViewportTarget() {
    const filterEl = document.getElementById('filterPanel');
    const inspEl = document.getElementById('inspector');
    const filterOpen = filterEl && !filterEl.classList.contains('collapsed');
    const inspOpen = inspEl && inspEl.classList.contains('open');

    // Phones and tablets: panels are overlay sheets, so the globe stays centered in the free viewport.
    if (width < 1024) {
      const hudBottom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hud-bottom')) || 88;
      const safeTop = Math.min(Math.max(hudBottom + 6, 0), height * 0.3);
      const availH = Math.max(180, height - safeTop - 8);
      const isShort = height < 500;
      return { cx: width * 0.5, cy: safeTop + availH * 0.5, fitScale: isShort ? 0.86 : 1.0 };
    }

    // Desktop / large tablet landscape: docked panels reserve space.
    const filterDocked = width >= 1024;
    const inspectorDocked = width >= 1200;
    const leftPad = (filterOpen && filterDocked) ? (filterEl.offsetWidth + 24) : 0;
    const rightPad = (inspOpen && inspectorDocked) ? (inspEl.offsetWidth + 24) : 0;
    const freeW = Math.max(260, width - leftPad - rightPad);
    const cx = leftPad + freeW * 0.5;
    const hudBottom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hud-bottom')) || 55;
    const cy = Math.max(hudBottom + 250, height * 0.505);
    const desiredDiameter = Math.min(width, height) * 0.72;
    const maxSafeDiameter = Math.max(220, freeW - 44);
    const fitScale = Math.max(0.5, Math.min(1.0, maxSafeDiameter / desiredDiameter));
    return { cx, cy, fitScale };
  }

  function baseRadius() {
    return Math.min(width, height) * 0.36 * currentFitScale;
  }

  // Filter helpers
  function getFilters() {
    return {
      q: document.getElementById('globalSearch').value.trim().toLowerCase(),
      focus: focusMode,
      fta: document.getElementById('fFta').value,
      region: document.getElementById('fRegion').value,
      tier: document.getElementById('fTier').value,
      orgType: document.getElementById('fOrgType').value,
      hasEmail: document.getElementById('fHasEmail').checked,
      hasPhone: document.getElementById('fHasPhone').checked,
    };
  }

  function hasContactNarrowing(f) {
    return f.tier !== 'all' || f.orgType !== 'all' || f.hasEmail || f.hasPhone;
  }

  function getActiveFilterChips(f) {
    const chips = [];
    if (f.focus !== 'all') {
      const labels = { top_p0: 'Focus: P0 >=4', active_fta: 'Focus: 0% FTA', fast_transit: 'Focus: <=7d Sea' };
      chips.push({ key: 'focus', label: labels[f.focus] || f.focus });
    }
    if (f.q) chips.push({ key: 'q', label: `Query: "${f.q}"` });
    if (f.region !== 'all') chips.push({ key: 'region', label: `Region: ${f.region}` });
    if (f.fta !== 'all') {
      const m = { fta: '0% / Active FTA', pending: 'Signed / Pending', caution: 'MFN / Caution' };
      chips.push({ key: 'fta', label: `FTA: ${m[f.fta] || f.fta}` });
    }
    if (f.tier !== 'all') chips.push({ key: 'tier', label: `Tier: ${f.tier === 'none' ? 'Mainstream' : f.tier}` });
    if (f.orgType !== 'all') chips.push({ key: 'orgType', label: `Type: ${humanize(f.orgType)}` });
    if (f.hasEmail) chips.push({ key: 'hasEmail', label: 'Has Email' });
    if (f.hasPhone) chips.push({ key: 'hasPhone', label: 'Has Phone' });
    return chips;
  }

  function resetGlobeFilters() {
    focusMode = 'all';
    document.getElementById('globalSearch').value = '';
    document.getElementById('fRegion').value = 'all';
    document.getElementById('fFta').value = 'all';
    document.getElementById('fTier').value = 'all';
    document.getElementById('fOrgType').value = 'all';
    document.getElementById('fHasEmail').checked = false;
    document.getElementById('fHasPhone').checked = false;
    document.querySelectorAll('#focusBar .focus-pill').forEach(b => b.classList.toggle('active', b.dataset.focus === 'all'));
    recomputeAndRenderUI();
  }

  function removeFilterKey(key) {
    if (key === 'focus') {
      focusMode = 'all';
      document.querySelectorAll('#focusBar .focus-pill').forEach(b => b.classList.toggle('active', b.dataset.focus === 'all'));
    } else if (key === 'q') document.getElementById('globalSearch').value = '';
    else if (key === 'region') document.getElementById('fRegion').value = 'all';
    else if (key === 'fta') document.getElementById('fFta').value = 'all';
    else if (key === 'tier') document.getElementById('fTier').value = 'all';
    else if (key === 'orgType') document.getElementById('fOrgType').value = 'all';
    else if (key === 'hasEmail') document.getElementById('fHasEmail').checked = false;
    else if (key === 'hasPhone') document.getElementById('fHasPhone').checked = false;
    recomputeAndRenderUI();
  }

  function filterCountryContacts(countryName, f) {
    const list = contactsByCountry.get(countryName) || [];
    return list.filter(c => {
      if (f.tier !== 'all' && c.priority_tier !== f.tier) return false;
      if (f.orgType !== 'all' && c.org_type !== f.orgType) return false;
      if (f.hasEmail && !c.email) return false;
      if (f.hasPhone && !c.phone) return false;
      if (f.q && !c._search.includes(f.q)) return false;
      return true;
    });
  }

  function recomputeFilters() {
    if (!atlas) return;
    const f = getFilters();
    const contactNarrowed = hasContactNarrowing(f);
    cachedContactMatches = new Map();
    cachedTotalMatchingContacts = 0;
    cachedContactNarrowed = contactNarrowed || Boolean(f.q);

    cachedFilteredCountries = atlas.countries.filter(c => {
      const isHub = c.fta_cat === 'hub';
      if (!isHub) {
        if (f.focus === 'top_p0' && (c.stats.P0 || 0) < 4) return false;
        if (f.focus === 'active_fta' && c.fta_cat !== 'fta') return false;
        if (f.focus === 'fast_transit' && c._transit.min > 7) return false;
      }
      if (f.fta !== 'all' && c.fta_cat !== f.fta && !isHub) return false;
      if (f.region !== 'all' && c.region !== f.region && !isHub) return false;

      const matchingContacts = filterCountryContacts(c.country, {
        tier: f.tier, orgType: f.orgType, hasEmail: f.hasEmail, hasPhone: f.hasPhone, q: '',
      });
      const qMatchingContacts = f.q ? matchingContacts.filter(o => o._search.includes(f.q)) : matchingContacts;
      const metaHit = !f.q || c._search.includes(f.q);
      const platHit = f.q ? (platformsByCountry.get(c.country) || []).some(p => p._search.includes(f.q)) : false;

      if (f.q && !metaHit && qMatchingContacts.length === 0 && !platHit && !isHub) return false;
      if (contactNarrowed && matchingContacts.length === 0 && !isHub) return false;

      const countForCountry = (f.q && !metaHit && qMatchingContacts.length > 0) ? qMatchingContacts.length : matchingContacts.length;
      cachedContactMatches.set(c.country, countForCountry);
      if (!isHub || f.region === 'Origin Hub' || f.region === 'all') {
        cachedTotalMatchingContacts += countForCountry;
      }
      return true;
    });
    cachedFilteredSet = new Set(cachedFilteredCountries.map(c => c.iso));
  }

  function recomputeAndRenderUI() {
    recomputeFilters();
    renderActiveChips();
    renderQuickList();
  }

  function renderActiveChips() {
    const f = getFilters();
    const chips = getActiveFilterChips(f);
    const wrap = document.getElementById('activeChips');
    const clearBtn = document.getElementById('clearAllFilters');
    const badge = document.getElementById('activeFilterBadge');

    if (chips.length === 0) {
      wrap.hidden = true;
      wrap.innerHTML = '';
      clearBtn.hidden = true;
      badge.hidden = true;
      return;
    }
    wrap.hidden = false;
    clearBtn.hidden = false;
    badge.hidden = false;
    badge.textContent = chips.length;

    wrap.innerHTML = chips.map(ch => `
      <span class="f-chip">
        <span>${esc(ch.label)}</span>
        <button type="button" data-rm-chip="${esc(ch.key)}" aria-label="Remove ${esc(ch.label)}">&times;</button>
      </span>`).join('');
    wrap.querySelectorAll('[data-rm-chip]').forEach(btn => {
      btn.onclick = () => removeFilterKey(btn.dataset.rmChip);
    });
  }

  // Interactive Route Line Color (used strictly for trade arcs, legend lines & status dots)
  function routeColor(c) {
    if (!c) return '#737373';
    if (c.fta_cat === 'hub') return '#38bdf8';
    if (colorMode === 'fta') {
      if (c.fta_cat === 'fta') return '#22c55e';
      if (c.fta_cat === 'pending') return '#f59e0b';
      return '#ef4444';
    }
    if (colorMode === 'demand') {
      const m = c.stats.wits_world_m || 0;
      if (m >= 500) return '#22c55e';
      if (m >= 100) return '#f59e0b';
      if (m > 0) return '#38bdf8';
      return '#525252';
    }
    if (colorMode === 'p0') {
      const p0 = c.stats.P0 || 0;
      if (p0 >= 8) return '#f97316';
      if (p0 >= 4) return '#fb923c';
      if (p0 >= 1) return '#fdba74';
      return '#737373';
    }
    const t = c.stats.total || 0;
    if (t >= 25) return '#22c55e';
    if (t >= 15) return '#38bdf8';
    if (t >= 9) return '#a3a3a3';
    return '#737373';
  }

  function updateLegend() {
    const box = document.getElementById('legendBox');
    if (colorMode === 'fta') {
      box.innerHTML = `
        <div class="leg-item"><i style="background:#22c55e"></i>0% / Active FTA</div>
        <div class="leg-item"><i style="background:#f59e0b"></i>Signed / Pending</div>
        <div class="leg-item"><i style="background:#ef4444"></i>MFN / Caution</div>
        <div class="leg-item"><i style="background:#38bdf8"></i>Salem Origin</div>`;
    } else if (colorMode === 'demand') {
      box.innerHTML = `
        <div class="leg-item"><i style="background:#22c55e"></i>&ge;$500M WITS Imp.</div>
        <div class="leg-item"><i style="background:#f59e0b"></i>$100&ndash;499M Imp.</div>
        <div class="leg-item"><i style="background:#38bdf8"></i>&lt;$100M Imp.</div>
        <div class="leg-item"><i style="background:#525252"></i>Not in WITS-12</div>`;
    } else if (colorMode === 'p0') {
      box.innerHTML = `
        <div class="leg-item"><i style="background:#f97316"></i>8+ P0 Tamil</div>
        <div class="leg-item"><i style="background:#fb923c"></i>4&ndash;7 P0 Tamil</div>
        <div class="leg-item"><i style="background:#fdba74"></i>1&ndash;3 P0 Tamil</div>
        <div class="leg-item"><i style="background:#737373"></i>0 P0 (P1/P3)</div>`;
    } else {
      box.innerHTML = `
        <div class="leg-item"><i style="background:#22c55e"></i>25+ Contacts</div>
        <div class="leg-item"><i style="background:#38bdf8"></i>15&ndash;24 Contacts</div>
        <div class="leg-item"><i style="background:#a3a3a3"></i>9&ndash;14 Contacts</div>
        <div class="leg-item"><i style="background:#737373"></i>4&ndash;8 Contacts</div>`;
    }
  }

  function isVisiblePoint(lon, lat) {
    const center = [-rotation[0], -rotation[1]];
    return d3.geoDistance([lon, lat], center) < Math.PI / 2 - 0.015;
  }

  function flyTo(lon, lat, zoom = null) {
    targetRotation = [-lon, -lat, 0];
    targetZoom = zoom !== null ? zoom : Math.max(zoomFactor, 1.38);
    autoSpin = false;
    document.getElementById('btnSpin').classList.remove('active');
    vel = [0, 0];
  }

  function shortestAngleDelta(a, b) {
    return ((b - a + 540) % 360) - 180;
  }

  // Main Monochrome Globe Render Loop + Interactive Colored Lines
  let screenPins = [];
  function render(now) {
    const vp = computeViewportTarget();
    currentCx += (vp.cx - currentCx) * 0.14;
    currentCy += (vp.cy - currentCy) * 0.14;
    currentFitScale += (vp.fitScale - currentFitScale) * 0.14;

    if (targetRotation) {
      const dx = shortestAngleDelta(rotation[0], targetRotation[0]);
      const dy = targetRotation[1] - rotation[1];
      rotation[0] += dx * 0.1;
      rotation[1] += dy * 0.1;
      if (Math.abs(dx) < 0.15 && Math.abs(dy) < 0.15) {
        rotation[0] = targetRotation[0];
        rotation[1] = targetRotation[1];
        targetRotation = null;
      }
    } else if (!dragging) {
      if (autoSpin) {
        rotation[0] += 0.065;
      } else if (Math.abs(vel[0]) > 0.01 || Math.abs(vel[1]) > 0.01) {
        rotation[0] += vel[0];
        rotation[1] = Math.max(-78, Math.min(78, rotation[1] + vel[1]));
        vel[0] *= 0.93;
        vel[1] *= 0.93;
      }
    }

    if (targetZoom !== null) {
      zoomFactor += (targetZoom - zoomFactor) * 0.1;
      if (Math.abs(targetZoom - zoomFactor) < 0.005) {
        zoomFactor = targetZoom;
        targetZoom = null;
      }
    }

    const r = baseRadius() * zoomFactor;
    const cx = currentCx;
    const cy = currentCy;
    projection.scale(r).translate([cx, cy]).rotate(rotation);

    // Pure Black Canvas Ground
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    // Monochrome Ocean Sphere + Razor Horizon Rule
    const oceanGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.05, cx, cy, r);
    oceanGrad.addColorStop(0, '#0d0d0d');
    oceanGrad.addColorStop(0.65, '#060606');
    oceanGrad.addColorStop(1, '#020202');
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = oceanGrad;
    ctx.fill();
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Crisp Hairline Graticule
    ctx.beginPath();
    geoPath(graticule());
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
    ctx.lineWidth = 0.55;
    ctx.stroke();

    const filtered = cachedFilteredCountries;
    const filteredSet = cachedFilteredSet;

    // Pure Monochrome Continents & Tagged Countries
    for (const feat of landFeatures) {
      const iso = String(feat.id ?? '').padStart(3, '0');
      const meta = countryByIso.get(iso);
      const isTagged = meta && filteredSet.has(iso);
      const isSel = meta && selectedCountry && selectedCountry.country === meta.country;
      const isHov = meta && hoveredCountry && hoveredCountry.country === meta.country;

      ctx.beginPath();
      geoPath(feat);
      if (isTagged) {
        ctx.fillStyle = isSel ? '#454545' : isHov ? '#343434' : '#242424';
        ctx.fill();
        ctx.strokeStyle = isSel ? '#ffffff' : isHov ? '#d4d4d4' : '#525252';
        ctx.lineWidth = isSel ? 1.5 : isHov ? 1.1 : 0.7;
        ctx.stroke();
      } else {
        ctx.fillStyle = '#111111';
        ctx.fill();
        ctx.strokeStyle = '#242424';
        ctx.lineWidth = 0.45;
        ctx.stroke();
      }
    }

    // Interactive Colored Great-Circle Lines from Salem, Tamil Nadu
    if (atlas && showArcs) {
      const origin = atlas.meta.origin;
      const pulsePhase = (now * 0.00042) % 1;
      const activeFocus = selectedCountry || hoveredCountry;

      // Draw non-focused lines first, then focused line on top
      const sortedArcs = filtered.slice().sort((a, b) => {
        const fa = activeFocus && activeFocus.country === a.country ? 1 : 0;
        const fb = activeFocus && activeFocus.country === b.country ? 1 : 0;
        return fa - fb;
      });

      for (let i = 0; i < sortedArcs.length; i++) {
        const c = sortedArcs[i];
        if (c.fta_cat === 'hub') continue;
        const isSel = selectedCountry && selectedCountry.country === c.country;
        const isHov = hoveredCountry && hoveredCountry.country === c.country;
        const isFocused = isSel || isHov;
        const lineCol = routeColor(c);

        const line = { type: 'LineString', coordinates: [[origin.lon, origin.lat], [c.lon, c.lat]] };
        ctx.beginPath();
        geoPath(line);

        if (isFocused) {
          ctx.strokeStyle = lineCol;
          ctx.globalAlpha = 0.96;
          ctx.lineWidth = 2.4;
        } else if (activeFocus) {
          // Recede non-focused lines to quiet monochrome hairlines
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = 0.09;
          ctx.lineWidth = 0.75;
        } else {
          // At rest: clean interactive route-colored lines
          ctx.strokeStyle = lineCol;
          ctx.globalAlpha = 0.48;
          ctx.lineWidth = 1.15;
        }
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Animated pulse dot traveling along the interactive line
        if (!activeFocus || isFocused) {
          const t = (pulsePhase + i * 0.11) % 1;
          const [plon, plat] = c._interp(t);
          if (isVisiblePoint(plon, plat)) {
            const pp = projection([plon, plat]);
            if (pp) {
              ctx.beginPath();
              ctx.arc(pp[0], pp[1], isFocused ? 3.2 : 1.9, 0, Math.PI * 2);
              ctx.fillStyle = isFocused ? '#ffffff' : lineCol;
              ctx.fill();
            }
          }
        }
      }
    }

    // Minimalist Cartographic Markers & Crisp Typographic Labels
    screenPins = [];
    const orderedPins = filtered.slice().sort((a, b) => {
      const sa = (selectedCountry && selectedCountry.country === a.country ? 4 : 0) + (a.fta_cat === 'hub' ? 3 : 0) + (SMALL_HUBS.has(a.country) ? 2 : 0);
      const sb = (selectedCountry && selectedCountry.country === b.country ? 4 : 0) + (b.fta_cat === 'hub' ? 3 : 0) + (SMALL_HUBS.has(b.country) ? 2 : 0);
      return sa - sb;
    });

    const contactNarrowed = cachedContactNarrowed;
    const labelRects = [];

    for (const c of orderedPins) {
      if (!isVisiblePoint(c.lon, c.lat)) continue;
      const pt = projection([c.lon, c.lat]);
      if (!pt) continue;
      const [px, py] = pt;
      const isSel = selectedCountry && selectedCountry.country === c.country;
      const isHov = hoveredCountry && hoveredCountry.country === c.country;
      const isHub = c.fta_cat === 'hub';
      const isSmall = SMALL_HUBS.has(c.country);
      const matchCnt = contactNarrowed ? (cachedContactMatches.get(c.country) ?? c.stats.total) : c.stats.total;
      const pinR = isHub ? 5.2 : isSmall ? 4.4 : Math.max(3.0, Math.min(6.2, 2.5 + Math.sqrt(matchCnt || 1) * 0.65));
      const col = routeColor(c);

      screenPins.push({ c, x: px, y: py, r: Math.max(isSmall ? 14 : 11, pinR + 6) });

      // Crisp double-ring for small island/city-state hubs & active selection
      if (isSmall || isSel || isHov) {
        ctx.beginPath();
        ctx.arc(px, py, pinR + 4.2, 0, Math.PI * 2);
        ctx.strokeStyle = isSel ? '#ffffff' : col;
        ctx.lineWidth = isSel ? 1.5 : 1.1;
        ctx.stroke();
      }

      // Marker circle (black core, colored stroke on route, crisp white center)
      ctx.beginPath();
      ctx.arc(px, py, pinR + (isHov ? 1.5 : 0), 0, Math.PI * 2);
      ctx.fillStyle = isSel || isHub ? '#ffffff' : '#000000';
      ctx.fill();
      ctx.strokeStyle = isSel ? '#ffffff' : col;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      if (!isSel && !isHub) {
        ctx.beginPath();
        ctx.arc(px, py, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }

      const wantLabel = showLabels && (isHub || isSel || isHov || isSmall || zoomFactor >= 1.12 || c.stats.total >= 12);
      if (wantLabel) {
        const shortName = LABEL_SHORT[c.country] || c.country;
        const place = LABEL_PLACEMENT[c.country] || { align: 'left', dx: pinR + 7, dy: 0 };
        const fontSize = (isSel || isHub) ? 11.2 : 10.2;
        ctx.font = `${isSel || isHub || isSmall ? 700 : 500} ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        ctx.textBaseline = 'middle';
        const tw = ctx.measureText(shortName).width;
        const lx = place.align === 'right' ? px + place.dx - tw : px + place.dx;
        const ly = py + place.dy;
        const rx = lx - 3;
        const ry = ly - fontSize * 0.5 - 2;
        const rw = tw + 6;
        const rh = fontSize + 4;

        const overlaps = !isSel && !isHub && !isHov && labelRects.some(b =>
          rx < b.x + b.w && rx + rw > b.x && ry < b.y + b.h && ry + rh > b.y
        );
        if (!overlaps) {
          labelRects.push({ x: rx, y: ry, w: rw, h: rh });
          if (isSel || isHov) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(rx, ry, rw, rh);
            ctx.fillStyle = '#000000';
          } else {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
            ctx.fillRect(rx, ry, rw, rh);
            ctx.fillStyle = isHub ? '#ffffff' : isSmall ? '#e5e5e5' : '#b3b3b3';
          }
          ctx.textAlign = 'left';
          ctx.fillText(shortName, lx, ly);
        }
      }
    }

    const hud = document.getElementById('telemetryHud');
    if (hud) {
      const cLat = -rotation[1];
      const cLon = (((-rotation[0] + 180) % 360) + 360) % 360 - 180;
      const latTxt = `${Math.abs(cLat).toFixed(1)}° ${cLat >= 0 ? 'N' : 'S'}`;
      const lonTxt = `${Math.abs(cLon).toFixed(1)}° ${cLon >= 0 ? 'E' : 'W'}`;
      hud.textContent = `LAT ${latTxt} · LON ${lonTxt} · ${zoomFactor.toFixed(2)}× · Drag · Scroll · Space = spin`;
    }

    requestAnimationFrame(render);
  }

  // Hit testing
  function hitTest(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    let best = null;
    let bestD = Infinity;
    for (const p of screenPins) {
      const d = Math.hypot(x - p.x, y - p.y);
      if (d <= p.r && d < bestD) {
        best = p.c;
        bestD = d;
      }
    }
    if (best) return best;

    const inv = projection.invert([x, y]);
    if (!inv) return null;
    for (const feat of landFeatures) {
      const iso = String(feat.id ?? '').padStart(3, '0');
      const meta = countryByIso.get(iso);
      if (!meta) continue;
      if (d3.geoContains(feat, inv)) return meta;
    }
    return null;
  }

  // Pointer interactions
  canvas.addEventListener('pointerdown', e => {
    dragging = true;
    dragMoved = false;
    targetRotation = null;
    dragStart = [e.clientX, e.clientY];
    lastPtr = [e.clientX, e.clientY];
    vel = [0, 0];
    canvas.classList.add('dragging');
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', e => {
    if (dragging) {
      const dx = e.clientX - lastPtr[0];
      const dy = e.clientY - lastPtr[1];
      if (Math.hypot(e.clientX - dragStart[0], e.clientY - dragStart[1]) > 4) {
        dragMoved = true;
        autoSpin = false;
        document.getElementById('btnSpin').classList.remove('active');
      }
      const sens = 0.28 / zoomFactor;
      rotation[0] += dx * sens;
      rotation[1] = Math.max(-78, Math.min(78, rotation[1] - dy * sens));
      vel = [dx * sens * 0.65, -dy * sens * 0.65];
      lastPtr = [e.clientX, e.clientY];
      hideTooltip();
      return;
    }
    const hit = hitTest(e.clientX, e.clientY);
    hoveredCountry = hit;
    canvas.classList.toggle('hovering', !!hit);
    if (hit) showTooltip(hit, e.clientX, e.clientY);
    else hideTooltip();
  });

  canvas.addEventListener('pointerup', e => {
    if (!dragging) return;
    dragging = false;
    canvas.classList.remove('dragging');
    if (!dragMoved) {
      const hit = hitTest(e.clientX, e.clientY);
      if (hit) selectCountry(hit, true);
    }
  });

  canvas.addEventListener('pointerleave', hideTooltip);

  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    targetZoom = null;
    const delta = -Math.sign(e.deltaY) * 0.14;
    zoomFactor = Math.max(0.68, Math.min(3.4, zoomFactor + delta));
  }, { passive: false });

  // Tooltip
  const tooltip = document.getElementById('tooltip');
  function showTooltip(c, x, y) {
    const f = getFilters();
    const matchCnt = cachedContactMatches.get(c.country);
    const narrowed = (hasContactNarrowing(f) || Boolean(f.q)) && matchCnt !== undefined;
    const col = routeColor(c);
    tooltip.innerHTML = `
      <div class="tt-head">
        <span class="tag-dot" style="background:${col}"></span>
        <span class="tt-name">${esc(c.country)}</span>
        ${SMALL_HUBS.has(c.country) ? '<span class="tag">HUB</span>' : ''}
      </div>
      <div class="tt-row"><b>${esc(c.fta_label)}</b> &middot; ${esc(c.transit)}</div>
      <div class="tt-row"><b>${c.stats.total}</b> orgs${narrowed ? ` (<b>${matchCnt}</b> match)` : ''} &middot; <b>${c.stats.P0} P0</b> &middot; <b>${c.stats.emails}</b> emails</div>`;
    tooltip.style.left = `${Math.min(window.innerWidth - 270, x)}px`;
    tooltip.style.top = `${Math.min(window.innerHeight - 105, y)}px`;
    tooltip.classList.add('show');
  }
  function hideTooltip() { tooltip.classList.remove('show'); }

  // Select country & open inspector
  function selectCountry(c, fly = true, updateUrl = true) {
    selectedCountry = c;
    const f = getFilters();
    inspContactState = {
      q: '',
      tier: f.tier !== 'all' ? f.tier : 'all',
      orgType: f.orgType !== 'all' ? f.orgType : 'all',
      commercialOnly: false,
      hasEmail: f.hasEmail,
      hasPhone: f.hasPhone,
    };
    inspPlatformState = { q: '', category: 'all' };

    const isSmall = SMALL_HUBS.has(c.country);
    if (fly) flyTo(c.lon, c.lat, Math.max(isSmall ? 1.85 : 1.38, Math.min(2.2, zoomFactor)));
    const insp = document.getElementById('inspector');
    if (width < 1024) setFiltersCollapsed(true);
    insp.classList.add('open');
    insp.setAttribute('aria-hidden', 'false');
    if (updateUrl) setRoute('/' + slugify(c.country));
    renderQuickList();
    renderInspector();
    syncPanelBackdrop();
  }

  function renderInspector() {
    if (!selectedCountry) return;
    const c = selectedCountry;
    const allCs = contactsByCountry.get(c.country) || [];
    const allPs = platformsByCountry.get(c.country) || [];
    const col = routeColor(c);

    document.getElementById('inspBadges').innerHTML = `
      <span class="tag"><span class="tag-dot" style="background:${col}"></span>${esc(c.fta_label)}</span>
      <span class="tag">${esc(c.region)}</span>
      ${SMALL_HUBS.has(c.country) ? '<span class="tag">HUB</span>' : ''}`;
    document.getElementById('inspTitle').textContent = c.country;
    document.getElementById('inspSub').textContent = `${c.hub} · ${c.transit}`;
    document.getElementById('tabContacts').textContent = `Contacts (${allCs.length})`;
    document.getElementById('tabPlatforms').textContent = `Platforms (${allPs.length})`;
    const hasWits = atlas.heatmap && atlas.heatmap.countries.some(x => x.iso3 === c.iso3);
    document.getElementById('tabImports').textContent = hasWits ? `Imports ($${Math.round(c.stats.wits_world_m)}M)` : 'Imports & Margin';

    const body = document.getElementById('inspBody');
    const cFreight = (atlas.freight_lanes || []).filter(fl => fl.country_norm === c.country);
    const cBench = (atlas.price_benchmarks || []).filter(b => b.country === c.country);

    if (inspectorTab === 'play') {
      const isEU = c.region === 'EU Core & CH' || c.subregion === 'Europe (EU)';
      const frtSummary = cFreight.length
        ? cFreight.slice(0, 3).map(fl => `${fl.mode} ($${fl.indicative_rate_usd}, ${fl.transit_days}d)`).join(' · ')
        : '';
      body.innerHTML = `
        <div class="stat-ledger">
          <div class="stat-cell"><b>${c.stats.total}</b><span>Total Orgs</span></div>
          <div class="stat-cell"><b>${c.stats.P0}</b><span>P0 Tamil</span></div>
          <div class="stat-cell"><b>${c.stats.P1}</b><span>P1 S.Ind</span></div>
          <div class="stat-cell"><b>${c.stats.P3}</b><span>P3 Indian</span></div>
          <div class="stat-cell"><b>${c.stats.emails}</b><span>Emails</span></div>
          <div class="stat-cell"><b>${c.stats.phones}</b><span>Phones</span></div>
          <div class="stat-cell"><b>${c.stats.platforms}</b><span>Platforms</span></div>
          <div class="stat-cell"><b>${hasWits ? '$' + Math.round(c.stats.wits_world_m) + 'M' : c.stats.india_exp_m ? '$' + c.stats.india_exp_m.toFixed(1) + 'M' : esc(c._transit.badge || '-')}</b><span>${hasWits ? 'WITS Imp' : c.stats.india_exp_m ? 'IN Exp' : 'Transit'}</span></div>
        </div>
        <div class="alert-banner">
          <span class="alert-dot" style="background:${col}"></span>
          <div><strong>2026 Signal${c.subregion ? ' · ' + esc(c.subregion) : ''}:</strong> ${esc(c.alert)}</div>
        </div>
        <table class="spec-table">
          <tbody>
            <tr><th>Tariff / FTA</th><td>${esc(c.fta)}</td></tr>
            <tr><th>VAT / GST</th><td>${esc(c.vat)}</td></tr>
            <tr><th>De Minimis</th><td>${esc(c.deminimis)}</td></tr>
            <tr><th>Compliance</th><td>${esc(c.compliance)}</td></tr>
            <tr><th>Packaging / EPR</th><td>${esc(c.epr)}</td></tr>
            <tr><th>Ports &amp; Transit</th><td>${esc(c.ports)} &middot; <span class="mono">${esc(c.transit)}</span></td></tr>
            ${c.key_marketplaces ? `<tr><th>Key Channels</th><td>${esc(c.key_marketplaces)}</td></tr>` : ''}
            ${frtSummary ? `<tr><th>Freight Spots</th><td class="mono" style="font-size:11px">${esc(frtSummary)}</td></tr>` : ''}
            ${cBench.length ? `<tr><th>Retail Bench</th><td>${cBench.length} verified retail price points (${esc([...new Set(cBench.map(b => b.family_id))].slice(0, 5).join(', '))})</td></tr>` : ''}
          </tbody>
        </table>
        ${isEU ? `<div class="eu-banner">
          <span>Pan-European records also apply (+1 contact, +4 platforms).</span>
          <button type="button" class="btn-sm" id="inspJumpEU">View EU-Wide</button>
        </div>` : ''}
        <div class="action-bar">
          <button type="button" class="btn-sm btn-solid" id="inspJumpImports">${hasWits ? 'Imports &amp; Margin Calc &rarr;' : 'Margin &amp; Freight Calc &rarr;'}</button>
          <button type="button" class="btn-sm" id="inspJumpContacts">Contacts (${c.stats.total})</button>
          <button type="button" class="btn-sm" id="inspJumpPlatforms">Platforms (${c.stats.platforms})</button>
          <button type="button" class="btn-sm" id="inspOpenDossier">Full Dossier Notes</button>
        </div>`;

      document.getElementById('inspJumpImports').onclick = () => setInspectorTab('imports');
      document.getElementById('inspJumpContacts').onclick = () => setInspectorTab('contacts');
      document.getElementById('inspJumpPlatforms').onclick = () => setInspectorTab('platforms');
      document.getElementById('inspOpenDossier').onclick = () => openModal('dossiers', { key: c.dossier });
      const euBtn = document.getElementById('inspJumpEU');
      if (euBtn) euBtn.onclick = () => openModal('platforms', { country: 'EU-Wide' });
    } else if (inspectorTab === 'imports') {
      const hm = atlas.heatmap;
      const cells = hm ? atlas.families
        .map(f => ({ f, cell: hm.cells[`${f.family_id}__${c.iso3}`] }))
        .filter(x => x.cell)
        .sort((a, b) => b.cell.opp_score - a.cell.opp_score) : [];

      const cVendors = (atlas.vendor_flows || []).filter(vf => {
        const bc = String(vf.buyer_country || '').toLowerCase();
        const cn = c.country.toLowerCase();
        return bc === cn || bc.includes(cn) || (cn === 'united kingdom' && bc.includes('uk')) || (cn === 'netherlands' && bc.includes('nl'));
      });
      const extraBlocksHtml = `
        <div id="inspMarginMount"></div>
        ${cVendors.length ? `<div class="hm-section">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <div class="hm-section-lbl" style="margin:0">Named Importer BoLs &amp; Customs Rates (${cVendors.length})</div>
            <button type="button" class="btn-sm" id="inspAllVendors">All ${cVendors.length} &rarr;</button>
          </div>
          ${cVendors.slice(0, 5).map(vf => `<div class="vf-card">
            <div style="display:flex;justify-content:space-between;gap:6px;align-items:baseline">
              <b style="font-size:11.5px;color:#fff">${esc(vf.buyer_company)}</b>
              <span class="tag">${esc(vf.family_id)} · ${esc(vf.grade)}</span>
            </div>
            <div class="mono" style="font-size:10.5px;color:var(--ink-2);margin-top:2px">
              From: <b>${esc(vf.supplier_country || 'Undisclosed')}</b>
              ${vf.monthly_import_rate ? ` &middot; <span class="vf-chip-pos">${esc(vf.monthly_import_rate)}</span>` : vf.shipments_count ? ` &middot; ${esc(vf.shipments_count)} BoLs` : ''}
              ${vf.unit_price_usd ? ` &middot; <b>${esc(vf.unit_price_usd)}/u</b>` : ''}
            </div>
            <div style="font-size:10.5px;color:var(--muted);margin-top:2px">${esc(vf.insight)}</div>
          </div>`).join('')}
        </div>` : ''}
        ${cBench.length ? `<div class="hm-section">
          <div class="hm-section-lbl">Verified Country Retail Prices (${cBench.length} Listings)</div>
          <div class="bench-list">
            ${cBench.slice(0, 6).map(b => `<div class="bench-item">
              <div class="bench-item-top"><b>${esc(b.retailer_or_brand)}</b><span class="mono" style="color:#fff">$${b.per_unit_usd_num.toFixed(2)}/u (${esc(b.currency)} ${esc(b.retail_price_local)} / ${esc(b.pack_qty)})</span></div>
              <div style="font-size:11px;color:var(--muted)">${esc(b.product_title)} &middot; ${esc(b.notes)}</div>
            </div>`).join('')}
          </div>
        </div>` : ''}
        ${cFreight.length ? `<div class="hm-section">
          <div class="hm-section-lbl">India Origin Spot Freight Quotes (${cFreight.length} Lanes)</div>
          ${cFreight.map(fl => `<div style="display:flex;justify-content:space-between;gap:8px;font-size:11px;padding:4px 0;border-bottom:1px solid #181818">
            <span><b>${esc(fl.mode)}</b> &middot; ${esc(fl.origin_port)} &rarr; ${esc(fl.dest_port)} (${esc(fl.transit_days)}d)</span>
            <b class="mono" style="white-space:nowrap">$${esc(fl.indicative_rate_usd)}</b>
          </div>`).join('')}
        </div>` : ''}`;

      if (cells.length) {
        const maxW = Math.max(...cells.map(x => x.cell.world_m), 1);
        body.innerHTML = `
          <div class="insp-filter-box">
            <div class="insp-meta-bar">
              <span>WITS ${esc(cells[0].cell.year)} Imports (${cells.length} families)</span>
              <button type="button" class="btn-sm btn-solid" id="impOpenHm">Full 14&times;29 Heatmap</button>
            </div>
            <div style="font-size:11px;color:var(--muted)">Ranked by Profit &amp; Sales Opportunity Score. Shows who ${esc(c.country)} imports most from + live landed margin calculator.</div>
          </div>
          ${extraBlocksHtml}
          <div class="ledger-list">
            ${cells.map(({ f, cell }) => {
              const barPct = Math.max(4, Math.round((cell.world_m / maxW) * 100));
              const scoreCol = cell.opp_score >= 70 ? '#22c55e' : cell.opp_score >= 52 ? '#f59e0b' : '#ef4444';
              return `<div class="imp-card" data-hm-cell="${esc(f.family_id)}__${esc(c.iso3)}" style="cursor:pointer" title="Click to inspect Top 5 suppliers & SKUs in Heatmap">
                <div class="imp-top">
                  <b style="font-size:12px;color:#fff">${esc(f.family)}</b>
                  <span class="tag"><span class="tag-dot" style="background:${scoreCol}"></span>Score ${cell.opp_score}</span>
                </div>
                <div class="imp-bar-track"><div class="imp-bar-fill" style="width:${barPct}%;background:${scoreCol}"></div></div>
                <div class="mono" style="font-size:11px;color:#d4d4d4">
                  World: <b>$${cell.world_m.toFixed(1)}M</b> (<b>$${cell.world_mo_m.toFixed(2)}M/mo</b>) &middot; IN: <b>${cell.india_pct}%</b> &middot; Top: <b>${esc(cell.top1_country)} ${cell.top1_pct}%</b>
                </div>
                <div style="font-size:11px;color:var(--muted)">EXW ${esc(f.exw_range)} &middot; <span style="color:#fff">${esc(f.margin_tier)}</span></div>
              </div>`;
            }).join('')}
          </div>`;
        mountMarginCalculator(document.getElementById('inspMarginMount'), c, 0);
        const avBtn = document.getElementById('inspAllVendors');
        if (avBtn) avBtn.onclick = () => openModal('vendor_rates', { tab: 'vendors', country: c.country });
        document.getElementById('impOpenHm').onclick = () => openModal('heatmap', { iso3: c.iso3 });
        body.querySelectorAll('[data-hm-cell]').forEach(el => {
          el.onclick = () => openModal('heatmap', { cellKey: el.dataset.hmCell });
        });
      } else {
        const pf = hm && hm.india_partner_flows ? hm.india_partner_flows[c.country] : null;
        const sortedFams = atlas.families.slice().sort((a, b) => parseFloat(b.india_2025_exports_usdm || 0) - parseFloat(a.india_2025_exports_usdm || 0));
        body.innerHTML = `
          <div class="insp-filter-box">
            <div class="insp-meta-bar">
              <span>${pf ? `India 2025 Exports to ${esc(c.country)}: $${pf.total_m.toFixed(2)}M` : 'Global WITS 2025 Benchmark'}</span>
              <button type="button" class="btn-sm btn-solid" id="impOpenHm">14&times;29 Heatmap</button>
            </div>
            <div style="font-size:11px;color:var(--muted)">${pf
              ? `Exact WITS 2025 India export flows into ${esc(c.country)} across RUDHO HS families (${esc(c.fta_label)}), plus landed margin calculator:`
              : `Below is India's verified 2025 export &amp; landed profit benchmark for ${esc(c.country)} (${esc(c.fta_label)}):`}</div>
          </div>
          ${extraBlocksHtml}
          ${pf && pf.top_families.length ? `<div class="hm-section">
            <div class="hm-section-lbl">Top RUDHO Categories Imported from India (WITS 2025)</div>
            ${pf.top_families.map(tf => `<div style="display:flex;justify-content:space-between;font-size:11.5px;padding:4px 0;border-bottom:1px solid #181818">
              <span>${esc(tf.family)}</span>
              <b class="mono">$${tf.value_m.toFixed(2)}M</b>
            </div>`).join('')}
          </div>` : ''}
          <div class="ledger-list">
            ${sortedFams.map(f => `<div class="imp-card">
              <div class="imp-top">
                <b style="font-size:12px;color:#fff">${esc(f.family)}</b>
                <span class="tag">${esc(f.verdict)}</span>
              </div>
              <div class="mono" style="font-size:11px;color:#d4d4d4">India Global 2025: <b>$${esc(f.india_2025_exports_usdm)}M</b> (${esc(f.india_yoy_pct)}% YoY) &middot; EXW ${esc(f.exw_range)}</div>
              <div style="font-size:11px;color:var(--muted)">${esc(f.margin_tier)} &middot; ${esc(f.margin_note)}</div>
            </div>`).join('')}
          </div>`;
        mountMarginCalculator(document.getElementById('inspMarginMount'), c, 0);
        const avBtn2 = document.getElementById('inspAllVendors');
        if (avBtn2) avBtn2.onclick = () => openModal('vendor_rates', { tab: 'vendors', country: c.country });
        document.getElementById('impOpenHm').onclick = () => openModal('heatmap');
      }
    } else if (inspectorTab === 'contacts') {
      const orgTypes = [...new Set(allCs.map(o => o.org_type).filter(Boolean))].sort();
      const s = inspContactState;
      const tierCounts = { all: allCs.length, P0: 0, P1: 0, P3: 0, none: 0 };
      allCs.forEach(o => { tierCounts[o.priority_tier] = (tierCounts[o.priority_tier] || 0) + 1; });

      body.innerHTML = `
        <div class="insp-filter-box">
          <div class="search-wrap">
            <svg class="search-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
            <input type="search" id="icQ" value="${esc(s.q)}" placeholder="Search org, city, email, phone, basis...">
          </div>
          <div class="pill-row">
            ${['all', 'P0', 'P1', 'P3', 'none'].map(t => `<button type="button" class="btn-sm ${s.tier === t ? 'btn-solid' : ''}" data-ic-tier="${t}">${t === 'all' ? 'All' : (t === 'none' ? 'Main' : t)} (${tierCounts[t] || 0})</button>`).join('')}
          </div>
          <div class="insp-filter-row">
            <select id="icOrgType" aria-label="Filter contacts by organization type">
              <option value="all">All Types</option>
              ${orgTypes.map(ot => `<option value="${esc(ot)}" ${s.orgType === ot ? 'selected' : ''}>${esc(humanize(ot))}</option>`).join('')}
            </select>
            <label class="toggle-chip"><input type="checkbox" id="icComm" ${s.commercialOnly ? 'checked' : ''}><span>Buyers</span></label>
            <label class="toggle-chip"><input type="checkbox" id="icEmail" ${s.hasEmail ? 'checked' : ''}><span>Email</span></label>
            <label class="toggle-chip"><input type="checkbox" id="icPhone" ${s.hasPhone ? 'checked' : ''}><span>Phone</span></label>
          </div>
          <div class="insp-meta-bar">
            <span id="icCount"></span>
            <button type="button" class="btn-sm" id="icClear">Clear</button>
          </div>
        </div>
        <div class="ledger-list" id="icList"></div>`;

      let filteredRows = [];
      const paint = () => {
        const q = s.q.trim().toLowerCase();
        filteredRows = allCs.filter(o => {
          if (s.tier !== 'all' && o.priority_tier !== s.tier) return false;
          if (s.orgType !== 'all' && o.org_type !== s.orgType) return false;
          if (s.commercialOnly && !COMMERCIAL_ORG_TYPES.has(o.org_type)) return false;
          if (s.hasEmail && !o.email) return false;
          if (s.hasPhone && !o.phone) return false;
          if (q && !o._search.includes(q)) return false;
          return true;
        });
        document.getElementById('icCount').textContent = `${filteredRows.length} / ${allCs.length}`;
        document.getElementById('icClear').disabled = !(q || s.tier !== 'all' || s.orgType !== 'all' || s.commercialOnly || s.hasEmail || s.hasPhone);

        const listEl = document.getElementById('icList');
        listEl.innerHTML = filteredRows.map(o => {
          const w = safeUrl(o.website);
          const ds = safeUrl(o.direct_source_url);
          const cp = safeUrl(o.contact_page_url);
          return `<div class="org-row">
            <div class="org-top">
              <div>
                <div class="org-name">${esc(o.org_name)}</div>
                <div class="org-meta">${esc(humanize(o.org_type))}${o.city ? ' &middot; ' + esc(o.city) : ''}</div>
              </div>
              <div class="org-badges">
                <span class="tag ${gradeTagClass(o.grade)}">${esc(o.grade || '?')}</span>
                <span class="tag ${tierTagClass(o.priority_tier)}">${esc(o.priority_tier === 'none' ? 'Main' : o.priority_tier)}</span>
              </div>
            </div>
            ${(o.email || o.phone) ? `<div class="org-contact">
              ${o.email ? `<div class="contact-line"><a href="mailto:${esc(o.email)}">${esc(o.email)}</a>${copyMiniBtn(o.email, 'copy')}</div>` : ''}
              ${o.phone ? `<div class="contact-line"><a href="tel:${esc(o.phone.replace(/[^+\d]/g, ''))}">${esc(o.phone)}</a>${copyMiniBtn(o.phone, 'copy')}</div>` : ''}
            </div>` : ''}
            <div class="org-basis">${esc(o.community_basis)}</div>
            ${o.notes ? `<div class="org-notes">${esc(o.notes)}</div>` : ''}
            <div class="org-links">
              ${w ? `<a href="${esc(w)}" target="_blank" rel="noopener noreferrer">Website</a>` : ''}
              ${cp ? `<a href="${esc(cp)}" target="_blank" rel="noopener noreferrer">Contact Page</a>` : ''}
              ${ds ? `<a href="${esc(ds)}" target="_blank" rel="noopener noreferrer">Source</a>` : ''}
            </div>
          </div>`;
        }).join('') || '<div class="empty-cell">No contacts match these filters.</div>';

        listEl.querySelectorAll('[data-copy]').forEach(b => { b.onclick = () => copyText(b.dataset.copy, b); });
      };

      document.getElementById('icQ').oninput = e => { s.q = e.target.value; paint(); };
      document.getElementById('icOrgType').onchange = e => { s.orgType = e.target.value; paint(); };
      document.getElementById('icComm').onchange = e => { s.commercialOnly = e.target.checked; paint(); };
      document.getElementById('icEmail').onchange = e => { s.hasEmail = e.target.checked; paint(); };
      document.getElementById('icPhone').onchange = e => { s.hasPhone = e.target.checked; paint(); };
      body.querySelectorAll('[data-ic-tier]').forEach(b => { b.onclick = () => { s.tier = b.dataset.icTier; renderInspector(); }; });
      document.getElementById('icClear').onclick = () => { inspContactState = { q: '', tier: 'all', orgType: 'all', commercialOnly: false, hasEmail: false, hasPhone: false }; renderInspector(); };
      paint();
    } else {
      const catCounts = {};
      allPs.forEach(p => { catCounts[p.category] = (catCounts[p.category] || 0) + 1; });
      const cats = Object.keys(catCounts).sort();
      const s = inspPlatformState;

      body.innerHTML = `
        <div class="insp-filter-box">
          <div class="search-wrap">
            <svg class="search-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
            <input type="search" id="ipQ" value="${esc(s.q)}" placeholder="Search platform, description, notes...">
          </div>
          <div class="pill-row">
            <button type="button" class="btn-sm ${s.category === 'all' ? 'btn-solid' : ''}" data-ip-cat="all">All (${allPs.length})</button>
            ${cats.map(cat => `<button type="button" class="btn-sm ${s.category === cat ? 'btn-solid' : ''}" data-ip-cat="${esc(cat)}">${esc(humanize(cat))} (${catCounts[cat]})</button>`).join('')}
          </div>
          <div class="insp-meta-bar">
            <span id="ipCount"></span>
            <button type="button" class="btn-sm" id="ipClear">Clear</button>
          </div>
        </div>
        <div class="ledger-list" id="ipList"></div>`;

      let filteredRows = [];
      const paint = () => {
        const q = s.q.trim().toLowerCase();
        filteredRows = allPs.filter(p => (s.category === 'all' || p.category === s.category) && (!q || p._search.includes(q)));
        document.getElementById('ipCount').textContent = `${filteredRows.length} / ${allPs.length}`;
        document.getElementById('ipClear').disabled = !(q || s.category !== 'all');
        const listEl = document.getElementById('ipList');
        listEl.innerHTML = filteredRows.map(p => {
          const u = safeUrl(p.url);
          const src = safeUrl(p.source_url);
          return `<div class="org-row">
            <div class="org-top">
              <div class="org-name">${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a>` : esc(p.name)}</div>
              <div class="org-badges">
                <span class="tag ${gradeTagClass(p.grade)}">${esc(p.grade || '?')}</span>
                <span class="tag">${esc(humanize(p.category))}</span>
              </div>
            </div>
            <div class="org-basis">${esc(p.what_it_is)}</div>
            ${p.notes ? `<div class="org-notes">${esc(p.notes)}</div>` : ''}
            <div class="org-links">
              ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Open Site</a>${copyMiniBtn(u, 'copy url')}` : ''}
              ${src && src !== u ? `<a href="${esc(src)}" target="_blank" rel="noopener noreferrer">Source</a>` : ''}
            </div>
          </div>`;
        }).join('') || '<div class="empty-cell">No platforms match these filters.</div>';
        listEl.querySelectorAll('[data-copy]').forEach(b => { b.onclick = () => copyText(b.dataset.copy, b); });
      };

      document.getElementById('ipQ').oninput = e => { s.q = e.target.value; paint(); };
      body.querySelectorAll('[data-ip-cat]').forEach(b => { b.onclick = () => { s.category = b.dataset.ipCat; renderInspector(); }; });
      document.getElementById('ipClear').onclick = () => { inspPlatformState = { q: '', category: 'all' }; renderInspector(); };
      paint();
    }
  }

  function setInspectorTab(tab) {
    inspectorTab = tab;
    document.querySelectorAll('.it-btn').forEach(b => b.classList.toggle('active', b.dataset.itab === tab));
    renderInspector();
  }
  document.querySelectorAll('.it-btn').forEach(b => { b.onclick = () => setInspectorTab(b.dataset.itab); });
  document.getElementById('closeInspector').onclick = () => closeInspector(true);

  function closeInspector(updateUrl = true) {
    const insp = document.getElementById('inspector');
    insp.classList.remove('open');
    insp.setAttribute('aria-hidden', 'true');
    selectedCountry = null;
    if (updateUrl && !activeModalKind) {
      const reg = document.getElementById('fRegion').value;
      const regPath = {
        'North America': '/america',
        'Anglosphere': '/anglosphere',
        'EU Core & CH': '/europe',
        'Gulf & Indian Ocean': '/gulf',
        'APAC & Africa': '/apac',
        'Emerging 14': '/emerging',
        'Origin Hub': '/india',
      }[reg] || '/atlas';
      setRoute(regPath);
    }
    renderQuickList();
    syncPanelBackdrop();
  }

  // Quick list inside left panel
  function renderQuickList() {
    const f = getFilters();
    const narrowed = hasContactNarrowing(f) || Boolean(f.q);
    const list = cachedFilteredCountries.slice().sort((a, b) => {
      if (f.focus === 'fast_transit') return (a._transit.min - b._transit.min) || (b.stats.P0 - a.stats.P0);
      if (f.focus === 'active_fta') return (b.stats.P0 - a.stats.P0) || (a._transit.min - b._transit.min);
      return (b.stats.P0 - a.stats.P0) || (b.stats.total - a.stats.total);
    });
    const exportMarkets = list.filter(c => c.fta_cat !== 'hub').length;
    document.getElementById('filterCountPill').textContent = list.length;
    document.getElementById('filterStatus').textContent = narrowed
      ? `${exportMarkets} mkts / ${cachedTotalMatchingContacts} match`
      : `${exportMarkets} mkts + hub / ${cachedTotalMatchingContacts}`;

    const el = document.getElementById('quickList');
    const qGlobalContactHits = f.q ? (contactsByCountry.get('EU-Wide') || []).filter(o => o._search.includes(f.q)).length : 0;
    const qGlobalPlatformHits = f.q ? [...(platformsByCountry.get('EU-Wide') || []), ...(platformsByCountry.get('Global') || [])].filter(p => p._search.includes(f.q)).length : 0;
    const extraBanner = (qGlobalContactHits || qGlobalPlatformHits)
      ? `<div class="eu-banner" style="flex-direction:column;align-items:flex-start;gap:5px">
          <span>Also matches non-pinned records (${qGlobalContactHits} EU-Wide contacts, ${qGlobalPlatformHits} EU-Wide/Global platforms).</span>
          <div style="display:flex;gap:4px">
            ${qGlobalContactHits ? '<button type="button" class="btn-sm" id="qlJumpDir">Open Directory</button>' : ''}
            ${qGlobalPlatformHits ? '<button type="button" class="btn-sm" id="qlJumpPlat">Open Platforms</button>' : ''}
          </div>
        </div>`
      : '';

    el.innerHTML = (list.map(c => {
      const isAct = selectedCountry && selectedCountry.country === c.country;
      const isSmall = SMALL_HUBS.has(c.country);
      const isHub = c.fta_cat === 'hub';
      const matchCnt = cachedContactMatches.get(c.country) ?? c.stats.total;
      const meta = narrowed ? `${matchCnt}/${c.stats.total}` : `${c.stats.total} · ${c.stats.P0} P0`;
      return `<button type="button" class="quick-item ${isAct ? 'active' : ''}" data-c="${esc(c.country)}">
        <span class="qi-left">
          <span class="qi-line" style="background:${routeColor(c)}"></span>
          <span class="qi-name">${esc(c.country)}</span>
          ${isSmall ? '<span class="qi-tag">HUB</span>' : isHub ? '<span class="qi-tag">HQ</span>' : ''}
        </span>
        <span class="qi-right">
          <span class="qi-transit">${esc(c._transit.badge)}</span>
          <span class="qi-meta">${esc(meta)}</span>
        </span>
      </button>`;
    }).join('') || '<div class="empty-cell">No locations match filters.</div>') + extraBanner;

    const jd = document.getElementById('qlJumpDir');
    if (jd) jd.onclick = () => openModal('directory', { country: 'EU-Wide', q: f.q });
    const jp = document.getElementById('qlJumpPlat');
    if (jp) jp.onclick = () => openModal('platforms', { q: f.q });

    el.querySelectorAll('.quick-item').forEach(btn => {
      btn.onclick = () => {
        const meta = countryByName.get(btn.dataset.c);
        if (meta) selectCountry(meta, true);
      };
    });
  }

  // Modals
  const backdrop = document.getElementById('modalBackdrop');
  const modalTitle = document.getElementById('modalTitle');
  const modalSub = document.getElementById('modalSub');
  const modalBody = document.getElementById('modalBody');

  function slugify(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  function setRoute(path, replace = false) {
    const clean = path.startsWith('/') ? path : '/' + path;
    const hud = document.getElementById('routeReadout');
    if (hud) hud.textContent = clean;
    if (window.location.pathname !== clean) {
      try {
        window.history[replace ? 'replaceState' : 'pushState']({ path: clean }, '', clean);
      } catch (_) {}
    }
  }

  function setActiveDock(kind) {
    activeModalKind = kind;
    const navTarget = kind || 'atlas';
    document.querySelectorAll('#mainNav .nav-btn').forEach(b => b.classList.toggle('active', b.dataset.nav === navTarget));
  }
  function closeModal(updateUrl = true) {
    backdrop.classList.remove('open');
    setActiveDock(null);
    if (updateUrl) {
      if (selectedCountry) setRoute('/' + slugify(selectedCountry.country));
      else {
        const reg = document.getElementById('fRegion').value;
        const regPath = {
          'North America': '/america',
          'Anglosphere': '/anglosphere',
          'EU Core & CH': '/europe',
          'Gulf & Indian Ocean': '/gulf',
          'APAC & Africa': '/apac',
          'Emerging 14': '/emerging',
          'Origin Hub': '/india',
        }[reg] || '/atlas';
        setRoute(regPath);
      }
    }
    syncPanelBackdrop();
  }
  document.getElementById('closeModal').onclick = () => closeModal(true);
  backdrop.addEventListener('click', e => { if (e.target === backdrop) closeModal(true); });

  const MODAL_ROUTE_MAP = {
    overview: '/overview',
    heatmap: '/heatmap',
    vendor_rates: '/imports',
    families: '/products',
    directory: '/buyers',
    platforms: '/platforms',
    calendar: '/calendar',
    sources: '/sources',
    dossiers: '/dossiers',
    audit: '/audit',
    decision: '/decision',
    methodology: '/methodology',
    watchlist: '/watchlist',
    shortlist: '/shortlist',
    brief: '/brief',
    ask: '/ask',
  };

  async function openModal(kind, opts = {}, updateUrl = true) {
    if (!atlas) return;
    backdrop.classList.add('open');
    setActiveDock(kind);
    syncPanelBackdrop();
    if (updateUrl && MODAL_ROUTE_MAP[kind]) setRoute(MODAL_ROUTE_MAP[kind]);

    if (kind === 'overview') renderOverviewModal();
    else if (kind === 'heatmap') renderHeatmapModal(opts);
    else if (kind === 'vendor_rates') renderVendorRatesModal(opts);
    else if (kind === 'directory') renderDirectoryModal(opts);
    else if (kind === 'platforms') renderPlatformsModal(opts);
    else if (kind === 'families') renderFamiliesModal(opts);
    else if (kind === 'calendar') renderCalendarModal(opts);
    else if (kind === 'sources') await renderSourcesModal(opts);
    else if (kind === 'dossiers') await renderDossiersModal(opts);
    else if (kind === 'audit') renderAuditModal();
    else if (kind === 'decision') renderDecisionModal(opts);
    else if (kind === 'methodology') renderMethodologyModal(opts);
    else if (kind === 'tools') renderToolsModal(opts);
    else if (kind === 'watchlist') { closeModal(false); window.RudhoWorkflow && window.RudhoWorkflow.openWatchlist(opts); }
    else if (kind === 'shortlist') { closeModal(false); window.RudhoWorkflow && window.RudhoWorkflow.openBuyerShortlist(Object.assign({ country: selectedCountry ? selectedCountry.country : 'all', commercialOnly: true }, opts)); }
    else if (kind === 'brief') { closeModal(false); window.RudhoWorkflow && window.RudhoWorkflow.openBriefBuilder(Object.assign({ country: selectedCountry ? selectedCountry.country : (atlas.countries[0] && atlas.countries[0].country), familyId: (atlas.families[0] && atlas.families[0].family_id) || '' }, opts)); }
    else if (kind === 'ask') { closeModal(false); window.RudhoWorkflow && window.RudhoWorkflow.openAskAtlas(opts); }
  }

  function renderOverviewModal() {
    const fams = atlas.families || [];
    const vendors = atlas.vendor_flows || [];
    const fobs = atlas.fob_benchmarks || [];
    const events = atlas.events || [];
    const contacts = atlas.contacts || [];
    const s = atlas.meta.summary || {};
    const hm = atlas.heatmap;
    const famMap = new Map(fams.map(f => [f.family_id, f]));
    const countryMetaByIso3 = new Map(atlas.countries.map(c => [c.iso3, c]));

    const total29Mo = fams.reduce((acc, f) => acc + Number(f.top29_world_monthly_m || 0), 0);
    const commBuyers = contacts.filter(o => COMMERCIAL_ORG_TYPES.has(o.org_type));
    const commWithEmail = commBuyers.filter(o => o.email).length;

    const topCorridors = hm ? Object.values(hm.cells)
      .filter(c => {
        const cm = countryMetaByIso3.get(c.iso3);
        return cm && cm.fta_cat === 'fta' && c.comp_level !== 'High';
      })
      .sort((a, b) => (b.low_comp_score - a.low_comp_score) || (b.world_m - a.world_m))
      .slice(0, 7) : [];

    const readyBuyers = commBuyers
      .filter(o => {
        const cm = countryByName.get(o.country);
        return o.email && cm && (cm.fta_cat === 'fta' || o.priority_tier === 'P0');
      })
      .sort((a, b) => {
        const rankT = { P0: 0, P1: 1, P3: 2, none: 3 };
        return (rankT[a.priority_tier] ?? 9) - (rankT[b.priority_tier] ?? 9) || (a.grade || 'Z').localeCompare(b.grade || 'Z');
      })
      .slice(0, 7);

    const upcomingEvents = events
      .filter(e => e.sort_date >= '2026-12-19')
      .slice(0, 7);

    modalTitle.textContent = 'Executive Market Intelligence Overview';
    modalSub.textContent = `RUDHO Sustainable Living (Salem, TN) · Private V4 Atlas · ${s.sources_combined_unique || 1616} verified URLs across ${s.sources_unique_domains || 1058} domains · Bot-protected`;

    modalBody.innerHTML = `<div class="ov-scroll">
      <div class="ov-kpi-grid">
        <div class="ov-kpi"><b>${atlas.countries.length}</b><span>Tracked Markets &amp; HQ</span></div>
        <div class="ov-kpi"><b>$${(total29Mo / 1000).toFixed(2)}B/mo</b><span>29-Mkt Import Pool</span></div>
        <div class="ov-kpi"><b>${commWithEmail}/${commBuyers.length}</b><span>Buyers w/ Email (${Math.round(commWithEmail/Math.max(1,commBuyers.length)*100)}%)</span></div>
        <div class="ov-kpi"><b>${vendors.length}</b><span>Named Vendors (0 masked)</span></div>
        <div class="ov-kpi"><b>${events.length}</b><span>2027 Shows &amp; Deadlines</span></div>
        <div class="ov-kpi"><b>${s.sources_combined_unique || 1616}</b><span>Verified Sources</span></div>
      </div>

      <div class="ov-alert-grid">
        <div class="ov-alert-box is-green"><b>0% FTA Launch Core</b><div style="color:var(--muted);margin-top:3px">UK CETA (15 Jul 2026), AU ECTA (100% 0%), NZ FTA (20 Oct 2026), UAE CEPA, CH/NO TEPA, KR CEPA.</div></div>
        <div class="ov-alert-box is-red"><b>US Copper Block (50%+)</b><div style="color:var(--muted);margin-top:3px">Sec. 232 50% full-value duty on HS 7418/7419 since 6 Apr 2026. Pitch bamboo tongue cleaner ($0.68 EXW) to US instead.</div></div>
        <div class="ov-alert-box"><b>EU De Minimis &amp; GPSR</b><div style="color:var(--muted);margin-top:3px">€150 exemption abolished 1 Jul 2026 (€3/item). Ship B2B consolidated containers via Rotterdam / Hamburg / Antwerp.</div></div>
        <div class="ov-alert-box"><b>2027 Event &amp; Cost Catch</b><div style="color:var(--muted);margin-top:3px">Naturally Good Expo AU discontinued — pivot to Life Instyle. Re-cost $2.61 EXW hand towel vs $1.70 bill benchmark.</div></div>
      </div>

      <div class="ov-grid-2">
        <div class="ov-panel">
          <div class="ov-panel-head">
            <h3>Top 0%-FTA Low-Competition Launch Corridors</h3>
            <button type="button" class="btn-sm btn-solid" id="ovGoHm">Open Heatmap &rarr;</button>
          </div>
          ${topCorridors.map(c => {
            const cm = countryMetaByIso3.get(c.iso3);
            const fm = famMap.get(c.family_id);
            return `<div class="ov-row">
              <div><b>${esc(cm.country)} &times; ${esc(fm.family.split('(')[0].trim())}</b><div class="mono" style="font-size:10.5px;color:var(--muted)">$${c.world_mo_m.toFixed(2)}M/mo &middot; Top1: ${esc(c.top1_country)} ${c.top1_pct}% (HHI ${c.hhi})</div></div>
              <div style="text-align:right;white-space:nowrap"><span class="tag"><span class="tag-dot" style="background:#22c55e"></span>LC ${c.low_comp_score}</span></div>
            </div>`;
          }).join('')}
        </div>

        <div class="ov-panel">
          <div class="ov-panel-head">
            <h3>Priority Ready-to-Email Commercial Buyers</h3>
            <button type="button" class="btn-sm btn-solid" id="ovGoBuyers">All ${commBuyers.length} Buyers &rarr;</button>
          </div>
          ${readyBuyers.map(o => `<div class="ov-row">
            <div style="min-width:0"><b>${esc(o.org_name)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(o.country)} &middot; ${esc(humanize(o.org_type))} &middot; <span class="mono">${esc(o.email)}</span></div></div>
            <div style="display:flex;gap:5px;align-items:center;flex-shrink:0"><span class="tag ${tierTagClass(o.priority_tier)}">${esc(o.priority_tier === 'none' ? 'Main' : o.priority_tier)}</span>${copyMiniBtn(o.email, 'copy')}</div>
          </div>`).join('')}
        </div>
      </div>

      <div class="ov-grid-2">
        <div class="ov-panel">
          <div class="ov-panel-head">
            <h3>Next Upcoming 2027 Trade Shows &amp; Deadlines</h3>
            <button type="button" class="btn-sm btn-solid" id="ovGoCal">Full Calendar (${events.length}) &rarr;</button>
          </div>
          ${upcomingEvents.map(ev => `<div class="ov-row">
            <div style="min-width:0"><b>${esc(ev.title)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(ev.date_label)} &middot; ${esc(ev.market)} &middot; ${esc(ev.city_or_scope)}</div></div>
            <span class="tag">${ev.kind === 'trade_show' ? 'SHOW' : 'RULE'}</span>
          </div>`).join('')}
        </div>

        <div class="ov-panel">
          <div class="ov-panel-head">
            <h3>Intelligence Suite &amp; Data Provenance</h3>
            <button type="button" class="btn-sm" id="ovGoDossiers">Read 8 Dossiers &rarr;</button>
          </div>
          <div class="ov-row"><div><b>169 Named Vendors + 25 FOB Corridors</b><div style="font-size:10.5px;color:var(--muted)">Zero masked/placeholder buyers; port-level shipping bills separated cleanly.</div></div><button type="button" class="btn-sm btn-solid" id="ovGoVendors">Open &rarr;</button></div>
          <div class="ov-row"><div><b>74 Retail Prices &amp; 44 Freight Lanes</b><div style="font-size:10.5px;color:var(--muted)">Country retail-to-EXW headroom &amp; Dec 2026 ocean/air spot quotes.</div></div><button type="button" class="btn-sm btn-solid" id="ovGoProducts">Open &rarr;</button></div>
          <div class="ov-row"><div><b>256 Marketplaces, Chains &amp; Directories</b><div style="font-size:10.5px;color:var(--muted)">Direct intake portals (Faire, RangeMe, Product Guru, BioFach, etc.).</div></div><button type="button" class="btn-sm" id="ovGoPlat">Open &rarr;</button></div>
          <div class="ov-row"><div><b>Bot &amp; Indexer Lockdown Active</b><div style="font-size:10.5px;color:var(--muted)">Strict robots.txt, X-Robots-Tag, CSP, Edge 403 UA firewall, zero bulk export.</div></div><button type="button" class="btn-sm" id="ovGoAudit">Audit &rarr;</button></div>
        </div>
      </div>
    </div>`;

    document.getElementById('ovGoHm').onclick = () => openModal('heatmap');
    document.getElementById('ovGoBuyers').onclick = () => openModal('directory', { commercialOnly: true, hasEmail: true });
    document.getElementById('ovGoCal').onclick = () => openModal('calendar');
    document.getElementById('ovGoDossiers').onclick = () => openModal('dossiers');
    document.getElementById('ovGoVendors').onclick = () => openModal('vendor_rates');
    document.getElementById('ovGoProducts').onclick = () => openModal('families');
    document.getElementById('ovGoPlat').onclick = () => openModal('platforms');
    document.getElementById('ovGoAudit').onclick = () => openModal('audit');
    modalBody.querySelectorAll('[data-copy]').forEach(b => { b.onclick = () => copyText(b.dataset.copy, b); });
  }

  function renderCalendarModal() {
    const events = atlas.events || [];
    const markets = [...new Set(events.map(e => e.market).filter(Boolean))].sort();
    const showCnt = events.filter(e => e.kind === 'trade_show').length;
    const ruleCnt = events.filter(e => e.kind === 'regulatory_deadline').length;
    modalTitle.textContent = `2026–2027 Trade Shows & Regulatory Calendar (${events.length})`;
    modalSub.textContent = `${showCnt} verified global trade fairs + ${ruleCnt} Grade-A tariff, EPR & compliance deadlines`;

    let kindF = 'ALL';
    let mktF = '';
    let q = '';

    modalBody.innerHTML = `
      <div class="m-toolbar">
        <div class="pill-row" id="calKindPills">
          <button type="button" class="btn-sm btn-solid" data-ck="ALL">All (${events.length})</button>
          <button type="button" class="btn-sm" data-ck="trade_show">Trade Shows (${showCnt})</button>
          <button type="button" class="btn-sm" data-ck="regulatory_deadline">Compliance Deadlines (${ruleCnt})</button>
        </div>
        <div class="search-wrap">
          <svg class="search-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          <input type="search" id="calQ" placeholder="Search event, regulation, city, SKU, action...">
        </div>
        <select id="calMkt">
          <option value="">All Markets (${markets.length})</option>
          ${markets.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join('')}
        </select>
      </div>
      <div class="m-status-row"><span id="calStatus"></span><button type="button" class="btn-sm" id="calClear">Clear</button></div>
      <div class="data-table-wrap"><table>
        <thead><tr><th>Date</th><th>Type</th><th>Market</th><th>Event / Compliance Milestone</th><th>Venue / Scope</th><th>Impact SKUs</th><th>Exporter Action &amp; Official Link</th></tr></thead>
        <tbody id="calBody"></tbody>
      </table></div>`;

    const paint = () => {
      const ql = q.trim().toLowerCase();
      const rows = events.filter(e =>
        (kindF === 'ALL' || e.kind === kindF) &&
        (!mktF || e.market === mktF) &&
        (!ql || e._search.includes(ql))
      );
      document.getElementById('calStatus').textContent = `${rows.length} / ${events.length} Grade-A verified calendar items`;
      document.getElementById('calClear').disabled = !(ql || mktF || kindF !== 'ALL');
      document.getElementById('calBody').innerHTML = rows.map(e => {
        const u = safeUrl(e.official_url);
        const dotCol = e.kind === 'trade_show' ? '#38bdf8' : '#f59e0b';
        return `<tr>
          <td class="mono" style="white-space:nowrap"><b>${esc(e.date_label)}</b></td>
          <td style="white-space:nowrap"><span class="tag"><span class="tag-dot" style="background:${dotCol}"></span>${e.kind === 'trade_show' ? 'SHOW' : 'RULE'}</span></td>
          <td style="white-space:nowrap">${esc(e.market)}</td>
          <td><b>${esc(e.title)}</b></td>
          <td style="font-size:11px;color:var(--muted)">${esc(e.city_or_scope)}</td>
          <td style="font-size:11px;max-width:190px">${esc(e.impact_skus)}</td>
          <td style="font-size:11px;max-width:290px"><div>${esc(e.action_required)}</div>${u ? `<div style="margin-top:3px"><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Official Source</a> ${copyMiniBtn(u, 'copy')}</div>` : ''}</td>
        </tr>`;
      }).join('') || '<tr><td colspan="7" class="empty-cell">No events match filters.</td></tr>';
      document.getElementById('calBody').querySelectorAll('[data-copy]').forEach(b => { b.onclick = () => copyText(b.dataset.copy, b); });
    };

    document.querySelectorAll('#calKindPills [data-ck]').forEach(b => {
      b.onclick = () => {
        kindF = b.dataset.ck;
        document.querySelectorAll('#calKindPills [data-ck]').forEach(x => x.classList.toggle('btn-solid', x.dataset.ck === kindF));
        paint();
      };
    });
    document.getElementById('calQ').oninput = e => { q = e.target.value; paint(); };
    document.getElementById('calMkt').onchange = e => { mktF = e.target.value; paint(); };
    document.getElementById('calClear').onclick = () => {
      q = ''; mktF = ''; kindF = 'ALL';
      document.getElementById('calQ').value = '';
      document.getElementById('calMkt').value = '';
      document.querySelectorAll('#calKindPills [data-ck]').forEach(x => x.classList.toggle('btn-solid', x.dataset.ck === 'ALL'));
      paint();
    };
    paint();
  }

  function renderVendorRatesModal(opts = {}) {
    const fams = atlas.families || [];
    const vendors = atlas.vendor_flows || [];
    const fobs = atlas.fob_benchmarks || [];
    const hm = atlas.heatmap;
    const hmCountries = hm ? hm.countries : [];
    const famMap = new Map(fams.map(f => [f.family_id, f]));

    const total29Mo = fams.reduce((acc, f) => acc + Number(f.top29_world_monthly_m || 0), 0);
    const totalIndiaGlobalMo = fams.reduce((acc, f) => acc + Number(f.india_monthly_m || 0), 0);
    const monthlyVendorsCnt = vendors.filter(v => v.has_monthly_rate).length;
    const billVendorsCnt = vendors.filter(v => v.has_bill_price).length;
    const chinaVendorsCnt = vendors.filter(v => v.sources_china).length;

    modalTitle.textContent = `Monthly Rates, ${vendors.length} Named Vendors & ${fobs.length} FOB Corridors`;
    modalSub.textContent = `Zero masked buyers inside Named Vendors · Port-level customs shipping-bill prices cleanly separated into FOB Corridors`;

    let vTab = opts.tab || 'monthly'; // monthly | vendors | fobs
    let coScope = 'ALL'; // ALL or iso3 for Monthly tab
    let vfFam = opts.family || '';
    let vfCo = opts.country || '';
    let vfOrigin = '';
    let vfQ = opts.q || '';
    let onlyMo = false;
    let onlyBill = false;
    let onlyChina = false;

    const buyerCountries = [...new Set(vendors.map(v => v.buyer_country).filter(Boolean))].sort();
    const supplierOrigins = [...new Set(vendors.flatMap(v => String(v.supplier_country || '').split(/[;,/]/)).map(s => s.trim()).filter(Boolean))].sort();

    modalBody.innerHTML = `
      <div class="mo-kpi-strip">
        <div class="mo-kpi"><b>$${total29Mo.toFixed(1)}M/mo</b><span>29-Mkt Category Imports</span></div>
        <div class="mo-kpi"><b>$${totalIndiaGlobalMo.toFixed(1)}M/mo</b><span>India Global Exports/Mo</span></div>
        <div class="mo-kpi"><b>${vendors.length} (${monthlyVendorsCnt} cadenced)</b><span>Named Vendor BoLs</span></div>
        <div class="mo-kpi"><b>${billVendorsCnt} bills &middot; ${chinaVendorsCnt} CN</b><span>FOB Quotes &amp; China Targets</span></div>
      </div>
      <div class="dossier-tabs" id="vrTabSwitch">
        <button type="button" class="dossier-tab ${vTab==='monthly'?'active':''}" data-vrt="monthly">14 Category Monthly Rates ($/Mo)</button>
        <button type="button" class="dossier-tab ${vTab==='vendors'?'active':''}" data-vrt="vendors">Named Vendors (${vendors.length} · 0 masked)</button>
        <button type="button" class="dossier-tab ${vTab==='fobs'?'active':''}" data-vrt="fobs">Customs FOB Corridors (${fobs.length})</button>
      </div>
      <div class="m-toolbar" id="vrToolbar">
        <div class="search-wrap">
          <svg class="search-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          <input type="search" id="vrQ" value="${esc(vfQ)}" placeholder="Search buyer, supplier, product, HS code, rate, bill price...">
        </div>
        <select id="vrScope" ${vTab!=='monthly'?'hidden':''}>
          <option value="ALL">All 29 Core WITS Markets (Aggregate $/mo)</option>
          ${hmCountries.map(co => `<option value="${esc(co.iso3)}">${esc(co.country)} ($${(co.total_world_m / 12).toFixed(1)}M/mo)</option>`).join('')}
        </select>
        <select id="vrFam" ${vTab!=='vendors'?'hidden':''}>
          <option value="">All 14 Product Families</option>
          ${fams.map(f => `<option value="${esc(f.family_id)}" ${vfFam===f.family_id?'selected':''}>${esc(f.family.split('(')[0].trim())} (${f.vendor_flow_count || 0})</option>`).join('')}
        </select>
        <select id="vrCo" ${vTab!=='vendors'?'hidden':''}>
          <option value="">All Buyer Countries (${buyerCountries.length})</option>
          ${buyerCountries.map(c => `<option value="${esc(c)}" ${vfCo===c?'selected':''}>${esc(c)}</option>`).join('')}
        </select>
        <select id="vrOrig" ${vTab!=='vendors'?'hidden':''}>
          <option value="">All Supplier Origins</option>
          ${supplierOrigins.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}
        </select>
        <label class="toggle-chip" id="vrOnlyMoWrap" ${vTab!=='vendors'?'hidden':''}><input type="checkbox" id="vrOnlyMo"><span>Monthly Rate (${monthlyVendorsCnt})</span></label>
        <label class="toggle-chip" id="vrOnlyBillWrap" ${vTab!=='vendors'?'hidden':''}><input type="checkbox" id="vrOnlyBill"><span>Qty / USD Bill (${billVendorsCnt})</span></label>
        <label class="toggle-chip" id="vrOnlyCnWrap" ${vTab!=='vendors'?'hidden':''}><input type="checkbox" id="vrOnlyCn"><span>China-Sourced (${chinaVendorsCnt})</span></label>
      </div>
      <div class="m-status-row">
        <span id="vrStatus"></span>
        <button type="button" class="btn-sm" id="vrClear">Clear</button>
      </div>
      <div id="vrStage" style="flex:1;min-height:0;display:flex;flex-direction:column"></div>`;

    const paint = () => {
      const stage = document.getElementById('vrStage');
      document.getElementById('vrScope').hidden = vTab !== 'monthly';
      document.getElementById('vrFam').hidden = vTab !== 'vendors';
      document.getElementById('vrCo').hidden = vTab !== 'vendors';
      document.getElementById('vrOrig').hidden = vTab !== 'vendors';
      document.getElementById('vrOnlyMoWrap').hidden = vTab !== 'vendors';
      document.getElementById('vrOnlyBillWrap').hidden = vTab !== 'vendors';
      document.getElementById('vrOnlyCnWrap').hidden = vTab !== 'vendors';

      if (vTab === 'monthly') {
        const q = vfQ.trim().toLowerCase();
        if (coScope === 'ALL') {
          const rows = fams.filter(f => !q || f._search.includes(q) || String(f.observed_fob_samples || '').toLowerCase().includes(q))
            .slice().sort((a, b) => Number(b.top29_world_monthly_m || 0) - Number(a.top29_world_monthly_m || 0));
          document.getElementById('vrStatus').textContent = `${rows.length} categories · Exact monthly rates = Verified WITS 2025 annual imports ÷ 12 across 29 markets`;
          document.getElementById('vrClear').disabled = !q;

          stage.innerHTML = `<div class="data-table-wrap"><table>
            <thead><tr><th>Product Category &amp; Verdict</th><th>RUDHO EXW</th><th>29-Mkt Imports/Mo</th><th>India Global Exports/Mo</th><th>Non-IN Unclaimed/Mo</th><th>#1 Monthly Importer</th><th>Observed Customs Unit Bills</th><th>Vendor BoLs</th></tr></thead>
            <tbody>
              ${rows.map(f => {
                const v = String(f.verdict || '').toUpperCase();
                const dotCol = (v.includes('PARK') || v.includes('AVOID')) ? '#ef4444' : v.includes('CAUTION') ? '#f59e0b' : v.startsWith('GO') ? '#22c55e' : '#a3a3a3';
                return `<tr>
                  <td><b>${esc(f.family)}</b><div><span class="tag" style="margin-top:3px"><span class="tag-dot" style="background:${dotCol}"></span>${esc(f.verdict)}</span></div></td>
                  <td class="mono" style="white-space:nowrap">${esc(f.exw_range)}</td>
                  <td class="mono"><b style="color:#fff">$${Number(f.top29_world_monthly_m).toFixed(2)}M/mo</b><div style="font-size:10px;color:var(--muted)">$${f.top29_world_annual_m}M/yr</div></td>
                  <td class="mono"><b>$${Number(f.india_monthly_m).toFixed(2)}M/mo</b><div style="font-size:10px;color:var(--muted)">29-mkt IN: $${Number(f.top29_india_monthly_m).toFixed(2)}M/mo (${f.top29_india_share_pct}%)</div></td>
                  <td class="mono" style="color:#22c55e"><b>$${Number(f.top29_gap_monthly_m).toFixed(2)}M/mo</b></td>
                  <td><b>${esc(f.top_monthly_country)}</b><div class="mono" style="font-size:10.5px;color:var(--muted)">$${Number(f.top_monthly_country_m).toFixed(2)}M/mo</div></td>
                  <td class="mono" style="max-width:210px;font-size:10.5px;color:var(--ink-2)">${f.observed_fob_samples ? esc(f.observed_fob_samples) : '<span style="color:var(--muted)">Volume-only BoLs</span>'}</td>
                  <td style="white-space:nowrap">
                    <button type="button" class="btn-sm btn-solid" data-open-vf="${esc(f.family_id)}">${f.vendor_flow_count} Buyers${f.china_vendor_count ? ` (${f.china_vendor_count} CN)` : ''}</button>
                  </td>
                </tr>`;
              }).join('')}
            </tbody>
          </table></div>`;
        } else {
          const coMeta = hmCountries.find(x => x.iso3 === coScope);
          const rows = fams.map(f => ({ f, cell: hm.cells[`${f.family_id}__${coScope}`] }))
            .filter(x => x.cell && (!q || x.f._search.includes(q)))
            .sort((a, b) => b.cell.world_mo_m - a.cell.world_mo_m);
          document.getElementById('vrStatus').textContent = `${coMeta ? coMeta.country : coScope}: ${rows.length} importing categories (WITS ${rows[0] ? rows[0].cell.year : 2025} ÷ 12)`;
          document.getElementById('vrClear').disabled = !q;

          stage.innerHTML = `<div class="data-table-wrap"><table>
            <thead><tr><th>Product Category</th><th>RUDHO EXW</th><th>${esc(coMeta ? coMeta.country : coScope)} Imp/Mo</th><th>India Exports/Mo</th><th>Non-IN Gap/Mo</th><th>Top Supplier/Mo</th><th>Implied Monthly Units (at EXW Floor)</th><th>Vendor BoLs</th></tr></thead>
            <tbody>
              ${rows.map(({ f, cell }) => {
                const top1Mo = (cell.world_mo_m * (cell.top1_pct / 100));
                const exwMatch = String(f.exw_range || '').match(/[\d.]+/);
                const exwMin = exwMatch ? parseFloat(exwMatch[0]) : 0;
                const estUnitsM = (exwMin > 0) ? ((cell.world_mo_m * 1e6) / exwMin) : 0;
                const unitTxt = estUnitsM >= 1e6 ? `~${(estUnitsM / 1e6).toFixed(2)}M pcs/mo` : estUnitsM >= 1e3 ? `~${Math.round(estUnitsM / 1e3).toLocaleString()}k pcs/mo` : '';
                return `<tr>
                  <td><b>${esc(f.family)}</b></td>
                  <td class="mono">${esc(f.exw_range)}</td>
                  <td class="mono"><b style="color:#fff">$${cell.world_mo_m.toFixed(2)}M/mo</b><div style="font-size:10px;color:var(--muted)">$${cell.world_m.toFixed(1)}M/yr</div></td>
                  <td class="mono">$${cell.india_mo_m.toFixed(3)}M/mo <span style="color:var(--muted)">(${cell.india_pct}%)</span></td>
                  <td class="mono" style="color:#22c55e">$${cell.gap_mo_m.toFixed(2)}M/mo</td>
                  <td><b>${esc(cell.top1_country)}</b><div class="mono" style="font-size:10.5px;color:var(--muted)">$${top1Mo.toFixed(2)}M/mo (${cell.top1_pct}%)</div></td>
                  <td class="mono" style="font-size:10.5px;color:var(--ink-2)">${unitTxt || '-'}</td>
                  <td><button type="button" class="btn-sm btn-solid" data-open-vf="${esc(f.family_id)}">${f.vendor_flow_count} Vendors</button></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table></div>`;
        }
        stage.querySelectorAll('[data-open-vf]').forEach(b => {
          b.onclick = () => {
            vfFam = b.dataset.openVf;
            document.getElementById('vrFam').value = vfFam;
            vTab = 'vendors';
            document.querySelectorAll('#vrTabSwitch [data-vrt]').forEach(x => x.classList.toggle('active', x.dataset.vrt === 'vendors'));
            paint();
          };
        });
      } else if (vTab === 'fobs') {
        const q = vfQ.trim().toLowerCase();
        const fRows = fobs.filter(fb =>
          (!vfFam || fb.family_id === vfFam) &&
          (!q || fb._search.includes(q))
        );
        document.getElementById('vrScope').hidden = true;
        document.getElementById('vrFam').hidden = false;
        document.getElementById('vrStatus').textContent = `${fRows.length} / ${fobs.length} port-to-port customs shipping-bill FOB unit-price benchmarks (buyer names omitted by source)`;
        document.getElementById('vrClear').disabled = !(q || vfFam);
        stage.innerHTML = `<div class="data-table-wrap"><table>
          <thead><tr><th>Category / Grd</th><th>Trade Corridor (Origin &rarr; Port)</th><th>HS Code</th><th>Product Description</th><th>Lots / Window</th><th>Observed Qty &amp; Bill USD</th><th>Unit FOB Price</th><th>Context &amp; Source</th></tr></thead>
          <tbody>
            ${fRows.map(fb => {
              const u = safeUrl(fb.source_url);
              return `<tr>
                <td style="white-space:nowrap"><span class="tag">${esc(fb.family_id)}</span> <span class="tag ${gradeTagClass(fb.grade)}">${esc(fb.grade)}</span></td>
                <td><b>${esc(fb.corridor)}</b></td>
                <td class="mono">${esc(fb.hs_code)}</td>
                <td style="max-width:210px;font-size:11px">${esc(fb.product_desc)}</td>
                <td class="mono" style="font-size:10.5px">${esc(fb.shipments_count || '-')}<div style="color:var(--muted)">${esc(fb.observation_window)}</div></td>
                <td class="mono" style="font-size:11px">${esc(fb.observed_volume_qty || '-')}<div style="color:var(--muted)">${fb.observed_value_usd ? esc(fb.observed_value_usd.startsWith('$') ? fb.observed_value_usd : '$' + fb.observed_value_usd) : ''}</div></td>
                <td class="mono"><b style="color:#22c55e">${esc(fb.unit_price_usd || 'See bill')}</b></td>
                <td style="max-width:270px;font-size:11px">${esc(fb.insight)} ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Source</a> ${copyMiniBtn(u, 'copy')}` : ''}</td>
              </tr>`;
            }).join('') || '<tr><td colspan="8" class="empty-cell">No FOB corridors match filters.</td></tr>'}
          </tbody>
        </table></div>`;
        stage.querySelectorAll('[data-copy]').forEach(b => { b.onclick = () => copyText(b.dataset.copy, b); });
      } else {
        const q = vfQ.trim().toLowerCase();
        const filtered = vendors.filter(vf => {
          if (vfFam && vf.family_id !== vfFam) return false;
          if (vfCo && !vf.buyer_country.toLowerCase().includes(vfCo.toLowerCase())) return false;
          if (vfOrigin && !vf.supplier_country.toLowerCase().includes(vfOrigin.toLowerCase())) return false;
          if (onlyMo && !vf.has_monthly_rate) return false;
          if (onlyBill && !vf.has_bill_price) return false;
          if (onlyChina && !vf.sources_china) return false;
          if (q && !vf._search.includes(q)) return false;
          return true;
        });
        document.getElementById('vrStatus').textContent = `${filtered.length} / ${vendors.length} 100% NAMED buyer/importer companies across 14 product categories (Grade A–C)`;
        document.getElementById('vrClear').disabled = !(q || vfFam || vfCo || vfOrigin || onlyMo || onlyBill || onlyChina);

        stage.innerHTML = `<div class="data-table-wrap"><table>
          <thead><tr><th>Category / Grd</th><th>Buyer / Importer (Market)</th><th>Supplier (Origin)</th><th>HS &amp; Manifest Item</th><th>Shipments &amp; Monthly Rate</th><th>Qty / USD Bill / Unit FOB</th><th>Actionable Exporter Insight</th></tr></thead>
          <tbody>
            ${filtered.map(vf => {
              const famObj = famMap.get(vf.family_id);
              const famLabel = famObj ? famObj.family.split('(')[0].trim() : vf.family_id;
              const u = safeUrl(vf.source_url);
              const hasStats = vf.observed_volume_qty || vf.observed_value_usd || vf.unit_price_usd;
              return `<tr>
                <td style="white-space:nowrap">
                  <span class="tag">${esc(vf.family_id)}</span>
                  <span class="tag ${gradeTagClass(vf.grade)}">${esc(vf.grade)}</span>
                  <div style="font-size:10px;color:var(--muted);margin-top:2px">${esc(famLabel.slice(0, 22))}</div>
                </td>
                <td><b>${esc(vf.buyer_company)}</b><div style="font-size:11px;color:var(--muted)">${esc(vf.buyer_country)}</div></td>
                <td><div>${esc(vf.supplier_company || 'Multiple suppliers')}</div><div style="font-size:10.5px;margin-top:2px" class="${vf.sources_china ? 'vf-chip-cn' : vf.sources_india ? 'vf-chip-pos' : ''}">${esc(vf.supplier_country || '-')}</div></td>
                <td style="max-width:210px;font-size:11px"><span class="mono" style="color:#fff">HS ${esc(vf.hs_code)}</span><div style="color:var(--muted);margin-top:2px">${esc(vf.product_desc)}</div></td>
                <td class="mono" style="font-size:11px;max-width:190px">
                  ${vf.monthly_import_rate ? `<div class="vf-chip-pos">${esc(vf.monthly_import_rate)}</div>` : ''}
                  ${vf.shipments_count ? `<div><b>${esc(vf.shipments_count)}</b> shipments</div>` : '<div style="color:var(--muted)">Aggregated BoL</div>'}
                  ${vf.observation_window ? `<div style="font-size:10px;color:var(--muted)">${esc(vf.observation_window)}</div>` : ''}
                </td>
                <td class="mono" style="font-size:11px;max-width:170px">
                  ${vf.unit_price_usd ? `<div style="color:#22c55e;font-weight:700">${esc(vf.unit_price_usd)}</div>` : ''}
                  ${vf.observed_volume_qty ? `<div>${esc(vf.observed_volume_qty)}</div>` : ''}
                  ${vf.observed_value_usd ? `<div>${esc(vf.observed_value_usd.startsWith('$') ? vf.observed_value_usd : '$' + vf.observed_value_usd)}</div>` : ''}
                  ${!hasStats ? '<span style="color:var(--muted)">Vol not disclosed</span>' : ''}
                </td>
                <td style="max-width:280px;font-size:11px">
                  <div>${esc(vf.insight)}</div>
                  <div style="margin-top:4px;font-size:10.5px">${esc(vf.source_aggregator)} ${u ? `&middot; <a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Source</a> ${copyMiniBtn(u, 'copy')}` : ''}</div>
                </td>
              </tr>`;
            }).join('') || '<tr><td colspan="7" class="empty-cell">No vendor flows match these filters.</td></tr>'}
          </tbody>
        </table></div>`;
        stage.querySelectorAll('[data-copy]').forEach(b => { b.onclick = () => copyText(b.dataset.copy, b); });
      }
    };

    document.querySelectorAll('#vrTabSwitch [data-vrt]').forEach(b => {
      b.onclick = () => {
        vTab = b.dataset.vrt;
        document.querySelectorAll('#vrTabSwitch [data-vrt]').forEach(x => x.classList.toggle('active', x.dataset.vrt === vTab));
        paint();
      };
    });
    document.getElementById('vrQ').oninput = e => { vfQ = e.target.value; paint(); };
    document.getElementById('vrScope').onchange = e => { coScope = e.target.value; paint(); };
    document.getElementById('vrFam').onchange = e => { vfFam = e.target.value; paint(); };
    document.getElementById('vrCo').onchange = e => { vfCo = e.target.value; paint(); };
    document.getElementById('vrOrig').onchange = e => { vfOrigin = e.target.value; paint(); };
    document.getElementById('vrOnlyMo').onchange = e => { onlyMo = e.target.checked; paint(); };
    document.getElementById('vrOnlyBill').onchange = e => { onlyBill = e.target.checked; paint(); };
    document.getElementById('vrOnlyCn').onchange = e => { onlyChina = e.target.checked; paint(); };
    document.getElementById('vrClear').onclick = () => {
      vfQ = ''; vfFam = ''; vfCo = ''; vfOrigin = ''; coScope = 'ALL';
      onlyMo = false; onlyBill = false; onlyChina = false;
      ['vrQ', 'vrFam', 'vrCo', 'vrOrig'].forEach(id => { document.getElementById(id).value = ''; });
      document.getElementById('vrScope').value = 'ALL';
      ['vrOnlyMo', 'vrOnlyBill', 'vrOnlyCn'].forEach(id => { document.getElementById(id).checked = false; });
      paint();
    };
    paint();
  }

  function renderHeatmapModal(opts = {}) {
    const hm = atlas.heatmap;
    const fams = atlas.families;
    const hmCountries = hm.countries;
    const famMap = new Map(fams.map(f => [f.family_id, f]));
    const countryMetaByIso3 = new Map(atlas.countries.map(c => [c.iso3, c]));

    modalTitle.textContent = `14 × ${hmCountries.length} Demand, Low-Competition & Profit Heatmap`;
    modalSub.textContent = '609 WITS 2025 import queries (UAE 2023) · Top suppliers, fragmentation (HHI), RUDHO EXW & verified retail headroom';

    let viewTab = opts.tab || (opts.cellKey || opts.iso3 ? 'matrix' : 'winners'); // winners | matrix | extra
    let metric = opts.metric || 'opp_score'; // opp_score | low_comp_score | world_m | comp_pct | india_pct
    let verdictF = 'ALL';
    let ftaF = 'ALL';
    let lowCompOnly = false;
    let q = '';
    let selectedKey = opts.cellKey || 'toothbrush__GBR';
    if (opts.iso3 && !opts.cellKey) {
      const firstForC = Object.values(hm.cells).filter(x => x.iso3 === opts.iso3).sort((a, b) => b.opp_score - a.opp_score)[0];
      if (firstForC) selectedKey = `${firstForC.family_id}__${firstForC.iso3}`;
    }
    if (!hm.cells[selectedKey]) selectedKey = Object.keys(hm.cells)[0];

    modalBody.innerHTML = `
      <div class="dossier-tabs" id="hmTabSwitch">
        <button type="button" class="dossier-tab ${viewTab==='winners'?'active':''}" data-hmt="winners">Low-Comp &amp; Profit Winners</button>
        <button type="button" class="dossier-tab ${viewTab==='matrix'?'active':''}" data-hmt="matrix">14 &times; ${hmCountries.length} Matrix Heatmap</button>
        <button type="button" class="dossier-tab ${viewTab==='extra'?'active':''}" data-hmt="extra">Global Importing Countries (+Emerging &amp; RoW)</button>
      </div>
      <div class="m-toolbar" id="hmToolbar">
        <div class="search-wrap">
          <svg class="search-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          <input type="search" id="hmQ" placeholder="Filter product, HS code, competitor (China, Germany...) or country...">
        </div>
        <div class="pill-row" id="hmMetricPills" ${viewTab!=='matrix'?'hidden':''}>
          <button type="button" class="btn-sm ${metric==='opp_score'?'btn-solid':''}" data-hm-m="opp_score">Profit &amp; Chance</button>
          <button type="button" class="btn-sm ${metric==='low_comp_score'?'btn-solid':''}" data-hm-m="low_comp_score">Low Competition</button>
          <button type="button" class="btn-sm ${metric==='world_m'?'btn-solid':''}" data-hm-m="world_m">World Imp ($M)</button>
          <button type="button" class="btn-sm ${metric==='comp_pct'?'btn-solid':''}" data-hm-m="comp_pct">Top Supplier %</button>
          <button type="button" class="btn-sm ${metric==='india_pct'?'btn-solid':''}" data-hm-m="india_pct">India Share %</button>
        </div>
        <label class="toggle-chip" id="hmLowCompWrap" ${viewTab!=='winners'?'hidden':''}><input type="checkbox" id="hmLowComp"><span>Low Comp Only (&lt;40% Top1)</span></label>
        <select id="hmVerdict">
          <option value="ALL">All Products (14)</option>
          <option value="GO">GO Core Only</option>
          <option value="CAUTION">CAUTION Only</option>
          <option value="NICHE">NICHE / ADD-ON</option>
          <option value="PARK">PARK / AVOID</option>
        </select>
        <select id="hmFta">
          <option value="ALL">All FTA Statuses</option>
          <option value="fta">0% Active FTA</option>
          <option value="pending">Signed / Pending FTA</option>
          <option value="caution">MFN / Caution</option>
        </select>
      </div>
      <div class="m-status-row">
        <span id="hmStatus"></span>
        <span style="font-size:10.5px;color:var(--muted)">Strictly view &amp; inspect mode (no bulk export)</span>
      </div>
      <div id="hmStage" style="flex:1;min-height:0;display:flex;flex-direction:column"></div>`;

    function matchesVerdict(fam) {
      const v = String(fam.verdict || '').toUpperCase();
      if (verdictF === 'GO' && !v.includes('GO')) return false;
      if (verdictF === 'CAUTION' && !v.includes('CAUTION')) return false;
      if (verdictF === 'NICHE' && !(v.includes('NICHE') || v.includes('CATALOG'))) return false;
      if (verdictF === 'PARK' && !(v.includes('PARK') || v.includes('AVOID'))) return false;
      return true;
    }

    function cellStyle(cell) {
      if (!cell) return '';
      if (metric === 'opp_score' || metric === 'low_comp_score') {
        const s = cell[metric];
        if (s >= 72) return 'background:rgba(34,197,94,0.28);border-color:rgba(34,197,94,0.45)';
        if (s >= 56) return 'background:rgba(245,158,11,0.20);border-color:rgba(245,158,11,0.38)';
        if (s >= 38) return 'background:rgba(255,255,255,0.06)';
        return 'background:rgba(239,68,68,0.18);border-color:rgba(239,68,68,0.35)';
      }
      if (metric === 'world_m') {
        const w = cell.world_m;
        if (w >= 250) return 'background:rgba(34,197,94,0.28)';
        if (w >= 50) return 'background:rgba(56,189,248,0.20)';
        if (w >= 10) return 'background:rgba(255,255,255,0.09)';
        return 'background:rgba(255,255,255,0.03)';
      }
      if (metric === 'comp_pct') {
        const p = cell.comp_pct;
        if (p < 40) return 'background:rgba(34,197,94,0.22)';
        if (p >= 65) return 'background:rgba(239,68,68,0.20)';
        return 'background:rgba(255,255,255,0.08)';
      }
      const ip = cell.india_pct;
      if (ip >= 30) return 'background:rgba(34,197,94,0.28)';
      if (ip >= 10) return 'background:rgba(56,189,248,0.20)';
      if (ip >= 3) return 'background:rgba(255,255,255,0.08)';
      return 'background:rgba(255,255,255,0.02)';
    }

    function cellDisplay(cell) {
      if (metric === 'opp_score') return { val: `${cell.opp_score}/100`, sub: `$${cell.world_m >= 10 ? Math.round(cell.world_m) : cell.world_m.toFixed(1)}M · IN ${cell.india_pct}%` };
      if (metric === 'low_comp_score') return { val: `${cell.low_comp_score}/100`, sub: `${cell.comp_level} · T1 ${cell.top1_pct}%` };
      if (metric === 'world_m') return { val: `$${cell.world_m >= 10 ? Math.round(cell.world_m) : cell.world_m.toFixed(1)}M`, sub: `${cell.top1_country.slice(0, 7)} ${cell.top1_pct}%` };
      if (metric === 'comp_pct') return { val: `${cell.comp_pct}%`, sub: `${cell.comp_country.slice(0, 10)}` };
      return { val: `${cell.india_pct}%`, sub: `$${cell.india_m >= 10 ? Math.round(cell.india_m) : cell.india_m.toFixed(1)}M` };
    }

    function paintDetail() {
      const box = document.getElementById('hmDetail');
      if (!box) return;
      const cell = hm.cells[selectedKey];
      if (!cell) {
        box.innerHTML = '<div class="empty-cell">Select any cell in the heatmap to inspect supplier breakdown and EXW margin.</div>';
        return;
      }
      const fam = famMap.get(cell.family_id);
      const cMeta = countryMetaByIso3.get(cell.iso3);
      const skus = (atlas.price_lines || []).filter(p => {
        const hs = String(p.hs_recommended || '').replace(/\./g, '');
        return (fam.hs_codes || []).some(h => hs.startsWith(h) || h.startsWith(hs.slice(0, 4))) &&
               p.family && fam.family && p.family.slice(0, 12).toLowerCase() === fam.family.slice(0, 12).toLowerCase();
      });
      const scoreCol = cell.opp_score >= 70 ? '#22c55e' : cell.opp_score >= 52 ? '#f59e0b' : '#ef4444';
      const maxShare = Math.max(...(cell.top_sources || []).map(s => s.share_pct), 1);
      const cellBench = (atlas.price_benchmarks || []).filter(b => b.family_id === cell.family_id && b.country === cMeta.country);
      const altBench = cellBench.length ? cellBench : (atlas.price_benchmarks || []).filter(b => b.family_id === cell.family_id).slice(0, 3);
      const cellFreight = (atlas.freight_lanes || []).filter(fl => fl.country_norm === cMeta.country).slice(0, 3);
      const cellVendors = (atlas.vendor_flows || []).filter(vf => vf.family_id === cell.family_id).slice(0, 4);

      box.innerHTML = `
        <div class="hm-detail-head">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;flex-wrap:wrap">
            <span class="tag"><span class="tag-dot" style="background:${scoreCol}"></span>Profit ${cell.opp_score} · LowComp ${cell.low_comp_score}</span>
            <span class="tag">${esc(cell.comp_level)} Comp (HHI ${cell.hhi})</span>
          </div>
          <h3>${esc(cMeta.country)} &times; ${esc(fam.family)}</h3>
          <div class="hm-detail-sub">WITS ${esc(cell.year)} &middot; HS ${esc(cell.hs_used.join(', '))} &middot; ${esc(cMeta.fta_label)}</div>
        </div>
        <div class="stat-ledger" style="grid-template-columns:repeat(3,1fr)">
          <div class="stat-cell"><b>$${cell.world_m.toFixed(1)}M</b><span>World/Yr ($${cell.world_mo_m.toFixed(2)}M/mo)</span></div>
          <div class="stat-cell"><b>${cell.india_pct}%</b><span>India ($${cell.india_mo_m.toFixed(2)}M/mo)</span></div>
          <div class="stat-cell"><b>$${cell.gap_m.toFixed(1)}M</b><span>Gap ($${cell.gap_mo_m.toFixed(2)}M/mo)</span></div>
        </div>
        <div class="hm-section">
          <div class="hm-section-lbl">Who ${esc(cMeta.country)} Importers Buy From (Top 5)</div>
          ${(cell.top_sources || []).map(src => {
            const w = Math.max(4, Math.round((src.share_pct / maxShare) * 100));
            const cls = src.country === 'India' ? 'is-india' : src.country === 'China' ? 'is-china' : '';
            return `<div class="src-bar-row">
              <div class="src-bar-top"><span>${esc(src.country)}</span><span>$${src.value_m.toFixed(1)}M (${src.share_pct}%)</span></div>
              <div class="src-bar-track"><div class="src-bar-fill ${cls}" style="width:${w}%"></div></div>
            </div>`;
          }).join('') || '<div style="color:var(--muted);font-size:11px">No partner breakdown listed.</div>'}
        </div>
        <div class="hm-section">
          <div class="hm-section-lbl">Exporter Profit &amp; Margin Signal</div>
          <div style="font-size:12px;font-weight:700;color:#fff;margin-bottom:3px">${esc(fam.margin_tier)} &middot; EXW ${esc(fam.exw_range)}</div>
          <div style="font-size:11.5px;color:var(--ink-2);line-height:1.45">${esc(fam.margin_note)}</div>
        </div>
        ${altBench.length ? `<div class="hm-section">
          <div class="hm-section-lbl">${cellBench.length ? `Verified ${esc(cMeta.country)} Retail Prices` : 'Global Category Retail Benchmarks'}</div>
          ${altBench.map(b => `<div style="font-size:11px;padding:3px 0;border-bottom:1px solid #161616">
            <div style="display:flex;justify-content:space-between;gap:6px"><b>${esc(b.retailer_or_brand)} (${esc(b.country)})</b><span class="mono" style="color:#22c55e">$${b.per_unit_usd_num.toFixed(2)}/u</span></div>
            <div style="color:var(--muted)">${esc(b.product_title)} &middot; ${esc(b.currency)} ${esc(b.retail_price_local)} (${esc(b.pack_qty)}u)</div>
          </div>`).join('')}
        </div>` : ''}
        ${cellFreight.length ? `<div class="hm-section">
          <div class="hm-section-lbl">India Freight Spots &rarr; ${esc(cMeta.country)}</div>
          ${cellFreight.map(fl => `<div style="display:flex;justify-content:space-between;font-size:11px;padding:2px 0">
            <span>${esc(fl.mode)} (${esc(fl.transit_days)}d)</span>
            <span class="mono" style="color:#fff">$${esc(fl.indicative_rate_usd)}</span>
          </div>`).join('')}
        </div>` : ''}
        <div class="hm-section">
          <div class="hm-section-lbl">2026 Tariff &amp; Entry Rule (${esc(cMeta.country)})</div>
          <div style="font-size:11.5px;color:var(--ink-2);line-height:1.45">${esc(cMeta.fta)}</div>
          <div style="font-size:11px;color:var(--muted);margin-top:4px">${esc(cMeta.alert)}</div>
        </div>
        ${skus.length ? `<div class="hm-section">
          <div class="hm-section-lbl">RUDHO Priced SKUs (${skus.length})</div>
          ${skus.map(sk => `<div style="display:flex;justify-content:space-between;gap:8px;font-size:11px;padding:3px 0;border-bottom:1px solid #161616">
            <span>${esc(sk.product)}</span>
            <span class="mono" style="white-space:nowrap;color:#fff">$${Number(sk.exw_usd).toFixed(2)} (&#8377;${esc(sk.exw_inr)})</span>
          </div>`).join('')}
        </div>` : ''}
        ${cellVendors.length ? `<div class="hm-section">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <div class="hm-section-lbl" style="margin:0">Sample Vendor BoLs (${fam.vendor_flow_count || cellVendors.length} total)</div>
            <button type="button" class="btn-sm" id="hmJumpVendors">All ${fam.vendor_flow_count || cellVendors.length} &rarr;</button>
          </div>
          ${cellVendors.map(vf => `<div style="font-size:11px;padding:3px 0;border-bottom:1px solid #161616">
            <div><b>${esc(vf.buyer_company)}</b> <span style="color:var(--muted)">(${esc(vf.buyer_country)})</span></div>
            <div class="mono" style="font-size:10px;color:var(--ink-2)">From: ${esc(vf.supplier_country || '-')} ${vf.monthly_import_rate ? '· ' + esc(vf.monthly_import_rate) : vf.unit_price_usd ? '· ' + esc(vf.unit_price_usd) + '/u' : vf.shipments_count ? '· ' + esc(vf.shipments_count) + ' BoLs' : ''}</div>
          </div>`).join('')}
        </div>` : ''}
        <div style="padding:10px 12px;display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn-sm btn-solid" id="hmJumpBuyers" style="flex:1">Verified Buyers in ${esc(cMeta.country)} (${cMeta.stats.total}) &rarr;</button>
          <button type="button" class="btn-sm" id="hmFlyCountry">Fly on Globe</button>
        </div>`;

      const jvBtn = document.getElementById('hmJumpVendors');
      if (jvBtn) jvBtn.onclick = () => openModal('vendor_rates', { tab: 'vendors', family: cell.family_id });
      document.getElementById('hmJumpBuyers').onclick = () => {
        closeModal();
        selectCountry(cMeta, true);
        setInspectorTab('contacts');
      };
      document.getElementById('hmFlyCountry').onclick = () => {
        closeModal();
        selectCountry(cMeta, true);
      };
    }

    function paintStage() {
      const stage = document.getElementById('hmStage');
      document.getElementById('hmMetricPills').hidden = viewTab !== 'matrix';
      document.getElementById('hmLowCompWrap').hidden = viewTab !== 'winners';
      document.getElementById('hmVerdict').hidden = viewTab === 'extra';
      document.getElementById('hmFta').hidden = viewTab === 'extra';

      if (viewTab === 'winners') {
        const list = Object.values(hm.cells).filter(cell => {
          const fam = famMap.get(cell.family_id);
          const cMeta = countryMetaByIso3.get(cell.iso3);
          if (!matchesVerdict(fam)) return false;
          if (ftaF !== 'ALL' && cMeta.fta_cat !== ftaF) return false;
          if (lowCompOnly && cell.comp_level !== 'Low') return false;
          if (q && !(`${cMeta.country} ${cMeta.iso3} ${fam.family} ${fam.margin_tier} ${cell.top1_country} ${cell.hs_used.join(' ')}`).toLowerCase().includes(q)) return false;
          return true;
        }).sort((a, b) => (b.low_comp_score - a.low_comp_score) || (b.world_m - a.world_m));

        document.getElementById('hmStatus').textContent = `${list.length} opportunities across ${hmCountries.length} WITS countries ranked by Demand + Low Competition + FTA + Margin`;
        stage.innerHTML = `<div class="data-table-wrap"><table>
          <thead><tr><th>#</th><th>Low-Comp</th><th>Profit</th><th>Country (FTA)</th><th>Product Family</th><th>World Imp</th><th>Competition (Top 1 &amp; HHI)</th><th>India %</th><th>EXW &amp; Margin</th><th>Action</th></tr></thead>
          <tbody>
            ${list.map((cell, idx) => {
              const fam = famMap.get(cell.family_id);
              const cMeta = countryMetaByIso3.get(cell.iso3);
              const lcCol = cell.low_comp_score >= 72 ? '#22c55e' : cell.low_comp_score >= 55 ? '#f59e0b' : '#ef4444';
              const cCol = cell.comp_level === 'Low' ? '#22c55e' : cell.comp_level === 'Moderate' ? '#f59e0b' : '#ef4444';
              return `<tr>
                <td class="mono">${idx + 1}</td>
                <td class="mono"><span class="tag"><span class="tag-dot" style="background:${lcCol}"></span>${cell.low_comp_score}</span></td>
                <td class="mono">${cell.opp_score}</td>
                <td><b>${esc(cMeta.country)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(cMeta.fta_label)}</div></td>
                <td><b>${esc(fam.family)}</b><div class="mono" style="font-size:10px;color:var(--muted)">HS ${esc(cell.hs_used.join(','))}</div></td>
                <td class="mono"><b>$${cell.world_m.toFixed(1)}M</b></td>
                <td><span class="tag"><span class="tag-dot" style="background:${cCol}"></span>${esc(cell.comp_level)}</span><div class="mono" style="font-size:10.5px;color:var(--muted);margin-top:2px">${esc(cell.top1_country)} ${cell.top1_pct}% (HHI ${cell.hhi})</div></td>
                <td class="mono">${cell.india_pct}%</td>
                <td style="font-size:11px"><span class="mono" style="color:#fff">${esc(fam.exw_range)}</span><div style="color:var(--muted)">${esc(fam.margin_tier)}</div></td>
                <td style="white-space:nowrap">
                  <button type="button" class="btn-sm btn-solid" data-win-buyers="${esc(cMeta.country)}">Buyers (${cMeta.stats.total})</button>
                  <button type="button" class="btn-sm" data-win-cell="${esc(cell.family_id)}__${esc(cell.iso3)}">Matrix</button>
                </td>
              </tr>`;
            }).join('') || '<tr><td colspan="10" class="empty-cell">No pairs match filters.</td></tr>'}
          </tbody>
        </table></div>`;

        stage.querySelectorAll('[data-win-buyers]').forEach(b => {
          b.onclick = () => {
            const cMeta = countryByName.get(b.dataset.winBuyers);
            if (cMeta) { closeModal(); selectCountry(cMeta, true); setInspectorTab('contacts'); }
          };
        });
        stage.querySelectorAll('[data-win-cell]').forEach(b => {
          b.onclick = () => {
            selectedKey = b.dataset.winCell;
            viewTab = 'matrix';
            document.querySelectorAll('#hmTabSwitch .dossier-tab').forEach(x => x.classList.toggle('active', x.dataset.hmt === 'matrix'));
            paintStage();
          };
        });
      } else if (viewTab === 'matrix') {
        const visibleCols = hmCountries.filter(co => ftaF === 'ALL' || co.fta_cat === ftaF);
        const visibleRows = fams.filter(f => {
          if (!matchesVerdict(f)) return false;
          if (q) {
            const hitRow = f._search.includes(q) || visibleCols.some(co => {
              const c = hm.cells[`${f.family_id}__${co.iso3}`];
              return c && (`${co.country} ${co.iso3} ${c.top1_country} ${c.comp_country}`).toLowerCase().includes(q);
            });
            if (!hitRow) return false;
          }
          return true;
        });

        document.getElementById('hmStatus').textContent = `${visibleRows.length} product families × ${visibleCols.length} WITS importing markets (click any cell for Top 5 suppliers, retail prices & freight)`;
        stage.innerHTML = `<div class="hm-layout">
          <div class="hm-wrap"><table class="hm-table"><thead id="hmHead"></thead><tbody id="hmBody"></tbody></table></div>
          <aside class="hm-detail" id="hmDetail"></aside>
        </div>`;

        document.getElementById('hmHead').innerHTML = `<tr>
          <th class="hm-sticky-col">Product Family (EXW &middot; Margin)</th>
          ${visibleCols.map(co => `<th title="${esc(co.country)} (${esc(co.fta_label)}, WITS ${co.year})">${esc(co.iso3)}<div style="font-size:9px;color:var(--muted);font-weight:400">$${Math.round(co.total_world_m)}M</div></th>`).join('')}
        </tr>`;

        document.getElementById('hmBody').innerHTML = visibleRows.map(f => {
          const tds = visibleCols.map(co => {
            const key = `${f.family_id}__${co.iso3}`;
            const cell = hm.cells[key];
            if (!cell) return '<td class="hm-cell empty">&mdash;</td>';
            const disp = cellDisplay(cell);
            return `<td class="hm-cell ${selectedKey === key ? 'active' : ''}" data-key="${esc(key)}" style="${cellStyle(cell)}">
              <span class="hm-val">${esc(disp.val)}</span>
              <span class="hm-sub">${esc(disp.sub)}</span>
            </td>`;
          }).join('');
          return `<tr>
            <td class="hm-row-hd"><div class="hm-row-title">${esc(f.family)}</div><div class="hm-row-sub">${esc(f.exw_range)} &middot; ${esc(f.margin_tier)}</div></td>
            ${tds}
          </tr>`;
        }).join('') || `<tr><td colspan="${visibleCols.length + 1}" class="empty-cell">No rows match filter.</td></tr>`;

        document.querySelectorAll('#hmBody .hm-cell[data-key]').forEach(td => {
          td.onclick = () => {
            selectedKey = td.dataset.key;
            document.querySelectorAll('#hmBody .hm-cell.active').forEach(x => x.classList.remove('active'));
            td.classList.add('active');
            paintDetail();
          };
        });
        paintDetail();
      } else {
        const allFlows = Object.values(hm.india_partner_flows || {})
          .filter(pf => pf.partner !== 'India' && (!q || JSON.stringify(pf).toLowerCase().includes(q)))
          .sort((a, b) => b.total_m - a.total_m);
        document.getElementById('hmStatus').textContent = `${allFlows.length} global importing destinations verified in WITS 2025 (43 Atlas markets + Rest of World)`;
        stage.innerHTML = `<div class="data-table-wrap"><table>
          <thead><tr><th>#</th><th>Importing Country</th><th>Coverage</th><th>India 2025 Exports</th><th>Top Exported RUDHO Categories (2025)</th><th>Action</th></tr></thead>
          <tbody>
            ${allFlows.map((pf, idx) => {
              const cMeta = countryByName.get(pf.partner);
              const famsTxt = pf.top_families.slice(0, 3).map(tf => `${tf.family.split('(')[0].trim()} ($${tf.value_m.toFixed(1)}M)`).join(' · ');
              return `<tr>
                <td class="mono">${idx + 1}</td>
                <td><b>${esc(pf.partner)}</b></td>
                <td><span class="tag ${cMeta ? 'tag-P0' : ''}">${cMeta ? esc(cMeta.fta_label) : 'Global WITS Market'}</span></td>
                <td class="mono"><b>$${pf.total_m.toFixed(2)}M</b></td>
                <td style="font-size:11.5px">${esc(famsTxt)}</td>
                <td>${cMeta ? `<button type="button" class="btn-sm btn-solid" data-ex-open="${esc(cMeta.country)}">Open Dossier (${cMeta.stats.total})</button>` : '<span style="color:var(--muted);font-size:11px">WITS export partner</span>'}</td>
              </tr>`;
            }).join('') || '<tr><td colspan="6" class="empty-cell">No markets match filter.</td></tr>'}
          </tbody>
        </table></div>`;
        stage.querySelectorAll('[data-ex-open]').forEach(b => {
          b.onclick = () => {
            const cMeta = countryByName.get(b.dataset.exOpen);
            if (cMeta) { closeModal(); selectCountry(cMeta, true); }
          };
        });
      }
    }

    document.querySelectorAll('#hmTabSwitch [data-hmt]').forEach(b => {
      b.onclick = () => {
        viewTab = b.dataset.hmt;
        document.querySelectorAll('#hmTabSwitch [data-hmt]').forEach(x => x.classList.toggle('active', x.dataset.hmt === viewTab));
        paintStage();
      };
    });
    document.getElementById('hmQ').oninput = e => { q = e.target.value.trim().toLowerCase(); paintStage(); };
    document.getElementById('hmVerdict').onchange = e => { verdictF = e.target.value; paintStage(); };
    document.getElementById('hmFta').onchange = e => { ftaF = e.target.value; paintStage(); };
    document.getElementById('hmLowComp').onchange = e => { lowCompOnly = e.target.checked; paintStage(); };
    document.querySelectorAll('#hmMetricPills [data-hm-m]').forEach(b => {
      b.onclick = () => {
        metric = b.dataset.hmM;
        document.querySelectorAll('#hmMetricPills [data-hm-m]').forEach(x => x.classList.toggle('btn-solid', x.dataset.hmM === metric));
        paintStage();
      };
    });
    paintStage();
  }

  function renderDirectoryModal(opts = {}) {
    const all = atlas.contacts;
    const commTotal = all.filter(o => COMMERCIAL_ORG_TYPES.has(o.org_type)).length;
    modalTitle.textContent = `Global Verified Buyer & Network Directory (${all.length})`;
    modalSub.textContent = `${countries_count_label(all)} · ${commTotal} Commercial Buyers · Verbatim email/phone & individual copy (no bulk export)`;
    function countries_count_label(list) {
      const n = new Set(list.map(x => x.country)).size;
      return `${n} markets & hubs`;
    }
    const countries = [...new Set(all.map(c => c.country))].sort();
    const orgTypeCounts = {};
    const gradeCounts = {};
    all.forEach(c => {
      orgTypeCounts[c.org_type] = (orgTypeCounts[c.org_type] || 0) + 1;
      gradeCounts[c.grade] = (gradeCounts[c.grade] || 0) + 1;
    });
    const orgTypes = Object.keys(orgTypeCounts).sort();
    const grades = Object.keys(gradeCounts).sort();

    modalBody.innerHTML = `
      <div class="m-toolbar">
        <div class="search-wrap">
          <svg class="search-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          <input type="search" id="mdQ" placeholder="Search org, city, email, phone, type, basis...">
        </div>
        <select id="mdCo"><option value="">All Countries (${countries.length})</option>${countries.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select>
        <select id="mdTier"><option value="">All Tiers</option><option value="P0">P0 Tamil</option><option value="P1">P1 South Indian</option><option value="P3">P3 Indian</option><option value="none">Mainstream</option></select>
        <select id="mdType"><option value="">All Org Types</option>${orgTypes.map(t => `<option value="${esc(t)}">${esc(humanize(t))} (${orgTypeCounts[t]})</option>`).join('')}</select>
        <select id="mdGrade"><option value="">All Grades</option>${grades.map(g => `<option value="${esc(g)}">Grade ${esc(g)} (${gradeCounts[g]})</option>`).join('')}</select>
        <label class="toggle-chip"><input type="checkbox" id="mdComm"><span>Commercial Buyers (${commTotal})</span></label>
        <label class="toggle-chip"><input type="checkbox" id="mdEmail"><span>Email</span></label>
        <label class="toggle-chip"><input type="checkbox" id="mdPhone"><span>Phone</span></label>
      </div>
      <div class="m-status-row">
        <span id="mdCount"></span>
        <button type="button" class="btn-sm" id="mdClear">Clear</button>
      </div>
      <div class="data-table-wrap">
        <table>
          <thead><tr><th>Tier / Grd</th><th>Country</th><th>Organisation</th><th>Type</th><th>Email / Phone</th><th>Links</th><th>Basis &amp; Notes</th></tr></thead>
          <tbody id="mdBody"></tbody>
        </table>
      </div>`;

    if (opts.q) document.getElementById('mdQ').value = opts.q;
    if (opts.country) document.getElementById('mdCo').value = opts.country;
    if (opts.tier) document.getElementById('mdTier').value = opts.tier;
    if (opts.commercialOnly) document.getElementById('mdComm').checked = true;
    if (opts.hasEmail) document.getElementById('mdEmail').checked = true;
    if (opts.hasPhone) document.getElementById('mdPhone').checked = true;

    let rows = all;
    const paint = () => {
      const q = document.getElementById('mdQ').value.trim().toLowerCase();
      const co = document.getElementById('mdCo').value;
      const ti = document.getElementById('mdTier').value;
      const ot = document.getElementById('mdType').value;
      const gr = document.getElementById('mdGrade').value;
      const cm = document.getElementById('mdComm').checked;
      const he = document.getElementById('mdEmail').checked;
      const hp = document.getElementById('mdPhone').checked;

      rows = all.filter(o => {
        if (co && o.country !== co) return false;
        if (ti && o.priority_tier !== ti) return false;
        if (ot && o.org_type !== ot) return false;
        if (gr && o.grade !== gr) return false;
        if (cm && !COMMERCIAL_ORG_TYPES.has(o.org_type)) return false;
        if (he && !o.email) return false;
        if (hp && !o.phone) return false;
        if (q && !o._search.includes(q)) return false;
        return true;
      });
      document.getElementById('mdCount').textContent = `${rows.length} / ${all.length} organisations`;
      document.getElementById('mdClear').disabled = !(q || co || ti || ot || gr || cm || he || hp);

      const tbody = document.getElementById('mdBody');
      tbody.innerHTML = rows.map(o => {
        const w = safeUrl(o.website);
        const cp = safeUrl(o.contact_page_url);
        const ds = safeUrl(o.direct_source_url);
        return `<tr>
          <td style="white-space:nowrap">
            <span class="tag ${tierTagClass(o.priority_tier)}">${esc(o.priority_tier === 'none' ? 'Main' : o.priority_tier)}</span>
            <span class="tag ${gradeTagClass(o.grade)}">${esc(o.grade || '?')}</span>
          </td>
          <td style="white-space:nowrap">${esc(o.country)}</td>
          <td><b>${esc(o.org_name)}</b>${o.city ? `<div style="color:var(--muted);font-size:11px">${esc(o.city)}</div>` : ''}</td>
          <td style="white-space:nowrap">${esc(humanize(o.org_type))}</td>
          <td class="mono" style="font-size:11px">
            ${o.email ? `<div class="contact-line"><a href="mailto:${esc(o.email)}">${esc(o.email)}</a>${copyMiniBtn(o.email, 'copy')}</div>` : ''}
            ${o.phone ? `<div class="contact-line"><a href="tel:${esc(o.phone.replace(/[^+\d]/g, ''))}">${esc(o.phone)}</a>${copyMiniBtn(o.phone, 'copy')}</div>` : ''}
            ${!o.email && !o.phone ? '<span style="color:var(--muted)">Web form only</span>' : ''}
          </td>
          <td style="white-space:nowrap;font-size:11px">
            ${w ? `<a href="${esc(w)}" target="_blank" rel="noopener noreferrer">Web</a> ` : ''}
            ${cp && cp !== w ? `<a href="${esc(cp)}" target="_blank" rel="noopener noreferrer">Contact</a> ` : ''}
            ${ds ? `<a href="${esc(ds)}" target="_blank" rel="noopener noreferrer">Src</a>` : ''}
          </td>
          <td style="max-width:280px;font-size:11px">
            <div>${esc(o.community_basis)}</div>
            ${o.notes ? `<div style="color:var(--muted);margin-top:2px">${esc(o.notes)}</div>` : ''}
          </td>
        </tr>`;
      }).join('') || '<tr><td colspan="7" class="empty-cell">No organisations match these filters.</td></tr>';

      tbody.querySelectorAll('[data-copy]').forEach(b => { b.onclick = () => copyText(b.dataset.copy, b); });
    };

    ['mdQ', 'mdCo', 'mdTier', 'mdType', 'mdGrade', 'mdComm', 'mdEmail', 'mdPhone'].forEach(id => {
      document.getElementById(id).addEventListener(id === 'mdQ' ? 'input' : 'change', paint);
    });
    document.getElementById('mdClear').onclick = () => {
      ['mdQ', 'mdCo', 'mdTier', 'mdType', 'mdGrade'].forEach(id => { document.getElementById(id).value = ''; });
      document.getElementById('mdComm').checked = false;
      document.getElementById('mdEmail').checked = false;
      document.getElementById('mdPhone').checked = false;
      paint();
    };
    paint();
  }

  function renderPlatformsModal(opts = {}) {
    const all = atlas.platforms;
    modalTitle.textContent = `Global Platforms & Marketplaces (${all.length})`;
    modalSub.textContent = 'Eco retail, B2B/B2C marketplaces, trade shows, ethnic grocers, quick-commerce & directories';
    const countries = [...new Set(all.map(p => p.country))].sort();
    const catCounts = {};
    const gradeCounts = {};
    all.forEach(p => {
      catCounts[p.category] = (catCounts[p.category] || 0) + 1;
      gradeCounts[p.grade] = (gradeCounts[p.grade] || 0) + 1;
    });
    const cats = Object.keys(catCounts).sort();
    const grades = Object.keys(gradeCounts).sort();

    modalBody.innerHTML = `
      <div class="m-toolbar">
        <div class="search-wrap">
          <svg class="search-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          <input type="search" id="plQ" placeholder="Search platform name, country, category, notes...">
        </div>
        <select id="plCo"><option value="">All Countries (${countries.length})</option>${countries.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select>
        <select id="plCat"><option value="">All Categories</option>${cats.map(cat => `<option value="${esc(cat)}">${esc(humanize(cat))} (${catCounts[cat]})</option>`).join('')}</select>
        <select id="plGrade"><option value="">All Grades</option>${grades.map(g => `<option value="${esc(g)}">Grade ${esc(g)} (${gradeCounts[g]})</option>`).join('')}</select>
      </div>
      <div class="m-status-row">
        <span id="plCount"></span>
        <button type="button" class="btn-sm" id="plClear">Clear</button>
      </div>
      <div class="data-table-wrap">
        <table>
          <thead><tr><th>Grade</th><th>Country</th><th>Category</th><th>Platform</th><th>What It Is &amp; Notes</th><th>Links</th></tr></thead>
          <tbody id="plBody"></tbody>
        </table>
      </div>`;

    if (opts.q) document.getElementById('plQ').value = opts.q;
    if (opts.country) document.getElementById('plCo').value = opts.country;
    if (opts.category) document.getElementById('plCat').value = opts.category;

    let rows = all;
    const paint = () => {
      const q = document.getElementById('plQ').value.trim().toLowerCase();
      const co = document.getElementById('plCo').value;
      const cat = document.getElementById('plCat').value;
      const gr = document.getElementById('plGrade').value;

      rows = all.filter(p => (!co || p.country === co) && (!cat || p.category === cat) && (!gr || p.grade === gr) && (!q || p._search.includes(q)));
      document.getElementById('plCount').textContent = `${rows.length} / ${all.length} platforms`;
      document.getElementById('plClear').disabled = !(q || co || cat || gr);

      const tbody = document.getElementById('plBody');
      tbody.innerHTML = rows.map(p => {
        const u = safeUrl(p.url);
        const s = safeUrl(p.source_url);
        return `<tr>
          <td><span class="tag ${gradeTagClass(p.grade)}">${esc(p.grade || '?')}</span></td>
          <td style="white-space:nowrap">${esc(p.country)}</td>
          <td style="white-space:nowrap"><span class="tag">${esc(humanize(p.category))}</span></td>
          <td><b>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a>` : esc(p.name)}</b></td>
          <td style="max-width:440px;font-size:11.5px">
            <div>${esc(p.what_it_is)}</div>
            ${p.notes ? `<div style="color:var(--muted);font-size:11px;margin-top:2px">${esc(p.notes)}</div>` : ''}
          </td>
          <td style="white-space:nowrap;font-size:11px">
            ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Site</a> ${copyMiniBtn(u, 'copy')}` : ''}
            ${s && s !== u ? ` <a href="${esc(s)}" target="_blank" rel="noopener noreferrer">Src</a>` : ''}
          </td>
        </tr>`;
      }).join('') || '<tr><td colspan="6" class="empty-cell">No platforms match these filters.</td></tr>';

      tbody.querySelectorAll('[data-copy]').forEach(b => { b.onclick = () => copyText(b.dataset.copy, b); });
    };

    ['plQ', 'plCo', 'plCat', 'plGrade'].forEach(id => document.getElementById(id).addEventListener(id === 'plQ' ? 'input' : 'change', paint));
    document.getElementById('plClear').onclick = () => { ['plQ', 'plCo', 'plCat', 'plGrade'].forEach(id => { document.getElementById(id).value = ''; }); paint(); };
    paint();
  }

  function renderFamiliesModal(opts = {}) {
    const all = atlas.families;
    const skus = atlas.price_lines || [];
    const benches = atlas.price_benchmarks || [];
    const lanes = atlas.freight_lanes || [];
    modalTitle.textContent = `Products, Retail Benchmarks & Freight (${all.length} Families · ${skus.length} SKUs)`;
    modalSub.textContent = `India 2025 export demand, RUDHO EXW costs, ${benches.length} verified country retail prices & ${lanes.length} India-origin freight lanes`;

    const matchVerdict = (item, filter) => {
      const v = String(item.verdict || '').toUpperCase();
      if (filter === 'ALL') return true;
      if (filter === 'GO') return v.includes('GO');
      if (filter === 'CAUTION') return v.includes('CAUTION');
      if (filter === 'NICHE') return v.includes('NICHE') || v.includes('CATALOG');
      if (filter === 'PARK') return v.includes('PARK') || v.includes('AVOID');
      return true;
    };
    const counts = {
      ALL: all.length,
      GO: all.filter(f => matchVerdict(f, 'GO')).length,
      CAUTION: all.filter(f => matchVerdict(f, 'CAUTION')).length,
      NICHE: all.filter(f => matchVerdict(f, 'NICHE')).length,
      PARK: all.filter(f => matchVerdict(f, 'PARK')).length,
    };

    const benchCountries = [...new Set(benches.map(b => b.country))].sort();
    const laneModes = [...new Set(lanes.map(fl => fl.mode))].sort();
    let viewMode = opts.view || 'families'; // families | skus | retail | freight
    let activeV = 'ALL';
    let subCoF = '';
    let subModeF = '';

    modalBody.innerHTML = `
      <div class="m-toolbar">
        <div class="pill-row" id="fmViewSwitch">
          <button type="button" class="btn-sm ${viewMode==='families'?'btn-solid':''}" data-fmv="families">14 Families</button>
          <button type="button" class="btn-sm ${viewMode==='skus'?'btn-solid':''}" data-fmv="skus">29 SKUs</button>
          <button type="button" class="btn-sm ${viewMode==='retail'?'btn-solid':''}" data-fmv="retail">${benches.length} Retail Prices</button>
          <button type="button" class="btn-sm ${viewMode==='freight'?'btn-solid':''}" data-fmv="freight">${lanes.length} Freight Lanes</button>
        </div>
        <div class="search-wrap">
          <svg class="search-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          <input type="search" id="fmQ" placeholder="Search product, retailer, port, HS code, EXW, notes...">
        </div>
        <div class="pill-row" id="fmVerdicts" ${viewMode==='retail'||viewMode==='freight'?'hidden':''}>
          <button type="button" class="btn-sm btn-solid" data-fv="ALL">All (${counts.ALL})</button>
          <button type="button" class="btn-sm" data-fv="GO">GO (${counts.GO})</button>
          <button type="button" class="btn-sm" data-fv="CAUTION">CAUTION (${counts.CAUTION})</button>
          <button type="button" class="btn-sm" data-fv="NICHE">NICHE (${counts.NICHE})</button>
          <button type="button" class="btn-sm" data-fv="PARK">PARK (${counts.PARK})</button>
        </div>
        <select id="fmSubCo" ${viewMode!=='retail'?'hidden':''}>
          <option value="">All Retail Countries (${benchCountries.length})</option>
          ${benchCountries.map(cn => `<option value="${esc(cn)}">${esc(cn)}</option>`).join('')}
        </select>
        <select id="fmSubMode" ${viewMode!=='freight'?'hidden':''}>
          <option value="">All Freight Modes</option>
          ${laneModes.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join('')}
        </select>
      </div>
      <div class="m-status-row">
        <span id="fmCount"></span>
        <div style="display:flex;gap:6px">
          <button type="button" class="btn-sm btn-solid" id="fmOpenHm">Open 14&times;29 Heatmap</button>
          <button type="button" class="btn-sm" id="fmClear">Clear</button>
        </div>
      </div>
      <div class="fam-scroll">
        <table>
          <thead id="fmHead"></thead>
          <tbody id="fmBody"></tbody>
        </table>
      </div>`;

    let rows = all;
    const paint = () => {
      const q = document.getElementById('fmQ').value.trim().toLowerCase();
      const famTable = document.querySelector('.fam-scroll table');
      if (famTable) famTable.dataset.view = viewMode;
      document.getElementById('fmVerdicts').hidden = viewMode === 'retail' || viewMode === 'freight';
      document.getElementById('fmSubCo').hidden = viewMode !== 'retail';
      document.getElementById('fmSubMode').hidden = viewMode !== 'freight';
      document.getElementById('fmClear').disabled = !(q || activeV !== 'ALL' || subCoF || subModeF);

      if (viewMode === 'families') {
        rows = all.filter(f => matchVerdict(f, activeV) && (!q || f._search.includes(q)));
        document.getElementById('fmCount').textContent = `${rows.length} / ${all.length} product families`;
        document.getElementById('fmHead').innerHTML = '<tr><th>Verdict</th><th>Product Family</th><th>HS</th><th>EXW (USD)</th><th>Margin Signal</th><th>Monthly Rates ($/Mo)</th><th>Vendor BoLs &amp; Action</th></tr>';
        document.getElementById('fmBody').innerHTML = rows.map(f => {
          const v = String(f.verdict || '').toUpperCase();
          const dotCol = (v.includes('PARK') || v.includes('AVOID')) ? '#ef4444' : v.includes('CAUTION') ? '#f59e0b' : v.startsWith('GO') ? '#22c55e' : '#a3a3a3';
          const yoyNum = parseFloat(f.india_yoy_pct);
          const yoyTxt = Number.isFinite(yoyNum) ? `${yoyNum >= 0 ? '+' : ''}${f.india_yoy_pct}%` : f.india_yoy_pct;
          return `<tr>
            <td style="white-space:nowrap"><span class="tag"><span class="tag-dot" style="background:${dotCol}"></span>${esc(f.verdict)}</span></td>
            <td><b>${esc(f.family)}</b></td>
            <td class="mono">${esc(f.hs_proxy)}</td>
            <td class="mono" style="white-space:nowrap">${esc(f.exw_range)}</td>
            <td style="font-size:11.5px"><b>${esc(f.margin_tier)}</b><div style="color:var(--muted);font-size:10.5px">${esc(f.margin_note)}</div></td>
            <td class="mono" style="white-space:nowrap;font-size:11px">
              <div><b style="color:#fff">29-Mkt: $${Number(f.top29_world_monthly_m || 0).toFixed(1)}M/mo</b></div>
              <div style="color:var(--muted)">IN: $${Number(f.india_monthly_m || 0).toFixed(2)}M/mo (${esc(yoyTxt)})</div>
              <div style="color:#22c55e">Top: ${esc(f.top_monthly_country)} $${Number(f.top_monthly_country_m || 0).toFixed(1)}M/mo</div>
            </td>
            <td style="max-width:300px;font-size:11.5px">
              <div style="margin-bottom:4px"><button type="button" class="btn-sm btn-solid" data-fm-vf="${esc(f.family_id)}">${f.vendor_flow_count || 0} Vendor BoLs (${f.china_vendor_count || 0} CN) &rarr;</button></div>
              <div style="color:var(--muted)"><b style="color:#fff">Action:</b> ${esc(f.recommended_action)}</div>
            </td>
          </tr>`;
        }).join('') || '<tr><td colspan="7" class="empty-cell">No product families match these filters.</td></tr>';
        document.getElementById('fmBody').querySelectorAll('[data-fm-vf]').forEach(b => {
          b.onclick = () => openModal('vendor_rates', { tab: 'vendors', family: b.dataset.fmVf });
        });
      } else if (viewMode === 'skus') {
        rows = skus.filter(p => matchVerdict(p, activeV) && (!q || p._search.includes(q)));
        document.getElementById('fmCount').textContent = `${rows.length} / ${skus.length} priced SKUs`;
        document.getElementById('fmHead').innerHTML = '<tr><th>#</th><th>Product SKU</th><th>EXW INR</th><th>EXW USD</th><th>Rec. HS</th><th>HS Audit</th><th>Verdict</th><th>2025 Exp</th><th>Market Comment</th></tr>';
        document.getElementById('fmBody').innerHTML = rows.map(p => {
          const v = String(p.verdict || '').toUpperCase();
          const dotCol = (v.includes('PARK') || v.includes('AVOID')) ? '#ef4444' : v.includes('CAUTION') ? '#f59e0b' : v.startsWith('GO') ? '#22c55e' : '#a3a3a3';
          return `<tr>
            <td class="mono">${esc(p.sno)}</td>
            <td><b>${esc(p.product)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(p.family)}</div></td>
            <td class="mono">&#8377;${esc(p.exw_inr)}</td>
            <td class="mono">$${Number(p.exw_usd).toFixed(2)}</td>
            <td class="mono">${esc(p.hs_recommended)}</td>
            <td><span class="tag">${esc(p.hs_status)}</span></td>
            <td style="white-space:nowrap"><span class="tag"><span class="tag-dot" style="background:${dotCol}"></span>${esc(p.verdict)}</span></td>
            <td class="mono">$${esc(p.india_2025_exports_usdm)}M (${esc(p.india_yoy_pct)}%)</td>
            <td style="max-width:280px;font-size:11px;color:var(--muted)">${esc(p.comment)}</td>
          </tr>`;
        }).join('') || '<tr><td colspan="9" class="empty-cell">No SKUs match these filters.</td></tr>';
      } else if (viewMode === 'retail') {
        rows = benches.filter(b => (!subCoF || b.country === subCoF) && (!q || b._search.includes(q)));
        document.getElementById('fmCount').textContent = `${rows.length} / ${benches.length} verified retail price benchmarks across ${benchCountries.length} launch markets`;
        document.getElementById('fmHead').innerHTML = '<tr><th>Grd</th><th>Country</th><th>Family</th><th>Retailer / Brand</th><th>Product Listing</th><th>Local Price</th><th>Per-Unit USD</th><th>EXW Markup &amp; Notes</th></tr>';
        document.getElementById('fmBody').innerHTML = rows.map(b => {
          const u = safeUrl(b.source_url);
          return `<tr>
            <td><span class="tag ${gradeTagClass(b.grade)}">${esc(b.grade)}</span></td>
            <td style="white-space:nowrap">${esc(b.country)}</td>
            <td class="mono">${esc(b.family_id)}</td>
            <td><b>${esc(b.retailer_or_brand)}</b></td>
            <td style="max-width:240px">${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(b.product_title)}</a>` : esc(b.product_title)}</td>
            <td class="mono" style="white-space:nowrap">${esc(b.currency)} ${esc(b.retail_price_local)} (${esc(b.pack_qty)}u)</td>
            <td class="mono"><b style="color:#22c55e">$${b.per_unit_usd_num.toFixed(2)}</b></td>
            <td style="max-width:280px;font-size:11px;color:var(--muted)">${esc(b.notes)}</td>
          </tr>`;
        }).join('') || '<tr><td colspan="8" class="empty-cell">No retail benchmarks match filters.</td></tr>';
      } else {
        rows = lanes.filter(fl => (!subModeF || fl.mode === subModeF) && (!q || fl._search.includes(q)));
        document.getElementById('fmCount').textContent = `${rows.length} / ${lanes.length} India-origin spot sea & air freight quotes (Dec 2026)`;
        document.getElementById('fmHead').innerHTML = '<tr><th>Grd</th><th>Origin Port</th><th>Destination</th><th>Mode</th><th>Transit</th><th>Indicative USD</th><th>Unit Basis</th><th>Carrier / Sourcing Notes</th></tr>';
        document.getElementById('fmBody').innerHTML = rows.map(fl => {
          const u = safeUrl(fl.source_url);
          return `<tr>
            <td><span class="tag ${gradeTagClass(fl.grade)}">${esc(fl.grade)}</span></td>
            <td style="white-space:nowrap">${esc(fl.origin_port)}</td>
            <td><b>${esc(fl.dest_country)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(fl.dest_port)}</div></td>
            <td style="white-space:nowrap"><span class="tag">${esc(fl.mode)}</span></td>
            <td class="mono" style="white-space:nowrap">${esc(fl.transit_days)}d</td>
            <td class="mono"><b style="color:#fff">$${esc(fl.indicative_rate_usd)}</b></td>
            <td style="font-size:11px">${esc(fl.unit_basis)}</td>
            <td style="max-width:300px;font-size:11px;color:var(--muted)">${esc(fl.notes)} ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Src</a>` : ''}</td>
          </tr>`;
        }).join('') || '<tr><td colspan="8" class="empty-cell">No freight lanes match filters.</td></tr>';
      }
    };

    document.getElementById('fmQ').oninput = paint;
    document.getElementById('fmSubCo').onchange = e => { subCoF = e.target.value; paint(); };
    document.getElementById('fmSubMode').onchange = e => { subModeF = e.target.value; paint(); };
    document.getElementById('fmOpenHm').onclick = () => openModal('heatmap');
    document.querySelectorAll('#fmViewSwitch [data-fmv]').forEach(b => {
      b.onclick = () => {
        viewMode = b.dataset.fmv;
        document.querySelectorAll('#fmViewSwitch [data-fmv]').forEach(x => x.classList.toggle('btn-solid', x.dataset.fmv === viewMode));
        paint();
      };
    });
    document.querySelectorAll('#fmVerdicts [data-fv]').forEach(b => {
      b.onclick = () => {
        activeV = b.dataset.fv;
        document.querySelectorAll('#fmVerdicts [data-fv]').forEach(x => x.classList.toggle('btn-solid', x.dataset.fv === activeV));
        paint();
      };
    });
    document.getElementById('fmClear').onclick = () => {
      activeV = 'ALL';
      subCoF = '';
      subModeF = '';
      document.getElementById('fmSubCo').value = '';
      document.getElementById('fmSubMode').value = '';
      document.getElementById('fmQ').value = '';
      document.querySelectorAll('#fmVerdicts [data-fv]').forEach(x => x.classList.toggle('btn-solid', x.dataset.fv === 'ALL'));
      paint();
    };
    paint();
  }

  async function renderSourcesModal(opts = {}) {
    modalTitle.textContent = 'Evidence Register (Loading Verified URLs…)';
    modalSub.textContent = 'Primary government, customs, chamber, retail, freight & trade sources rated Grade A-D';
    modalBody.innerHTML = '<div class="empty-cell">Loading evidence register&hellip;</div>';
    if (!lazySources) {
      lazySources = await fetch('/data/sources.json').then(r => r.json());
      lazySources.forEach(s => {
        s._origins = String(s.origin || '').split(',').map(x => x.trim()).filter(Boolean);
        s._search = `${s.url} ${s.domain} ${s.title} ${s.what_it_shows} ${s.origin}`.toLowerCase();
      });
    }
    modalTitle.textContent = `Evidence Register (${lazySources.length} Unique Verified URLs)`;

    const gradeCounts = {};
    const originCounts = {};
    lazySources.forEach(s => {
      gradeCounts[s.grade] = (gradeCounts[s.grade] || 0) + 1;
      s._origins.forEach(og => { originCounts[og] = (originCounts[og] || 0) + 1; });
    });
    const origins = Object.keys(originCounts).sort();

    let page = 1;
    const per = 60;
    let currentFiltered = lazySources;

    modalBody.innerHTML = `
      <div class="m-toolbar">
        <div class="search-wrap">
          <svg class="search-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          <input type="search" id="srQ" placeholder="Search URL, domain, title, evidence claim...">
        </div>
        <select id="srG">
          <option value="">All Grades (${lazySources.length})</option>
          ${['A', 'B', 'C', 'D'].map(g => `<option value="${g}">Grade ${g} (${gradeCounts[g] || 0})</option>`).join('')}
        </select>
        <select id="srO">
          <option value="">All Origin Dossiers</option>
          ${origins.map(o => `<option value="${esc(o)}">${esc(DOSSIER_LABELS[o] || humanize(o))} (${originCounts[o]})</option>`).join('')}
        </select>
      </div>
      <div class="m-status-row">
        <span id="srInfo"></span>
        <div class="m-pager">
          <button type="button" class="btn-sm" id="srClear">Clear</button>
          <button type="button" class="btn-sm" id="srPrev">&larr; Prev</button>
          <button type="button" class="btn-sm" id="srNext">Next &rarr;</button>
        </div>
      </div>
      <div class="data-table-wrap">
        <table>
          <thead><tr><th>Grade</th><th>Domain &amp; Origin</th><th>Title / Evidence</th><th>URL</th></tr></thead>
          <tbody id="srBody"></tbody>
        </table>
      </div>`;

    if (opts.origin) document.getElementById('srO').value = opts.origin;

    const paint = () => {
      const q = document.getElementById('srQ').value.trim().toLowerCase();
      const g = document.getElementById('srG').value;
      const o = document.getElementById('srO').value;

      currentFiltered = lazySources.filter(s => (!g || s.grade === g) && (!o || s._origins.includes(o)) && (!q || s._search.includes(q)));
      const pages = Math.max(1, Math.ceil(currentFiltered.length / per));
      if (page > pages) page = pages;
      const slice = currentFiltered.slice((page - 1) * per, page * per);

      document.getElementById('srInfo').textContent = `${currentFiltered.length} / ${lazySources.length} · Page ${page}/${pages}`;
      document.getElementById('srPrev').disabled = page <= 1;
      document.getElementById('srNext').disabled = page >= pages;
      document.getElementById('srClear').disabled = !(q || g || o);

      const tbody = document.getElementById('srBody');
      tbody.innerHTML = slice.map(s => {
        const u = safeUrl(s.url);
        const origTags = s._origins.map(og => `<span class="tag">${esc(og.replace(/_/g, ' '))}</span>`).join(' ');
        return `<tr>
          <td><span class="tag ${gradeTagClass(s.grade)}">${esc(s.grade || '?')}</span></td>
          <td style="white-space:nowrap">
            <div style="font-weight:600;color:#fff">${esc(s.domain)}</div>
            <div style="display:flex;gap:3px;flex-wrap:wrap;margin-top:3px">${origTags}</div>
          </td>
          <td style="max-width:410px"><b>${esc(s.title)}</b><div style="font-size:11px;color:var(--muted);margin-top:2px">${esc(s.what_it_shows)}</div></td>
          <td style="word-break:break-all;max-width:280px;font-size:11px" class="mono">
            ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(s.url)}</a> ${copyMiniBtn(u, 'copy')}` : esc(s.url)}
          </td>
        </tr>`;
      }).join('') || '<tr><td colspan="4" class="empty-cell">No sources match these filters.</td></tr>';

      tbody.querySelectorAll('[data-copy]').forEach(b => { b.onclick = () => copyText(b.dataset.copy, b); });
    };

    document.getElementById('srQ').oninput = () => { page = 1; paint(); };
    document.getElementById('srG').onchange = () => { page = 1; paint(); };
    document.getElementById('srO').onchange = () => { page = 1; paint(); };
    document.getElementById('srPrev').onclick = () => { if (page > 1) { page--; paint(); } };
    document.getElementById('srNext').onclick = () => { page++; paint(); };
    document.getElementById('srClear').onclick = () => {
      document.getElementById('srQ').value = '';
      document.getElementById('srG').value = '';
      document.getElementById('srO').value = '';
      page = 1;
      paint();
    };
    paint();
  }

  async function renderDossiersModal(opts = {}) {
    modalTitle.textContent = 'Full Country, Emerging & Margin Dossiers';
    modalSub.textContent = 'Formatted export research briefs with in-document search & match jumping (view-only)';
    modalBody.innerHTML = '<div class="empty-cell">Loading dossiers&hellip;</div>';
    if (!lazyDossiers) {
      lazyDossiers = await fetch('/data/dossiers.json').then(r => r.json());
    }
    const keys = Object.keys(lazyDossiers);
    modalTitle.textContent = `Full Country, Emerging & Margin Dossiers (${keys.length})`;
    let currentKey = (opts.key && lazyDossiers[opts.key]) ? opts.key : keys[0];
    let matchIndex = 0;
    let totalMatches = 0;

    modalBody.innerHTML = `
      <div class="dossier-tabs" id="dsTabs">
        ${keys.map(k => `<button type="button" class="dossier-tab ${k === currentKey ? 'active' : ''}" data-ds-k="${esc(k)}">${esc(lazyDossiers[k].label)}</button>`).join('')}
      </div>
      <div class="m-toolbar">
        <div class="search-wrap">
          <svg class="search-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          <input type="search" id="dsFind" placeholder="Search & highlight inside this dossier...">
        </div>
        <span id="dsMatchInfo" class="mono" style="color:var(--muted);font-size:11px"></span>
        <button type="button" class="btn-sm" id="dsPrev" disabled>&uarr;</button>
        <button type="button" class="btn-sm" id="dsNext" disabled>&darr;</button>
      </div>
      <article class="md-doc" id="dsPre"></article>`;

    const focusMatch = (idx) => {
      const marks = modalBody.querySelectorAll('#dsPre mark');
      if (!marks.length) return;
      matchIndex = (idx + marks.length) % marks.length;
      marks.forEach((m, i) => m.classList.toggle('current', i === matchIndex));
      marks[matchIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
      document.getElementById('dsMatchInfo').textContent = `${matchIndex + 1} / ${marks.length} matches`;
    };

    const paint = () => {
      const d = lazyDossiers[currentKey];
      const q = document.getElementById('dsFind').value.trim();
      const docEl = document.getElementById('dsPre');
      docEl.innerHTML = renderMarkdown(d.text);

      if (!q) {
        totalMatches = 0;
        const lines = d.text.split('\n').length;
        document.getElementById('dsMatchInfo').textContent = `${lines} lines · ${(d.text.length / 1024).toFixed(1)} KB`;
        document.getElementById('dsPrev').disabled = true;
        document.getElementById('dsNext').disabled = true;
      } else {
        const cnt = highlightMatchesInContainer(docEl, q);
        totalMatches = cnt;
        document.getElementById('dsPrev').disabled = cnt === 0;
        document.getElementById('dsNext').disabled = cnt === 0;
        if (cnt > 0) {
          matchIndex = 0;
          focusMatch(0);
        } else {
          document.getElementById('dsMatchInfo').textContent = '0 matches';
        }
      }
      document.querySelectorAll('#dsTabs .dossier-tab').forEach(b => b.classList.toggle('active', b.dataset.dsK === currentKey));
    };

    document.querySelectorAll('#dsTabs .dossier-tab').forEach(b => {
      b.onclick = () => {
        currentKey = b.dataset.dsK;
        paint();
        document.getElementById('dsPre').scrollTop = 0;
      };
    });
    document.getElementById('dsFind').oninput = paint;
    document.getElementById('dsPrev').onclick = () => { if (totalMatches) focusMatch(matchIndex - 1); };
    document.getElementById('dsNext').onclick = () => { if (totalMatches) focusMatch(matchIndex + 1); };
    paint();
  }

  function renderAuditModal() {
    const items = atlas.audit_claims || [];
    modalTitle.textContent = `Claims Verification & Fact-Check Audit (${items.length})`;
    modalSub.textContent = `Verified V2 register (${atlas.contacts.length} orgs · 609 WITS cells · ${(atlas.price_benchmarks||[]).length} retail prices) + Gemini share audit`;
    modalBody.innerHTML = `
      <div class="m-status-row">
        <span>Shows every earlier RUDHO claim corrected, contradicted, or confirmed against WITS 2025 &amp; official Dec 2026 sources.</span>
      </div>
      <div class="data-table-wrap">
        <table>
          <thead><tr><th>Status</th><th>Grd</th><th>Topic</th><th>Earlier / Input Claim</th><th>Verified Reality (Dec 2026)</th><th>Action</th></tr></thead>
          <tbody>
            ${items.map(it => {
              const st = it.status.toLowerCase();
              const dotCol = st.includes('contradict') || st.includes('removed') || st.includes('unsupported') ? '#ef4444'
                : st.includes('confirm') ? '#22c55e' : '#f59e0b';
              return `<tr>
                <td style="white-space:nowrap"><span class="tag"><span class="tag-dot" style="background:${dotCol}"></span>${esc(it.status)}</span></td>
                <td><span class="tag ${gradeTagClass(it.grade)}">${esc(it.grade)}</span></td>
                <td><b>${esc(it.topic)}</b></td>
                <td style="max-width:210px;font-size:11.5px;color:var(--muted)">${esc(it.earlier)}</td>
                <td style="max-width:340px;font-size:11.5px">${esc(it.verified)}</td>
                <td style="max-width:250px;font-size:11.5px;color:var(--ink-2)">${esc(it.action)}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function initIntelligenceModules() {
    const ctx = {
      atlas,
      getAtlas: () => atlas,
      getSelectedCountry: () => selectedCountry,
      getSelectedFamilyId: () => (atlas.families && atlas.families[0] && atlas.families[0].family_id) || '',
      getCountries: () => atlas.countries || [],
      getFamilies: () => atlas.families || [],
      getHeatmapCell: (familyId, iso3) => (atlas.heatmap && atlas.heatmap.cells ? atlas.heatmap.cells[`${familyId}__${String(iso3).toUpperCase()}`] : null),
      getFilters,
      selectCountryByName: (name) => { const c = countryByName.get(name); if (c) selectCountry(c, true, true); },
      selectCountryByIso3: (iso3) => { const c = atlas.countries.find(x => x.iso3 === iso3); if (c) selectCountry(c, true, true); },
      openModal: (kind, opts) => {
        if (kind && typeof kind === 'object' && kind.title) {
          // research.js legacy signature fallback
          modalTitle.textContent = kind.title;
          modalSub.textContent = kind.sub || '';
          modalBody.innerHTML = `<div class="ov-scroll">${kind.content || ''}</div>`;
          backdrop.classList.add('open'); setActiveDock(null); syncPanelBackdrop();
          return;
        }
        if (typeof kind === 'string' && MODAL_ROUTE_MAP[kind]) return openModal(kind, opts || {}, true);
        if (typeof kind === 'string' && countryByName.get(kind)) { selectCountry(countryByName.get(kind), true, true); return; }
        return openModal('tools', {}, true);
      },
      closeModal: () => closeModal(true),
      setRoute,
      esc,
      copyText,
      slugify,
      fmtDate: (v) => v || '',
      sourcesLoader: async () => { if (!lazySources) lazySources = await (await fetch('/data/sources.json')).json(); window.__RUDHO_SOURCES__ = lazySources; return lazySources; },
      dossiersLoader: async () => { if (!lazyDossiers) lazyDossiers = await (await fetch('/data/dossiers.json')).json(); return lazyDossiers; },
    };
    window.atlasData = atlas;
    window.__RUDHO__ = { atlas, ctx };
    window.__RUDHO_ATLAS__ = atlas;
    window.__RUDHO_SOURCES__ = lazySources;
    window.dispatchEvent(new CustomEvent('rudho:atlas-ready', { detail: ctx }));
    try { window.RudhoDecision && window.RudhoDecision.init(ctx); } catch (e) { console.error('Decision init failed', e); }
    try { window.RudhoResearch && window.RudhoResearch.init(ctx); } catch (e) { console.error('Research init failed', e); }
    try { window.RudhoWorkflow && window.RudhoWorkflow.init(ctx); } catch (e) { console.error('Workflow init failed', e); }
  }

  function renderToolsModal(opts = {}) {
    modalTitle.textContent = 'Action Tools';
    modalSub.textContent = 'Decision engine, buyer shortlist, watchlist, research brief, and global search.';
    const c = selectedCountry;
    const fam = (atlas.families || [])[0];
    modalBody.innerHTML = `
      <div class="ov-scroll">
        <div class="ov-kpi-grid">
          <div class="ov-kpi"><b>${atlas.countries.length}</b><span>Markets</span></div>
          <div class="ov-kpi"><b>${atlas.contacts.length}</b><span>Buyer Contacts</span></div>
          <div class="ov-kpi"><b>${atlas.vendor_flows.length}</b><span>Named Vendors</span></div>
          <div class="ov-kpi"><b>${(atlas.meta.summary && atlas.meta.summary.sources_combined_unique) || 1616}</b><span>Sources</span></div>
        </div>
        <div class="ov-panel">
          <div class="ov-panel-head"><h3>Decision and Research Tools</h3></div>
          <div class="action-bar" style="padding:12px;flex-wrap:wrap;gap:8px">
            <button type="button" class="btn-sm btn-solid" id="toolOpenDecision">Opportunity Score + Calculator</button>
            <button type="button" class="btn-sm" id="toolOpenShortlist">Buyer Shortlist / CSV</button>
            <button type="button" class="btn-sm" id="toolOpenWatchlist">Watchlist + Alerts</button>
            <button type="button" class="btn-sm" id="toolOpenBrief">Research Brief / Export</button>
            <button type="button" class="btn-sm" id="toolOpenAsk">Ask the Atlas</button>
            <button type="button" class="btn-sm" id="toolOpenMethod">Research Methodology</button>
          </div>
        </div>
        <div class="ov-panel">
          <div class="ov-panel-head"><h3>Context</h3><span style="color:var(--muted);font-size:10px">Selected market and default product</span></div>
          <div style="padding:12px;color:var(--muted);font-size:12px;line-height:1.6">
            <div><b style="color:var(--ink)">Market:</b> ${esc(c ? c.country : 'None selected (uses global defaults)')}</div>
            <div style="margin-top:4px"><b style="color:var(--ink)">Default family:</b> ${esc(fam ? fam.family : 'N/A')}</div>
            <div style="margin-top:8px">Use Decision for scoring, landed cost, and corridor comparison. Use Shortlist for ranked buyer outreach with CSV export. Use Watchlist for saved markets/corridors and change review. Use Brief for printable evidence-backed country packs. Use Ask for cross-dataset search.</div>
          </div>
        </div>
      </div>`;
    const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    bind('toolOpenDecision', () => openModal('decision', {}, true));
    bind('toolOpenShortlist', () => { closeModal(false); window.RudhoWorkflow && window.RudhoWorkflow.openBuyerShortlist({ country: c ? c.country : 'all', familyId: fam ? fam.family_id : '', commercialOnly: true }); setRoute('/shortlist', true); });
    bind('toolOpenWatchlist', () => { closeModal(false); window.RudhoWorkflow && window.RudhoWorkflow.openWatchlist({}); setRoute('/watchlist', true); });
    bind('toolOpenBrief', () => { closeModal(false); window.RudhoWorkflow && window.RudhoWorkflow.openBriefBuilder({ country: c ? c.country : (atlas.countries[0] && atlas.countries[0].country), familyId: fam ? fam.family_id : '' }); setRoute('/brief', true); });
    bind('toolOpenAsk', () => { closeModal(false); window.RudhoWorkflow && window.RudhoWorkflow.openAskAtlas({}); setRoute('/ask', true); });
    bind('toolOpenMethod', () => { closeModal(false); window.RudhoResearch && window.RudhoResearch.openMethodologyModal({}); setRoute('/methodology', true); });
  }

  function renderDecisionModal(opts = {}) {
    modalTitle.textContent = 'Decision Engine';
    modalSub.textContent = 'Opportunity scoring, landed-cost simulator, and corridor comparison from live atlas data.';
    modalBody.innerHTML = `
      <div class="ov-scroll">
        <div class="action-bar" style="padding:0 0 10px 0;flex-wrap:wrap;gap:8px">
          <button type="button" class="btn-sm btn-solid" id="decTabScore">Opportunity Score</button>
          <button type="button" class="btn-sm" id="decTabCalc">Landed Cost</button>
          <button type="button" class="btn-sm" id="decTabCompare">Compare Corridors</button>
          <button type="button" class="btn-sm" id="decTabEvidence">Evidence Pack</button>
          <button type="button" class="btn-sm" id="decOpenBrief">Build Brief</button>
        </div>
        <div id="rd-score-mount" style="margin-bottom:12px"></div>
        <div id="rd-calculator-mount" style="margin-bottom:12px;display:none"></div>
        <div id="rd-compare-mount" style="margin-bottom:12px;display:none"></div>
        <div id="researchEvidenceMount" style="display:none"></div>
      </div>`;
    const country = selectedCountry || atlas.countries.find(c => c.iso3 === 'AUS') || atlas.countries[0];
    const familyId = opts.familyId || (atlas.families[0] && atlas.families[0].family_id) || '';
    const show = (which) => {
      ['Score','Calc','Compare','Evidence'].forEach(k => {
        const sec = {Score:'rd-score-mount',Calc:'rd-calculator-mount',Compare:'rd-compare-mount',Evidence:'researchEvidenceMount'}[k];
        const btn = document.getElementById('decTab' + k);
        const el = document.getElementById(sec);
        const on = k === which;
        if (el) el.style.display = on ? '' : 'none';
        if (btn) btn.classList.toggle('btn-solid', on);
      });
    };
    document.getElementById('decTabScore').onclick = () => show('Score');
    document.getElementById('decTabCalc').onclick = () => show('Calc');
    document.getElementById('decTabCompare').onclick = () => show('Compare');
    document.getElementById('decTabEvidence').onclick = async () => {
      show('Evidence');
      const mount = document.getElementById('researchEvidenceMount');
      if (window.RudhoResearch && mount) {
        mount.innerHTML = '<div class="empty-cell">Loading evidence pack...</div>';
        try { await window.RudhoResearch.renderEvidencePack(mount, { country, familyId, lastVisitKey: 'rudho_atlas_v4_last_visit' }); }
        catch (e) { mount.innerHTML = '<div class="empty-cell">Evidence pack unavailable.</div>'; console.error(e); }
      }
    };
    document.getElementById('decOpenBrief').onclick = () => {
      closeModal(false);
      if (window.RudhoWorkflow) window.RudhoWorkflow.openBriefBuilder({ country: country ? country.country : '', familyId });
      setRoute('/brief', true);
    };
    if (window.RudhoDecision) {
      try {
        window.RudhoDecision.renderScoreCard(document.getElementById('rd-score-mount'), country, familyId);
        window.RudhoDecision.renderCalculator(document.getElementById('rd-calculator-mount'), { country, familyId });
        window.RudhoDecision.renderCompare(document.getElementById('rd-compare-mount'), { familyId, countries: [country && country.iso3, 'GBR', 'ARE', 'USA'].filter(Boolean).slice(0,4) });
      } catch (e) { console.error('Decision render failed', e); modalBody.insertAdjacentHTML('beforeend', '<div class="empty-cell">Decision module could not render.</div>'); }
    } else {
      document.getElementById('rd-score-mount').innerHTML = '<div class="empty-cell">Decision module not loaded.</div>';
    }
    show(opts.tab === 'compare' ? 'Compare' : opts.tab === 'calc' ? 'Calc' : opts.tab === 'evidence' ? 'Evidence' : 'Score');
    if (opts.tab === 'evidence') document.getElementById('decTabEvidence').click();
  }

  function renderMethodologyModal(opts = {}) {
    closeModal(false);
    if (window.RudhoResearch) window.RudhoResearch.openMethodologyModal(opts);
  }

  // Unified Main Navigation & /endpoint Router
  const REGION_ROUTES = {
    '/': { region: 'all', center: [-62, -16], zoom: 1.0 },
    '/atlas': { region: 'all', center: [-62, -16], zoom: 1.0 },
    '/america': { region: 'North America', center: [99, -43], zoom: 1.25 },
    '/north-america': { region: 'North America', center: [99, -43], zoom: 1.25 },
    '/anglosphere': { region: 'Anglosphere', center: [-110, 10], zoom: 1.0 },
    '/europe': { region: 'EU Core & CH', center: [-10, -50], zoom: 1.55 },
    '/eu': { region: 'EU Core & CH', center: [-10, -50], zoom: 1.55 },
    '/gulf': { region: 'Gulf & Indian Ocean', center: [-56, -20], zoom: 1.45 },
    '/apac': { region: 'APAC & Africa', center: [-88, 2], zoom: 1.05 },
    '/emerging': { region: 'Emerging 14', center: [-25, -12], zoom: 0.92 },
  };
  const COUNTRY_ALIASES = {
    usa: 'United States',
    us: 'United States',
    uk: 'United Kingdom',
    uae: 'United Arab Emirates',
    nz: 'New Zealand',
    korea: 'South Korea',
    'czech-republic': 'Czechia',
  };

  function syncRegionRoutePills(region) {
    document.querySelectorAll('#regionRoutes .reg-route').forEach(b => {
      b.classList.toggle('active', b.dataset.region === region);
    });
  }

  function applyRoute(rawPath, push = false) {
    if (!atlas) return;
    const path = ('/' + String(rawPath || '').replace(/^\/+|\/+$/g, '')).toLowerCase() || '/';
    if (push) setRoute(path === '/' ? '/atlas' : path);
    else setRoute(path === '/' ? '/atlas' : path, true);

    // 1. Modal endpoints
    const modalMatch = Object.entries(MODAL_ROUTE_MAP).find(([, route]) => route === path);
    if (modalMatch) {
      const kind = modalMatch[0];
      if (kind === 'watchlist' || kind === 'shortlist' || kind === 'brief' || kind === 'ask') {
        backdrop.classList.remove('open');
        setActiveDock(null);
        syncPanelBackdrop();
        if (kind === 'watchlist') window.RudhoWorkflow && window.RudhoWorkflow.openWatchlist({});
        if (kind === 'shortlist') window.RudhoWorkflow && window.RudhoWorkflow.openBuyerShortlist({ country: selectedCountry ? selectedCountry.country : 'all', commercialOnly: true });
        if (kind === 'brief') window.RudhoWorkflow && window.RudhoWorkflow.openBriefBuilder({ country: selectedCountry ? selectedCountry.country : (atlas.countries[0] && atlas.countries[0].country), familyId: (atlas.families[0] && atlas.families[0].family_id) || '' });
        if (kind === 'ask') window.RudhoWorkflow && window.RudhoWorkflow.openAskAtlas({});
        setRoute(path, true);
        return;
      }
      if (kind === 'methodology') {
        backdrop.classList.remove('open');
        setActiveDock(null);
        syncPanelBackdrop();
        if (window.RudhoResearch) window.RudhoResearch.openMethodologyModal({});
        setRoute(path, true);
        return;
      }
      openModal(kind, {}, false);
      return;
    }

    // Close modal when navigating to globe / region / country endpoint
    backdrop.classList.remove('open');
    setActiveDock(null);

    // 2. Region endpoints
    if (REGION_ROUTES[path]) {
      const cfg = REGION_ROUTES[path];
      document.getElementById('fRegion').value = cfg.region;
      syncRegionRoutePills(cfg.region);
      closeInspector(false);
      targetRotation = [cfg.center[0], cfg.center[1], 0];
      targetZoom = cfg.zoom;
      if (path !== '/' && path !== '/atlas') {
        autoSpin = false;
        document.getElementById('btnSpin').classList.remove('active');
      }
      recomputeAndRenderUI();
      return;
    }

    // 3. Country endpoints (/united-states, /uk, /germany, /country/japan, etc.)
    const slug = path.replace(/^\/country\//, '').replace(/^\//, '');
    const aliasName = COUNTRY_ALIASES[slug];
    const matchCountry = aliasName
      ? countryByName.get(aliasName)
      : atlas.countries.find(c => slugify(c.country) === slug || c.iso3.toLowerCase() === slug);

    if (matchCountry) {
      document.getElementById('fRegion').value = 'all';
      syncRegionRoutePills('all');
      recomputeAndRenderUI();
      selectCountry(matchCountry, true, false);
      return;
    }

    // Fallback to /atlas
    setRoute('/atlas', true);
  }

  window.addEventListener('popstate', () => applyRoute(window.location.pathname, false));

  document.getElementById('brandHome').onclick = e => {
    e.preventDefault();
    applyRoute('/atlas', true);
  };

  document.querySelectorAll('#mainNav .nav-btn').forEach(b => {
    b.onclick = () => {
      const route = b.dataset.route || '/atlas';
      applyRoute(route, true);
    };
  });

  document.querySelectorAll('#regionRoutes .reg-route').forEach(b => {
    b.onclick = () => applyRoute(b.dataset.route, true);
  });

  // Collapsible Advanced Filters inside sidebar
  const advBtn = document.getElementById('btnAdvFilters');
  const advDrawer = document.getElementById('advFilterDrawer');
  advBtn.onclick = () => {
    const open = advDrawer.hidden;
    advDrawer.hidden = !open;
    advBtn.setAttribute('aria-expanded', String(open));
    document.getElementById('advArrow').innerHTML = open ? '&#9652;' : '&#9662;';
  };

  // Filter wiring
  ['globalSearch', 'fFta', 'fRegion', 'fTier', 'fOrgType', 'fHasEmail', 'fHasPhone'].forEach(id => {
    document.getElementById(id).addEventListener(id === 'globalSearch' ? 'input' : 'change', recomputeAndRenderUI);
  });
  document.getElementById('clearAllFilters').onclick = resetGlobeFilters;

  document.querySelectorAll('#focusBar .focus-pill').forEach(btn => {
    btn.onclick = () => {
      focusMode = btn.dataset.focus;
      document.querySelectorAll('#focusBar .focus-pill').forEach(b => b.classList.toggle('active', b === btn));
      recomputeAndRenderUI();
    };
  });

  document.querySelectorAll('#colorModeRow .seg').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('#colorModeRow .seg').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      colorMode = btn.dataset.mode;
      updateLegend();
      renderQuickList();
    };
  });

  // Top bar actions
  document.getElementById('btnSpin').onclick = e => {
    autoSpin = !autoSpin;
    e.currentTarget.classList.toggle('active', autoSpin);
  };
  document.getElementById('btnArcs').onclick = e => {
    showArcs = !showArcs;
    e.currentTarget.classList.toggle('active', showArcs);
  };
  document.getElementById('chkLabels').onchange = e => {
    showLabels = e.target.checked;
  };
  document.getElementById('btnReset').onclick = () => {
    applyRoute('/atlas', true);
  };
  const btnTools = document.getElementById('btnTools');
  if (btnTools) btnTools.onclick = () => openModal('tools', {}, true);
  document.getElementById('zoomIn').onclick = () => { zoomFactor = Math.min(3.4, zoomFactor + 0.28); targetZoom = null; };
  document.getElementById('zoomOut').onclick = () => { zoomFactor = Math.max(0.68, zoomFactor - 0.28); targetZoom = null; };

  function syncPanelBackdrop() {
    const el = document.getElementById('panelBackdrop');
    if (!el) return;
    const filterOverlayOpen = width < 1024 && !document.getElementById('filterPanel').classList.contains('collapsed');
    const inspectorOverlayOpen = width < 1200 && document.getElementById('inspector').classList.contains('open');
    const modalOpen = backdrop && backdrop.classList.contains('open');
    const show = !modalOpen && (filterOverlayOpen || inspectorOverlayOpen);
    el.classList.toggle('show', show);
    el.setAttribute('aria-hidden', String(!show));
    document.body.classList.toggle('panel-open', show);
  }

  function setFiltersCollapsed(collapsed) {
    const panel = document.getElementById('filterPanel');
    panel.classList.toggle('collapsed', collapsed);
    panel.setAttribute('aria-hidden', String(collapsed));
    const toggle = document.getElementById('btnToggleFilters');
    toggle.classList.toggle('active', !collapsed);
    toggle.setAttribute('aria-expanded', String(!collapsed));
    if (!collapsed && width < 1024) {
      const insp = document.getElementById('inspector');
      if (insp.classList.contains('open')) closeInspector();
    }
    syncPanelBackdrop();
  }
  document.getElementById('btnToggleFilters').onclick = () => {
    setFiltersCollapsed(!document.getElementById('filterPanel').classList.contains('collapsed'));
  };
  document.getElementById('closeFilters').onclick = () => setFiltersCollapsed(true);
  const panelBackdropEl = document.getElementById('panelBackdrop');
  if (panelBackdropEl) {
    panelBackdropEl.addEventListener('click', () => {
      const filterPanel = document.getElementById('filterPanel');
      if (!filterPanel.classList.contains('collapsed')) setFiltersCollapsed(true);
      const insp = document.getElementById('inspector');
      if (insp.classList.contains('open')) closeInspector(true);
    });
  }
  window.addEventListener('resize', () => { syncPanelBackdrop(); });

  window.addEventListener('keydown', e => {
    const tag = document.activeElement?.tagName;
    if (e.key === 'Escape') {
      if (backdrop.classList.contains('open')) closeModal();
      else if (document.getElementById('inspector').classList.contains('open')) closeInspector();
      else if (width < 1024 && !document.getElementById('filterPanel').classList.contains('collapsed')) setFiltersCollapsed(true);
      return;
    }
    if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'A'].includes(tag)) return;
    if (e.code === 'Space') {
      e.preventDefault();
      autoSpin = !autoSpin;
      document.getElementById('btnSpin').classList.toggle('active', autoSpin);
    } else if (e.key.toLowerCase() === 'r') {
      targetRotation = DEFAULT_ROTATION.slice();
      targetZoom = 1.0;
    } else if (e.key === '/' && !activeModalKind) {
      e.preventDefault();
      setFiltersCollapsed(false);
      document.getElementById('globalSearch').focus();
    }
  });

  // Boot
  Promise.all([
    fetch('/vendor/countries-110m.json').then(r => r.json()),
    fetch('/data/atlas.json').then(r => r.json()),
  ]).then(([world, data]) => {
    atlas = data;
    landFeatures = topojson.feature(world, world.objects.countries).features;
    const origin = atlas.meta.origin;

    contactsByCountry = new Map();
    const orgTypeCounts = {};
    for (const o of atlas.contacts) {
      o._search = `${o.org_name} ${o.country} ${o.city} ${o.org_type} ${o.email} ${o.phone} ${o.community_basis} ${o.notes} ${o.priority_tier}`.toLowerCase();
      if (!contactsByCountry.has(o.country)) contactsByCountry.set(o.country, []);
      contactsByCountry.get(o.country).push(o);
      orgTypeCounts[o.org_type] = (orgTypeCounts[o.org_type] || 0) + 1;
    }

    platformsByCountry = new Map();
    for (const p of atlas.platforms) {
      p._search = `${p.name} ${p.country} ${p.category} ${p.what_it_is} ${p.notes} ${p.url}`.toLowerCase();
      if (!platformsByCountry.has(p.country)) platformsByCountry.set(p.country, []);
      platformsByCountry.get(p.country).push(p);
    }

    for (const f of atlas.families) {
      f._search = `${f.family} ${f.hs_proxy} ${f.verdict} ${f.margin_tier} ${f.margin_note} ${f.key_market_import_shares} ${f.recommended_action} ${f.proof_headline}`.toLowerCase();
    }

    for (const p of (atlas.price_lines || [])) {
      p._search = `${p.product} ${p.family} ${p.hs_recommended} ${p.hs_status} ${p.verdict} ${p.comment}`.toLowerCase();
    }

    for (const b of (atlas.price_benchmarks || [])) {
      b._search = `${b.country} ${b.family_id} ${b.retailer_or_brand} ${b.product_title} ${b.currency} ${b.notes}`.toLowerCase();
    }

    for (const fl of (atlas.freight_lanes || [])) {
      fl._search = `${fl.origin_port} ${fl.dest_country} ${fl.dest_port} ${fl.mode} ${fl.unit_basis} ${fl.notes}`.toLowerCase();
    }

    for (const vf of (atlas.vendor_flows || [])) {
      vf._search = `${vf.family_id} ${vf.buyer_company} ${vf.buyer_country} ${vf.supplier_company} ${vf.supplier_country} ${vf.hs_code} ${vf.product_desc} ${vf.monthly_import_rate} ${vf.observed_volume_qty} ${vf.observed_value_usd} ${vf.unit_price_usd} ${vf.source_aggregator} ${vf.insight}`.toLowerCase();
    }

    for (const fb of (atlas.fob_benchmarks || [])) {
      fb._search = `${fb.family_id} ${fb.corridor} ${fb.origin_country} ${fb.dest_country} ${fb.hs_code} ${fb.product_desc} ${fb.unit_price_usd} ${fb.insight}`.toLowerCase();
    }

    for (const ev of (atlas.events || [])) {
      ev._search = `${ev.kind} ${ev.date_label} ${ev.market} ${ev.title} ${ev.city_or_scope} ${ev.impact_skus} ${ev.action_required}`.toLowerCase();
    }

    for (const c of atlas.countries) {
      c._transit = parseTransit(c.transit);
      c._interp = d3.geoInterpolate([origin.lon, origin.lat], [c.lon, c.lat]);
      c._search = `${c.country} ${c.region} ${c.subregion || ''} ${c.hub} ${c.fta} ${c.fta_label} ${c.vat} ${c.deminimis} ${c.alert} ${c.compliance} ${c.epr} ${c.ports} ${c.transit} ${c.key_marketplaces || ''}`.toLowerCase();
      countryByIso.set(c.iso, c);
      countryByName.set(c.country, c);
    }

    const orgSel = document.getElementById('fOrgType');
    Object.keys(orgTypeCounts).sort().forEach(t => {
      const opt = document.createElement('option');
      opt.value = t;
      opt.textContent = `${humanize(t)} (${orgTypeCounts[t]})`;
      orgSel.appendChild(opt);
    });

    // Clean single-word top navigation (counts displayed inside each intelligence module)

    initIntelligenceModules();
    syncHudOffset();
    if (width < 1024) setFiltersCollapsed(true);

    const vp = computeViewportTarget();
    currentCx = vp.cx;
    currentCy = vp.cy;
    currentFitScale = vp.fitScale;

    updateLegend();
    recomputeAndRenderUI();
    applyRoute(window.location.pathname, false);
    syncPanelBackdrop();
    const hud = document.getElementById('telemetryHud');
    if (hud) {
      const cLat = -rotation[1];
      const cLon = (((-rotation[0] + 180) % 360) + 360) % 360 - 180;
      const latTxt = `${Math.abs(cLat).toFixed(1)}° ${cLat >= 0 ? 'N' : 'S'}`;
      const lonTxt = `${Math.abs(cLon).toFixed(1)}° ${cLon >= 0 ? 'E' : 'W'}`;
      hud.textContent = `LAT ${latTxt} · LON ${lonTxt} · ${zoomFactor.toFixed(2)}× · Drag · Scroll · Space = spin`;
    }

    requestAnimationFrame(render);
  }).catch(err => {
    console.error('Failed to initialize RUDHO Export Atlas:', err);
    document.body.insertAdjacentHTML('beforeend', `
      <div style="position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;background:#000;padding:20px">
        <div style="max-width:440px;background:#0a0a0a;border:1px solid #404040;border-radius:4px;padding:20px;color:#fff">
          <h2 style="margin:0 0 8px;font-size:16px">Unable to load atlas data</h2>
          <p style="margin:0;color:#8a8a8a;line-height:1.5">Serve this folder over HTTP (for example <code>npx wrangler pages dev .</code> or <code>python -m http.server</code>).</p>
        </div>
      </div>`);
  });
})();
