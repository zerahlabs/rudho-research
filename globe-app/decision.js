/* RudhoDecision - self-contained decision module for RUDHO Export Atlas */
(function () {
  'use strict';

  var CFG = {
    weights: { demand: 25, gap: 20, competition: 15, tariff: 15, logistics: 10, access: 15 },
    pollMs: 300,
    pollMax: 120
  };

  var state = {
    ctx: null,
    atlas: null,
    inited: false,
    compare: { familyId: '', countries: [] },
    calc: null
  };

  function esc(s) {
    if (state.ctx && state.ctx.esc) return state.ctx.esc(s);
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : (d == null ? 0 : d); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmt(v, digits) {
    if (v == null || v === '' || !isFinite(Number(v))) return 'N/A';
    var n = Number(v);
    var d = digits == null ? (Math.abs(n) >= 100 ? 0 : Math.abs(n) >= 10 ? 1 : 2) : digits;
    return n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d });
  }
  function fmtUsd(v, digits) { return isFinite(Number(v)) ? '$' + fmt(v, digits) : 'N/A'; }
  function pct(v, digits) { return isFinite(Number(v)) ? fmt(v, digits == null ? 1 : digits) + '%' : 'N/A'; }
  function norm(s) { return String(s || '').toLowerCase().trim(); }
  function has(v) { return v !== null && v !== undefined && String(v).trim() !== ''; }
  function byId(id) { return document.getElementById(id); }

  function getAtlas() {
    if (state.atlas) return state.atlas;
    if (state.ctx && state.ctx.atlas) return state.ctx.atlas;
    if (window.__RUDHO__ && window.__RUDHO__.atlas) return window.__RUDHO__.atlas;
    if (window.atlasData) return window.atlasData;
    return null;
  }
  function getCountries() {
    if (state.ctx && state.ctx.getCountries) return state.ctx.getCountries() || [];
    var a = getAtlas(); return (a && a.countries) || [];
  }
  function getFamilies() {
    if (state.ctx && state.ctx.getFamilies) return state.ctx.getFamilies() || [];
    var a = getAtlas(); return (a && a.families) || [];
  }
  function getFamily(familyId) {
    familyId = String(familyId || '');
    return getFamilies().find(function (f) { return String(f.family_id) === familyId; }) || null;
  }
  function getCountry(iso3) {
    var key = norm(iso3);
    return getCountries().find(function (c) { return norm(c.iso3) === key || norm(c.country) === key; }) || null;
  }
  function getHeatCell(familyId, iso3) {
    if (state.ctx && state.ctx.getHeatmapCell) return state.ctx.getHeatmapCell(familyId, iso3);
    var a = getAtlas();
    if (!a || !a.heatmap || !a.heatmap.cells) return null;
    return a.heatmap.cells[String(familyId) + '__' + String(iso3).toUpperCase()] || null;
  }
  function getLanes(country) {
    var a = getAtlas(); var lanes = (a && a.freight_lanes) || [];
    if (!country) return lanes;
    var iso = norm(country.iso3), name = norm(country.country);
    return lanes.filter(function (l) {
      var cn = norm(l.country_norm || l.dest_country || '');
      return cn === iso || cn === name || (name && cn.indexOf(name) >= 0) || (iso && cn.indexOf(iso) >= 0);
    });
  }
  function getBenchmark(country, familyId) {
    var a = getAtlas(); var list = (a && a.price_benchmarks) || [];
    var iso = norm(country && country.iso3), name = norm(country && country.country);
    var matches = list.filter(function (b) {
      var bc = norm(b.country || b.dest_country || '');
      var countryOk = !country || bc === iso || bc === name || (name && bc.indexOf(name) >= 0);
      var famOk = !familyId || String(b.family_id) === String(familyId);
      return countryOk && famOk;
    });
    matches.sort(function (a, b) { return num(b.per_unit_usd_num) - num(a.per_unit_usd_num); });
    return matches[0] || null;
  }
  function getSkuForFamily(familyId) {
    var a = getAtlas(); var lines = (a && a.price_lines) || [];
    var fam = String(familyId || '');
    var hit = lines.find(function (l) { return String(l.family || l.family_name || '').toLowerCase().indexOf((getFamily(fam) || {}).family ? getFamily(fam).family.toLowerCase().slice(0, 12) : '___') >= 0; });
    if (hit) return hit;
    // fallback by family_id-like field not present; try first line matching family keyword
    var family = getFamily(fam);
    if (!family) return lines[0] || null;
    var needle = norm((family.family || '').split(/[^A-Za-z]+/).filter(function(x){return x.length>3;})[0] || '');
    return lines.find(function(l){ return needle && norm(l.product || l.sku || '').indexOf(needle) >= 0; }) || lines[0] || null;
  }

  function defaultDutyPct(country) {
    if (!country) return 10;
    var iso = String(country.iso3 || '').toUpperCase();
    var fta = norm(country.fta_cat);
    if (iso === 'USA') return 53; // copper special risk baseline shown in app
    if (fta === 'fta') return 0;
    if (fta === 'hub') return 0;
    if (fta === 'pending') return 5;
    if (fta === 'caution') return 15;
    return 10;
  }
  function dutyLabel(country) {
    if (!country) return 'N/A';
    var iso = String(country.iso3 || '').toUpperCase();
    var fta = norm(country.fta_cat);
    if (iso === 'USA') return '50% copper risk (model 53%)';
    if (fta === 'fta') return '0% (FTA)';
    if (fta === 'hub') return '0% (hub/re-export)';
    if (fta === 'pending') return '5% (pending FTA)';
    if (fta === 'caution') return '10-25% (caution)';
    return '10% (MFN est.)';
  }
  function transitDays(country) {
    var t = String((country && country.transit) || '');
    var m = t.match(/(\d+)(?:\s*[-â€“]\s*(\d+))?/);
    if (!m) return null;
    return m[2] ? (num(m[1]) + num(m[2])) / 2 : num(m[1]);
  }

  function scoreBand(score) {
    if (score >= 70) return { label: 'GO', cls: 'go' };
    if (score >= 45) return { label: 'WATCH', cls: 'watch' };
    return { label: 'RISK', cls: 'risk' };
  }
  function confidenceFor(meta) {
    var pts = 0;
    if (meta.hasHeat) pts += 2;
    if (meta.hasTariff) pts += 1;
    if (meta.hasTransit) pts += 1;
    if (meta.hasAccess) pts += 1;
    if (meta.hasFreight) pts += 1;
    if (meta.hasBenchmark) pts += 1;
    if (pts >= 5) return 'A';
    if (pts >= 3) return 'B';
    return 'C';
  }
  function compScore(cell, family) {
    var hhi = cell && isFinite(Number(cell.hhi)) ? Number(cell.hhi) : null;
    var level = norm((cell && cell.comp_level) || '');
    if (hhi != null) {
      // lower HHI better. 0.05 fragmented -> 100, 0.25 concentrated -> 45, 0.5+ -> 10
      return clamp(110 - (hhi * 180), 5, 100);
    }
    if (level === 'fragmented') return 85;
    if (level === 'moderate') return 65;
    if (level === 'concentrated') return 40;
    if (level === 'fragile') return 20;
    // fallback from family
    if (family && /fragmented/i.test(family.top_world_comp || '')) return 80;
    return 50;
  }
  function demandScore(cell, country, family, atlas) {
    if (cell && isFinite(Number(cell.world_mo_m)) && Number(cell.world_mo_m) > 0) {
      var famMax = 0;
      var cells = (atlas && atlas.heatmap && atlas.heatmap.cells) || {};
      Object.keys(cells).forEach(function (k) {
        if (k.indexOf(String(family ? family.family_id : '') + '__') === 0) famMax = Math.max(famMax, num(cells[k].world_mo_m));
      });
      if (famMax <= 0) famMax = num(cell.world_mo_m);
      return clamp((num(cell.world_mo_m) / famMax) * 100, 5, 100);
    }
    var world = num(country && country.stats && country.stats.wits_world_m);
    var max = 0;
    getCountries().forEach(function (c) { max = Math.max(max, num(c.stats && c.stats.wits_world_m)); });
    if (max <= 0) return 35;
    return clamp((world / max) * 100, 5, 100);
  }
  function gapScore(cell, country) {
    if (cell && isFinite(Number(cell.world_mo_m)) && Number(cell.world_mo_m) > 0) {
      var world = num(cell.world_mo_m);
      var india = num(cell.india_mo_m);
      var gap = isFinite(Number(cell.gap_mo_m)) ? num(cell.gap_mo_m) : Math.max(world - india, 0);
      var share = world > 0 ? (india / world) : 0; // lower share means more room
      var gapRatio = world > 0 ? (gap / world) : 0;
      // reward large absolute gap too, but cap
      var absBoost = clamp(Math.log10(gap + 1) / Math.log10(5000) * 100, 0, 100);
      return clamp((gapRatio * 70) + ((1 - share) * 20) + (absBoost * 0.1), 5, 100);
    }
    var w = num(country && country.stats && country.stats.wits_world_m);
    var i = num(country && country.stats && country.stats.india_exp_m);
    if (w <= 0) return 30;
    var gap2 = Math.max(w - i, 0);
    return clamp((gap2 / w) * 100, 5, 100);
  }
  function tariffScore(country) {
    var fta = norm(country && country.fta_cat);
    var iso = String(country && country.iso3 || '').toUpperCase();
    if (iso === 'USA') return 25; // tariff risk
    if (fta === 'fta') return 100;
    if (fta === 'hub') return 85;
    if (fta === 'pending') return 55;
    if (fta === 'caution') return 35;
    return 60;
  }
  function logisticsScore(country) {
    var d = transitDays(country);
    if (d == null) return 45;
    if (d <= 7) return 95;
    if (d <= 14) return 85;
    if (d <= 21) return 72;
    if (d <= 30) return 58;
    if (d <= 40) return 42;
    return 28;
  }
  function accessScore(country, atlas) {
    if (!country) return 20;
    var stats = country.stats || {};
    var contacts = num(stats.total);
    var emails = num(stats.emails);
    var phones = num(stats.phones);
    var platforms = num(stats.platforms);
    var commercial = ((atlas && atlas.commercial_channels) || []).filter(function (x) { return norm(x.country) === norm(country.country) || norm(x.iso3) === norm(country.iso3); }).length;
    var cScore = clamp((contacts / 15) * 100, 0, 100);
    var eScore = clamp((emails / 8) * 100, 0, 100);
    var pScore = clamp((phones / 10) * 100, 0, 100);
    var plScore = clamp((platforms / 5) * 100, 0, 100);
    var cmScore = clamp((commercial / 4) * 100, 0, 100);
    return clamp(cScore * 0.35 + eScore * 0.2 + pScore * 0.2 + plScore * 0.15 + cmScore * 0.1, 5, 100);
  }  function computeOpportunity(ctx) {
    var atlas = getAtlas();
    var country = ctx.country || null;
    var family = ctx.family || null;
    var cell = (country && family) ? getHeatCell(family.family_id, country.iso3) : (ctx.cell || null);
    var lanes = getLanes(country);
    var bench = getBenchmark(country, family ? family.family_id : null);
    var meta = {
      hasHeat: !!(cell && isFinite(Number(cell.world_mo_m))),
      hasTariff: !!country,
      hasTransit: !!(country && transitDays(country) != null),
      hasAccess: !!(country && country.stats),
      hasFreight: lanes.length > 0,
      hasBenchmark: !!bench
    };

    var components = [
      { key: 'demand', label: 'Demand / market size', weight: CFG.weights.demand, score: demandScore(cell, country, family, atlas), reason: reasonDemand(cell, country) },
      { key: 'gap', label: 'Import gap (India room)', weight: CFG.weights.gap, score: gapScore(cell, country), reason: reasonGap(cell, country) },
      { key: 'competition', label: 'Competition (inverse)', weight: CFG.weights.competition, score: compScore(cell, family), reason: reasonComp(cell) },
      { key: 'tariff', label: 'Tariff / FTA advantage', weight: CFG.weights.tariff, score: tariffScore(country), reason: reasonTariff(country) },
      { key: 'logistics', label: 'Logistics fit', weight: CFG.weights.logistics, score: logisticsScore(country), reason: reasonLogistics(country) },
      { key: 'access', label: 'Buyer access / evidence', weight: CFG.weights.access, score: accessScore(country, atlas), reason: reasonAccess(country, atlas) }
    ];
    var total = 0;
    components.forEach(function (c) { c.weighted = (c.score * c.weight) / 100; total += c.weighted; });
    total = clamp(total, 0, 100);
    var band = scoreBand(total);
    var conf = confidenceFor(meta);

    var evidence = buildEvidence(country, family, cell, lanes, bench);
    return { score: total, band: band, confidence: conf, components: components, evidence: evidence, meta: meta, cell: cell, lanes: lanes, benchmark: bench };
  }

  function reasonDemand(cell, country) {
    if (cell && isFinite(Number(cell.world_mo_m))) return 'World import $' + fmt(cell.world_mo_m, 1) + 'M/mo; India $' + fmt(cell.india_mo_m, 1) + 'M/mo.';
    if (country && country.stats) return 'WITS world $' + fmt(country.stats.wits_world_m, 1) + 'M/mo (country total).';
    return 'Limited demand data; using conservative fallback.';
  }
  function reasonGap(cell, country) {
    if (cell && isFinite(Number(cell.world_mo_m))) {
      var w = num(cell.world_mo_m), i = num(cell.india_mo_m), gap = Math.max(w - i, 0);
      var share = w > 0 ? (i / w * 100) : 0;
      return 'Gap $' + fmt(gap, 1) + 'M/mo; India share ' + fmt(share, 1) + '%.';
    }
    if (country && country.stats) {
      var w2 = num(country.stats.wits_world_m), i2 = num(country.stats.india_exp_m);
      return 'Country gap $' + fmt(Math.max(w2-i2,0),1) + 'M/mo from WITS totals.';
    }
    return 'No gap data available.';
  }
  function reasonComp(cell) {
    if (!cell) return 'No corridor competition cell; neutral score.';
    var parts = [];
    if (has(cell.comp_level)) parts.push(String(cell.comp_level));
    if (isFinite(Number(cell.hhi))) parts.push('HHI ' + fmt(cell.hhi, 3));
    if (has(cell.top1_country)) parts.push('Top-1 ' + cell.top1_country);
    return parts.length ? parts.join(' / ') : 'Competition data limited.';
  }
  function reasonTariff(country) {
    if (!country) return 'No country selected.';
    return (country.fta_label || country.fta_cat || 'Unknown') + ' - ' + dutyLabel(country) + '.';
  }
  function reasonLogistics(country) {
    if (!country) return 'No country selected.';
    var t = country.transit || 'Transit unknown';
    var ports = (country.ports || []).slice(0,2).join(', ');
    return t + (ports ? '; ports: ' + ports : '');
  }
  function reasonAccess(country, atlas) {
    if (!country || !country.stats) return 'No buyer-access data.';
    var s = country.stats;
    var comm = ((atlas && atlas.commercial_channels) || []).filter(function (x) { return norm(x.country) === norm(country.country); }).length;
    return fmt(s.total,0) + ' contacts, ' + fmt(s.emails,0) + ' emails, ' + fmt(s.platforms,0) + ' platforms, ' + comm + ' commercial rows.';
  }

  function buildEvidence(country, family, cell, lanes, bench) {
    var out = [];
    if (family) out.push('<b>Family:</b> ' + esc(family.family) + ' (' + esc(family.verdict || 'N/A') + ', ' + esc(family.margin_tier || 'margin N/A') + ')');
    if (country) out.push('<b>Market:</b> ' + esc(country.country) + ' / ' + esc(country.iso3) + ' / ' + esc(country.region || 'N/A') + ' / FTA ' + esc(country.fta_cat || 'N/A'));
    if (cell) {
      out.push('<b>Corridor:</b> world $' + esc(fmt(cell.world_mo_m,1)) + 'M/mo, India $' + esc(fmt(cell.india_mo_m,1)) + 'M/mo, gap $' + esc(fmt(cell.gap_mo_m,1)) + 'M/mo, India share ' + esc(fmt(cell.india_pct,2)) + '%');
      out.push('<b>Competition:</b> ' + esc(cell.comp_level || 'N/A') + ', HHI ' + esc(fmt(cell.hhi,3)) + ', top source ' + esc(cell.top1_country || 'N/A'));
    } else if (country && country.stats) {
      out.push('<b>Country totals:</b> WITS world $' + esc(fmt(country.stats.wits_world_m,1)) + 'M/mo, India export $' + esc(fmt(country.stats.india_exp_m,1)) + 'M/mo');
    }
    if (country) out.push('<b>Access:</b> ' + esc(fmt(country.stats && country.stats.total,0)) + ' contacts (' + esc(fmt(country.stats && country.stats.P0,0)) + ' P0), ' + esc(fmt(country.stats && country.stats.emails,0)) + ' emails, ' + esc(fmt(country.stats && country.stats.phones,0)) + ' phones');
    if (lanes && lanes.length) {
      var l = lanes[0];
      out.push('<b>Freight:</b> ' + esc(l.origin_port || 'Origin') + ' -> ' + esc(l.dest_country || country.country) + ' / ' + esc(l.mode || 'mode') + ' / ' + esc(l.transit_days || 'N/A') + 'd / ' + esc(l.indicative_rate_usd || ('$'+fmt(l.rate_usd_num,0))) + ' ' + esc(l.unit_basis || ''));
    }
    if (bench) out.push('<b>Retail benchmark:</b> ' + esc(fmtUsd(bench.per_unit_usd_num,2)) + ' (' + esc(bench.grade || 'grade N/A') + ', ' + esc(bench.brand || bench.product || 'benchmark') + ')');
    if (out.length === 0) out.push('<b>Evidence:</b> No country/family selected.');
    return out;
  }
  function renderScoreCard(container, country, familyId) {
    var el = typeof container === 'string' ? byId(container) : container;
    if (!el) return null;
    var family = getFamily(familyId);
    var result = computeOpportunity({ country: country, family: family });
    el.innerHTML = scoreCardHTML(result, country, family);
    bindScoreCard(el);
    return result;
  }

  function scoreCardHTML(result, country, family) {
    var band = result.band;
    var score = Math.round(result.score);
    var comp = result.components;
    var top = comp.slice().sort(function(a,b){ return b.weighted - a.weighted; }).slice(0,3);
    return '<div class="rd rd-card" data-rd-score-card>' +
      '<div class="rd-between">' +
        '<div>' +
          '<div class="rd-card-h" style="margin-bottom:4px;"><span>Opportunity score</span></div>' +
          '<div class="rd-score">' + score + '<span style="font-size:14px;color:var(--muted);font-weight:400">/100</span></div>' +
          '<div class="rd-score-sub">' + esc((family && family.family) || 'All families') + ' Â· ' + esc((country && country.country) || 'No country selected') + '</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end;">' +
          '<span class="rd-badge"><span class="rd-dot ' + band.cls + '"></span>' + band.label + '</span>' +
          '<span class="rd-badge">Confidence ' + esc(result.confidence) + '</span>' +
          (result.cell ? '<span class="rd-badge rd-hide-mobile">Heatmap cell</span>' : '<span class="rd-badge rd-hide-mobile">Derived</span>') +
        '</div>' +
      '</div>' +
      '<div style="margin-top:10px;" class="rd-bar ' + band.cls + '"><i style="width:' + score + '%"></i></div>' +
      '<div class="rd-kpis">' +
        kpi('Market', (result.cell ? ('$' + fmt(result.cell.world_mo_m,1) + 'M/mo') : (country && country.stats ? '$'+fmt(country.stats.wits_world_m,1)+'M/mo' : 'N/A')), 'World import') +
        kpi('India gap', (result.cell ? ('$' + fmt(result.cell.gap_mo_m,1) + 'M/mo') : (country && country.stats ? '$'+fmt(Math.max(num(country.stats.wits_world_m)-num(country.stats.india_exp_m),0),1)+'M/mo' : 'N/A')), 'Headroom') +
        kpi('Tariff', (country ? (defaultDutyPct(country) + '%') : 'N/A'), (country ? (country.fta_cat || 'N/A') : 'No country')) +
        kpi('Lead time', (country && country.transit) ? esc(country.transit) : 'N/A', (country && (country.ports||[])[0]) ? esc(country.ports[0]) : 'Port N/A') +
      '</div>' +
      '<div class="rd-details">' +
        '<button class="rd-details-toggle" type="button" data-rd-toggle><span>Why this score</span><span class="rd-muted" data-rd-toggle-icon>+</span></button>' +
        '<div class="rd-breakdown" data-rd-breakdown>' +
          '<div class="rd-small" style="margin-bottom:8px;">Weighted components. Total ' + score + '/100. Top drivers: ' + esc(top.map(function(t){return t.label.split(' ')[0];}).join(', ')) + '.</div>' +
          '<div style="overflow:auto;">' +
          '<table class="rd-table">' +
            '<thead><tr><th>Component</th><th class="num">Weight</th><th class="num">Score</th><th class="num">Points</th><th>Reason</th></tr></thead>' +
            '<tbody>' + comp.map(function(c){
              return '<tr>' +
                '<td>' + esc(c.label) + '</td>' +
                '<td class="num">' + fmt(c.weight,0) + '%</td>' +
                '<td class="num">' + fmt(c.score,0) + '</td>' +
                '<td class="num">' + fmt(c.weighted,1) + '</td>' +
                '<td class="rd-reason">' + esc(c.reason) + '</td>' +
              '</tr>';
            }).join('') + '</tbody>' +
          '</table></div>' +
          '<ul class="rd-evidence">' + result.evidence.map(function(e){ return '<li>' + e + '</li>'; }).join('') + '</ul>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function kpi(label, value, note) {
    return '<div class="rd-kpi"><div class="rd-kpi-l">' + esc(label) + '</div><div class="rd-kpi-v" title="' + esc(value) + '">' + esc(value) + '</div><div class="rd-kpi-n">' + esc(note) + '</div></div>';
  }

  function bindScoreCard(root) {
    var btn = root.querySelector('[data-rd-toggle]');
    var panel = root.querySelector('[data-rd-breakdown]');
    var icon = root.querySelector('[data-rd-toggle-icon]');
    if (btn && panel) {
      btn.addEventListener('click', function () {
        var open = panel.classList.toggle('open');
        if (icon) icon.textContent = open ? '-' : '+';
      });
    }
  }
  /* ---------- Calculator ---------- */
  function defaultCalcState(opts) {
    opts = opts || {};
    var atlas = getAtlas();
    var country = opts.country || (state.ctx && state.ctx.getSelectedCountry && state.ctx.getSelectedCountry()) || getCountries()[0] || null;
    if (typeof country === 'string') country = getCountry(country);
    var family = getFamily(opts.familyId) || getFamilies()[0] || null;
    var sku = getSkuForFamily(family && family.family_id);
    var lane = getLanes(country)[0] || null;
    var exw = num(opts.exw_usd, num(sku && (sku.exw_usd || sku.exw || sku.price_usd), 10));
    var duty = defaultDutyPct(country);
    var freight = lane ? num(lane.rate_usd_num, 2500) : 2500;
    var units = 500;
    // if lane is per kg, assume 1 kg/unit heuristic
    if (lane && /kg/i.test(String(lane.unit_basis || ''))) freight = Math.max(200, Math.round(exw * units * 0.08));
    var bench = getBenchmark(country, family && family.family_id);
    var targetRetail = bench && isFinite(Number(bench.per_unit_usd_num)) ? Number(bench.per_unit_usd_num) : Math.max(exw * 3.2, exw + 15);
    return {
      familyId: family ? String(family.family_id) : '',
      iso3: country ? country.iso3 : '',
      sku: (sku && (sku.product || sku.sku || sku.item)) || (family ? family.family : 'SKU'),
      exw: exw,
      units: units,
      freight: freight,
      insurancePct: 0.5,
      dutyPct: duty,
      vatPct: guessVat(country),
      markupPct: 35,
      targetRetail: round2(targetRetail),
      scenario: 'base'
    };
  }
  function guessVat(country) {
    if (!country) return 0;
    var v = String(country.vat || '');
    var m = v.match(/(\d+(?:\.\d+)?)/);
    return m ? num(m[1], 0) : 0;
  }
  function round2(n) { return Math.round(num(n) * 100) / 100; }

  function computeLanded(s) {
    var exw = Math.max(0, num(s.exw));
    var units = Math.max(1, num(s.units, 1));
    var freight = Math.max(0, num(s.freight));
    var insurancePct = Math.max(0, num(s.insurancePct));
    var dutyPct = Math.max(0, num(s.dutyPct));
    var vatPct = Math.max(0, num(s.vatPct));
    var markupPct = Math.max(0, num(s.markupPct));
    var targetRetail = Math.max(0, num(s.targetRetail));

    var goods = exw * units;
    var insurance = (goods + freight) * (insurancePct / 100);
    var cif = goods + freight + insurance;
    var duty = cif * (dutyPct / 100);
    var landedBeforeVat = cif + duty;
    var vat = landedBeforeVat * (vatPct / 100);
    var ddp = landedBeforeVat + vat;
    var unitLanded = ddp / units;
    var breakevenRetail = unitLanded / (1 - Math.min(markupPct, 95) / 100);
    var marginPct = targetRetail > 0 ? ((targetRetail - breakevenRetail) / targetRetail) * 100 : 0;
    var marginPerUnit = targetRetail - breakevenRetail;
    return { goods: goods, insurance: insurance, cif: cif, duty: duty, landedBeforeVat: landedBeforeVat, vat: vat, ddp: ddp, unitLanded: unitLanded, breakevenRetail: breakevenRetail, marginPct: marginPct, marginPerUnit: marginPerUnit, targetRetail: targetRetail };
  }

  function scenarioState(base, mode) {
    var s = JSON.parse(JSON.stringify(base));
    if (mode === 'best') { s.freight = s.freight * 0.85; s.dutyPct = Math.max(0, s.dutyPct - 3); }
    if (mode === 'worst') { s.freight = s.freight * 1.25; s.dutyPct = s.dutyPct + 5; }
    return s;
  }

  function renderCalculator(container, opts) {
    var el = typeof container === 'string' ? byId(container) : container;
    if (!el) return;
    state.calc = defaultCalcState(opts || {});
    el.innerHTML = calculatorHTML(state.calc);
    bindCalculator(el);
    updateCalculator(el);
  }

  function calculatorHTML(s) {
    var countries = getCountries();
    var families = getFamilies();
    return '<div class="rd rd-calc" data-rd-calc>' +
      '<div class="rd-section">' +
        '<div class="rd-section-h"><span>Landed-cost & margin simulator</span><span class="rd-muted">EXW to DDP</span></div>' +
        '<div class="rd-form">' +
          fieldSelect('Family', 'rd-family', families.map(function(f){ return { value:String(f.family_id), label:f.family, selected:String(f.family_id)===String(s.familyId)}; })) +
          fieldSelect('Destination country', 'rd-country', countries.map(function(c){ return { value:c.iso3, label:c.country + ' (' + c.iso3 + ')', selected:c.iso3===s.iso3}; })) +
          fieldInput('SKU / label', 'rd-sku', s.sku, 'text', 'Product label for this quote') +
          fieldInput('EXW per unit (USD)', 'rd-exw', s.exw, 'number', 'Prefill from price line/family') +
          fieldInput('Units per shipment', 'rd-units', s.units, 'number', 'Pieces/units in shipment') +
          fieldInput('Freight total (USD)', 'rd-freight', s.freight, 'number', 'Use lane estimate, then adjust') +
          fieldInput('Insurance (%)', 'rd-insurance', s.insurancePct, 'number', 'Usually 0.3-0.8%') +
          fieldInput('Duty (%)', 'rd-duty', s.dutyPct, 'number', 'Prefilled from FTA/risk') +
          fieldInput('Local VAT/GST (%)', 'rd-vat', s.vatPct, 'number', 'Destination tax assumption') +
          fieldInput('Distributor/retail markup (%)', 'rd-markup', s.markupPct, 'number', 'Used for break-even retail') +
          fieldInput('Target retail price (USD)', 'rd-target', s.targetRetail, 'number', 'Compare against break-even') +
        '</div>' +
        '<div class="rd-actions">' +
          '<button class="btn-sm" type="button" data-rd-calc-reset>Reset defaults</button>' +
          '<button class="btn-sm" type="button" data-rd-calc-copy>Copy summary</button>' +
        '</div>' +
        '<div class="rd-note" style="margin-top:10px;" data-rd-calc-assumption></div>' +
      '</div>' +
      '<div class="rd-section">' +
        '<div class="rd-section-h"><span>Outputs</span><span class="rd-muted" data-rd-calc-scenario-label>Base case</span></div>' +
        '<div class="rd-out" data-rd-calc-out></div>' +
        '<div class="rd-sensitivity">' +
          '<div class="rd-section-h"><span>Sensitivity</span><span class="rd-muted">Freight/duty swing</span></div>' +
          '<div class="rd-sens-grid" data-rd-sens></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function fieldInput(label, id, value, type, hint) {
    return '<div class="rd-field"><label for="' + id + '">' + esc(label) + '</label>' +
      '<input id="' + id + '" data-rd-input="' + esc(id) + '" type="' + esc(type || 'text') + '" value="' + esc(value) + '" step="any" />' +
      (hint ? '<div class="rd-hint">' + esc(hint) + '</div>' : '') + '</div>';
  }
  function fieldSelect(label, id, options) {
    return '<div class="rd-field"><label for="' + id + '">' + esc(label) + '</label>' +
      '<select id="' + id + '" data-rd-input="' + esc(id) + '">' +
      options.map(function(o){ return '<option value="' + esc(o.value) + '"' + (o.selected ? ' selected' : '') + '>' + esc(o.label) + '</option>'; }).join('') +
      '</select></div>';
  }

  function bindCalculator(root) {
    root.querySelectorAll('[data-rd-input]').forEach(function (input) {
      input.addEventListener('input', function () { syncCalcState(root); updateCalculator(root); });
      input.addEventListener('change', function () {
        if (input.getAttribute('data-rd-input') === 'rd-country' || input.getAttribute('data-rd-input') === 'rd-family') {
          // re-prefill dependent defaults but keep user-edited numeric values where sensible
          var prev = JSON.parse(JSON.stringify(state.calc));
          syncCalcState(root);
          var country = getCountry(state.calc.iso3);
          var family = getFamily(state.calc.familyId);
          var lane = getLanes(country)[0];
          var bench = getBenchmark(country, state.calc.familyId);
          if (input.getAttribute('data-rd-input') === 'rd-country') {
            state.calc.dutyPct = defaultDutyPct(country);
            state.calc.vatPct = guessVat(country);
            if (lane) state.calc.freight = lane.rate_usd_num ? num(lane.rate_usd_num) : prev.freight;
            if (bench && isFinite(Number(bench.per_unit_usd_num))) state.calc.targetRetail = round2(Number(bench.per_unit_usd_num));
          }
          if (input.getAttribute('data-rd-input') === 'rd-family') {
            var sku = getSkuForFamily(state.calc.familyId);
            if (sku) { state.calc.sku = sku.product || sku.sku || state.calc.sku; state.calc.exw = num(sku.exw_usd || sku.exw || sku.price_usd, prev.exw); }
            if (bench && isFinite(Number(bench.per_unit_usd_num))) state.calc.targetRetail = round2(Number(bench.per_unit_usd_num));
          }
          // reflect updated prefills into inputs
          setInput(root, 'rd-duty', state.calc.dutyPct);
          setInput(root, 'rd-vat', state.calc.vatPct);
          setInput(root, 'rd-freight', state.calc.freight);
          setInput(root, 'rd-target', state.calc.targetRetail);
          setInput(root, 'rd-sku', state.calc.sku);
          setInput(root, 'rd-exw', state.calc.exw);
        }
        syncCalcState(root); updateCalculator(root);
      });
    });
    var reset = root.querySelector('[data-rd-calc-reset]');
    if (reset) reset.addEventListener('click', function(){ renderCalculator(root.closest('[data-rd-calc-host]') || root.parentElement, { familyId: state.calc.familyId, iso3: state.calc.iso3 }); });
    var copy = root.querySelector('[data-rd-calc-copy]');
    if (copy) copy.addEventListener('click', function(){ copyCalcSummary(copy); });
  }
  function setInput(root, id, val) { var el = root.querySelector('[data-rd-input="' + id + '"]'); if (el) el.value = val; }
  function syncCalcState(root) {
    var s = state.calc; if (!s) return;
    s.familyId = val(root,'rd-family'); s.iso3 = val(root,'rd-country'); s.sku = val(root,'rd-sku');
    s.exw = num(val(root,'rd-exw')); s.units = num(val(root,'rd-units'),1); s.freight = num(val(root,'rd-freight'));
    s.insurancePct = num(val(root,'rd-insurance')); s.dutyPct = num(val(root,'rd-duty')); s.vatPct = num(val(root,'rd-vat'));
    s.markupPct = num(val(root,'rd-markup')); s.targetRetail = num(val(root,'rd-target'));
  }
  function val(root, id){ var el = root.querySelector('[data-rd-input="' + id + '"]'); return el ? el.value : ''; }

  function updateCalculator(root) {
    var s = state.calc; if (!s) return;
    var out = computeLanded(s);
    var country = getCountry(s.iso3);
    var family = getFamily(s.familyId);
    var lane = getLanes(country)[0];
    var bench = getBenchmark(country, s.familyId);
    var outEl = root.querySelector('[data-rd-calc-out]');
    if (outEl) outEl.innerHTML = outRowsHTML(out);
    var sensEl = root.querySelector('[data-rd-sens]');
    if (sensEl) sensEl.innerHTML = sensitivityHTML(s);
    var as = root.querySelector('[data-rd-calc-assumption]');
    if (as) as.innerHTML = '<b>Assumptions:</b> ' +
      esc(country ? (country.country + ' / ' + dutyLabel(country)) : 'No country') + '. ' +
      (lane ? ('Lane: ' + esc(lane.origin_port || 'origin') + ' -> ' + esc(lane.dest_country || country.country) + ', ' + esc(lane.mode || '') + ', ' + esc(lane.transit_days || 'N/A') + 'd, ' + esc(lane.indicative_rate_usd || ('$'+fmt(lane.rate_usd_num,0))) + ' ' + esc(lane.unit_basis || '') + '. ') : 'No freight lane found; manual freight used. ') +
      (bench ? ('Retail benchmark: ' + esc(fmtUsd(bench.per_unit_usd_num,2)) + ' (' + esc(bench.grade || 'N/A') + '). ') : 'No retail benchmark for this family/country. ') +
      'VAT treated as destination pass-through cost; margin uses target retail minus break-even retail after markup.';
  }

  function outRowsHTML(o) {
    function row(k,v,cls){ return '<div class="rd-out-row '+(cls||'')+'"><span class="k">'+esc(k)+'</span><span class="v">'+esc(v)+'</span></div>'; }
    return row('Goods value (EXW)', fmtUsd(o.goods,2)) +
      row('Freight + insurance', fmtUsd((o.cif - o.goods),2)) +
      row('CIF value', fmtUsd(o.cif,2)) +
      row('Duty', fmtUsd(o.duty,2)) +
      row('Landed before VAT', fmtUsd(o.landedBeforeVat,2)) +
      row('VAT / GST', fmtUsd(o.vat,2)) +
      row('DDP / landed total', fmtUsd(o.ddp,2), 'total') +
      row('Unit landed cost', fmtUsd(o.unitLanded,2), 'total') +
      row('Break-even retail (after markup)', fmtUsd(o.breakevenRetail,2)) +
      row('Target retail', fmtUsd(o.targetRetail,2)) +
      row('Gross margin %', pct(o.marginPct,2)) +
      row('Margin per unit', fmtUsd(o.marginPerUnit,2));
  }

  function sensitivityHTML(base) {
    var modes = [
      { id:'best', label:'Best', note:'Freight -15%, duty -3pp' },
      { id:'base', label:'Base', note:'Current inputs' },
      { id:'worst', label:'Worst', note:'Freight +25%, duty +5pp' }
    ];
    return modes.map(function(m){
      var o = computeLanded(scenarioState(base, m.id));
      var cls = o.marginPct >= 15 ? 'go' : (o.marginPct >= 5 ? 'watch' : 'risk');
      return '<div class="rd-sens"><div class="h">' + m.label + '</div>' +
        '<div class="v" style="color:' + (cls==='go'?'var(--green)':cls==='watch'?'var(--amber)':'var(--red)') + '">' + esc(pct(o.marginPct,1)) + '</div>' +
        '<div class="n">Unit landed ' + esc(fmtUsd(o.unitLanded,2)) + '<br>' + esc(m.note) + '</div></div>';
    }).join('');
  }

  function copyCalcSummary(btn) {
    var s = state.calc; if (!s) return;
    var o = computeLanded(s);
    var country = getCountry(s.iso3);
    var family = getFamily(s.familyId);
    var lines = [
      'RUDHO landed-cost estimate',
      'Family: ' + ((family && family.family) || s.familyId),
      'Country: ' + ((country && country.country) || s.iso3),
      'SKU: ' + s.sku,
      'EXW/unit: $' + fmt(s.exw,2),
      'Units: ' + fmt(s.units,0),
      'Freight total: $' + fmt(s.freight,2),
      'Duty: ' + fmt(s.dutyPct,2) + '% | VAT: ' + fmt(s.vatPct,2) + '% | Markup: ' + fmt(s.markupPct,2) + '%',
      'DDP total: $' + fmt(o.ddp,2),
      'Unit landed: $' + fmt(o.unitLanded,2),
      'Break-even retail: $' + fmt(o.breakevenRetail,2),
      'Target retail: $' + fmt(o.targetRetail,2),
      'Margin: ' + fmt(o.marginPct,2) + '% ($' + fmt(o.marginPerUnit,2) + '/unit)'
    ];
    var text = lines.join('\n');
    if (state.ctx && state.ctx.copyText) state.ctx.copyText(text, btn);
    else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text);
  }
  /* ---------- Compare ---------- */
  function defaultCompareState(opts) {
    opts = opts || {};
    var atlas = getAtlas();
    var selected = (state.ctx && state.ctx.getSelectedCountry && state.ctx.getSelectedCountry()) || null;
    var families = getFamilies();
    var familyId = opts.familyId || (families[0] && String(families[0].family_id)) || '';
    var pool = (atlas && atlas.heatmap && atlas.heatmap.countries) || getCountries();
    var countries = (opts.countries && opts.countries.length ? opts.countries : []).slice(0,4);
    if (!countries.length && selected) countries.push(selected.iso3);
    // prefill top scored countries for family
    if (countries.length < 3) {
      var ranked = pool.map(function(c){
        var cc = getCountry(c.iso3) || c;
        var sc = computeOpportunity({ country: cc, family: getFamily(familyId) });
        return { iso3: cc.iso3, score: sc.score };
      }).sort(function(a,b){ return b.score - a.score; });
      ranked.forEach(function(r){ if (countries.length < 4 && countries.indexOf(r.iso3) < 0) countries.push(r.iso3); });
    }
    return { familyId: familyId, countries: countries.slice(0,4) };
  }

  function renderCompare(container, opts) {
    var el = typeof container === 'string' ? byId(container) : container;
    if (!el) return;
    state.compare = defaultCompareState(opts || {});
    el.innerHTML = compareHTML(state.compare);
    bindCompare(el);
    updateCompare(el);
  }

  function compareHTML(s) {
    var families = getFamilies();
    var countries = getCountries();
    return '<div class="rd rd-compare" data-rd-compare>' +
      '<div class="rd-compare-controls">' +
        '<div class="rd-field"><label>Family</label>' +
          '<select class="rd-inline-select" data-rd-compare-family>' +
            '<option value="">All families (country total)</option>' +
            families.map(function(f){ return '<option value="' + esc(f.family_id) + '"' + (String(f.family_id)===String(s.familyId) ? ' selected':'') + '>' + esc(f.family) + '</option>'; }).join('') +
          '</select></div>' +
        '<div class="rd-field"><label>Add country (max 4)</label>' +
          '<select class="rd-inline-select" data-rd-compare-add>' +
            '<option value="">Select a country...</option>' +
            countries.map(function(c){ return '<option value="' + esc(c.iso3) + '">' + esc(c.country) + ' (' + esc(c.iso3) + ')</option>'; }).join('') +
          '</select></div>' +
      '</div>' +
      '<div class="rd-row" style="justify-content:space-between;">' +
        '<div class="rd-pills" data-rd-compare-pills></div>' +
        '<div class="rd-row">' +
          '<button class="btn-sm" type="button" data-rd-compare-top>Top 4</button>' +
          '<button class="btn-sm" type="button" data-rd-compare-clear>Clear</button>' +
        '</div>' +
      '</div>' +
      '<div class="rd-compare-wrap"><div data-rd-compare-table></div></div>' +
      '<div class="rd-note">Comparison uses heatmap corridor data when available; otherwise country-level WITS/contact/freight evidence. Recommendation is directional, not a compliance decision.</div>' +
    '</div>';
  }

  function bindCompare(root) {
    var fam = root.querySelector('[data-rd-compare-family]');
    if (fam) fam.addEventListener('change', function(){ state.compare.familyId = fam.value; updateCompare(root); });
    var add = root.querySelector('[data-rd-compare-add]');
    if (add) add.addEventListener('change', function(){
      var iso = add.value; if (!iso) return;
      if (state.compare.countries.indexOf(iso) < 0 && state.compare.countries.length < 4) state.compare.countries.push(iso);
      add.value = ''; updateCompare(root);
    });
    var top = root.querySelector('[data-rd-compare-top]');
    if (top) top.addEventListener('click', function(){ state.compare = defaultCompareState({ familyId: state.compare.familyId }); syncCompareControls(root); updateCompare(root); });
    var clear = root.querySelector('[data-rd-compare-clear]');
    if (clear) clear.addEventListener('click', function(){ state.compare.countries = []; updateCompare(root); });
    root.addEventListener('click', function(e){
      var pill = e.target.closest('[data-rd-remove-country]');
      if (pill) { var iso = pill.getAttribute('data-rd-remove-country'); state.compare.countries = state.compare.countries.filter(function(x){return x!==iso;}); updateCompare(root); }
      var open = e.target.closest('[data-rd-open-country]');
      if (open && state.ctx && state.ctx.openModal) {
        var c = getCountry(open.getAttribute('data-rd-open-country')); if (c) state.ctx.openModal(c.country, c.iso3);
      }
    });
  }
  function syncCompareControls(root) {
    var fam = root.querySelector('[data-rd-compare-family]');
    if (fam) fam.value = state.compare.familyId || '';
  }

  function updateCompare(root) {
    var s = state.compare;
    var pills = root.querySelector('[data-rd-compare-pills]');
    if (pills) {
      if (!s.countries.length) pills.innerHTML = '<span class="rd-small">No countries selected.</span>';
      else pills.innerHTML = s.countries.map(function(iso){
        var c = getCountry(iso); return '<button type="button" class="rd-pill active" data-rd-remove-country="' + esc(iso) + '">' + esc((c&&c.country)||iso) + '<span class="x">x</span></button>';
      }).join('');
    }
    var table = root.querySelector('[data-rd-compare-table]');
    if (!table) return;
    if (!s.countries.length) { table.innerHTML = '<div class="rd-empty">Select up to 4 countries to compare corridor fit.</div>'; return; }

    var family = getFamily(s.familyId);
    var cols = s.countries.map(function(iso){
      var country = getCountry(iso) || { iso3: iso, country: iso, stats:{} };
      var result = computeOpportunity({ country: country, family: family });
      var lane = getLanes(country)[0];
      var bench = getBenchmark(country, family ? family.family_id : null);
      return { country: country, result: result, lane: lane, bench: bench };
    });

    var rows = [
      row('Opportunity score', function(c){ return '<span class="rd-rec"><span class="rd-dot ' + c.result.band.cls + '"></span>' + Math.round(c.result.score) + '/100 ' + c.result.band.label + '</span><div class="rd-small">Confidence ' + esc(c.result.confidence) + '</div>'; }),
      row('Tariff / FTA', function(c){ return esc((c.country.fta_label || c.country.fta_cat || 'N/A')) + '<div class="rd-small">' + esc(dutyLabel(c.country)) + '</div>'; }),
      row('Transit / ports', function(c){ return esc(c.country.transit || 'N/A') + '<div class="rd-small">' + esc(((c.country.ports||[]).slice(0,2).join(', ')) || 'N/A') + '</div>'; }),
      row('WITS market (world)', function(c){ var cell=c.result.cell; return cell ? ('$'+fmt(cell.world_mo_m,1)+'M/mo') : ('$'+fmt(c.country.stats && c.country.stats.wits_world_m,1)+'M/mo'); }),
      row('India share / gap', function(c){ var cell=c.result.cell; if(cell) return fmt(cell.india_pct,2)+'% share<div class="rd-small">Gap $'+fmt(cell.gap_mo_m,1)+'M/mo</div>'; var w=num(c.country.stats&&c.country.stats.wits_world_m), i=num(c.country.stats&&c.country.stats.india_exp_m); return (w>0?fmt((i/w)*100,2)+'%':'N/A') + '<div class="rd-small">Gap $'+fmt(Math.max(w-i,0),1)+'M/mo</div>'; }),
      row('Top competitor / HHI', function(c){ var cell=c.result.cell; return cell ? (esc(cell.top1_country||'N/A') + '<div class="rd-small">HHI '+esc(fmt(cell.hhi,3))+' / '+esc(cell.comp_level||'N/A')+'</div>') : '<span class="rd-muted">N/A</span>'; }),
      row('Contacts / P0 / emails', function(c){ var s=c.country.stats||{}; return fmt(s.total,0)+' / '+fmt(s.P0,0)+' / '+fmt(s.emails,0)+'<div class="rd-small">Phones '+fmt(s.phones,0)+' / platforms '+fmt(s.platforms,0)+'</div>'; }),
      row('Top freight lane', function(c){ var l=c.lane; return l ? (esc(l.origin_port||'Origin')+' -> '+esc(l.dest_country||c.country.country)+'<div class="rd-small">'+esc(l.mode||'')+' / '+esc(l.transit_days||'N/A')+'d / '+esc(l.indicative_rate_usd||('$'+fmt(l.rate_usd_num,0)))+'</div>') : '<span class="rd-muted">No lane</span>'; }),
      row('Retail benchmark', function(c){ var b=c.bench; return b ? (fmtUsd(b.per_unit_usd_num,2)+'<div class="rd-small">'+esc(b.grade||'')+' '+esc(b.brand||'')+'</div>') : '<span class="rd-muted">No benchmark</span>'; }),
      row('Recommendation', function(c){ return recommendationHTML(c.result, c.country, c.lane); })
    ];

    table.innerHTML = '<table class="rd-compare-table"><thead><tr><th class="metric">Metric</th>' +
      cols.map(function(c){ return '<th><button class="rd-link" type="button" data-rd-open-country="' + esc(c.country.iso3) + '">' + esc(c.country.country) + '</button><div class="rd-small">' + esc(c.country.iso3) + '</div></th>'; }).join('') +
      '</tr></thead><tbody>' + rows.join('') + '</tbody></table>';

    function row(label, fn) {
      return '<tr><td class="metric">' + esc(label) + '</td>' + cols.map(function(c){ return '<td class="val">' + fn(c) + '</td>'; }).join('') + '</tr>';
    }
  }

  function recommendationHTML(result, country, lane) {
    var score = result.score;
    var band = result.band;
    var action = score >= 70 ? 'Prioritize outreach' : (score >= 45 ? 'Validate with samples' : 'Deprioritize for now');
    var reason = [];
    if (result.components[2].score < 45) reason.push('competition tight');
    if (result.components[3].score < 45) reason.push('tariff friction');
    if (result.components[4].score < 45) reason.push('long transit');
    if (result.components[5].score < 45) reason.push('weak buyer evidence');
    if (!reason.length) reason.push('balanced corridor');
    return '<span class="rd-rec"><span class="rd-dot ' + band.cls + '"></span>' + esc(action) + '</span>' +
      '<div class="rd-small">' + esc(reason.join(', ')) + (lane ? '' : '; add freight quote') + '</div>';
  }
  /* ---------- modal helpers / public API ---------- */
  function openModal(title, bodyHTML, actionsHTML) {
    if (state.ctx && state.ctx.openModal && !state.ctx._rudhoDecisionUsesAtlasModal) {
      // If host provides a generic modal, prefer it; but our signature differs.
      // Host atlas openModal(country, iso3) is specific, so use internal modal.
    }
    var modal = byId('rd-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'rd-modal';
      modal.className = 'modal';
      modal.style.display = 'none';
      modal.innerHTML = '<div class="modal-backdrop" data-rd-close="1"></div>' +
        '<div class="modal-panel" role="dialog" aria-modal="true" aria-label="Decision tool">' +
          '<div class="modal-head">' +
            '<div><div class="modal-title" id="rd-modal-title"></div><div class="modal-sub" id="rd-modal-sub">Decision module</div></div>' +
            '<div class="row">' +
              '<div id="rd-modal-actions" class="row"></div>' +
              '<button class="btn-sm" type="button" data-rd-close="1">Close</button>' +
            '</div>' +
          '</div>' +
          '<div class="modal-body" id="rd-modal-body"></div>' +
        '</div>';
      document.body.appendChild(modal);
      modal.addEventListener('click', function(e){ if (e.target && e.target.getAttribute('data-rd-close')) closeModal(); });
      document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && modal.style.display !== 'none') closeModal(); });
    }
    byId('rd-modal-title').textContent = title || 'Decision tool';
    byId('rd-modal-sub').textContent = 'RUDHO decision module';
    byId('rd-modal-actions').innerHTML = actionsHTML || '';
    byId('rd-modal-body').innerHTML = bodyHTML || '';
    modal.style.display = 'block';
    return modal;
  }
  function closeModal() { var m = byId('rd-modal'); if (m) m.style.display = 'none'; }

  function openCalculator(opts) {
    opts = opts || {};
    var hostId = 'rd-calc-host';
    var body = '<div id="' + hostId + '"></div>';
    openModal('Landed-cost & margin simulator', body, '');
    renderCalculator(hostId, opts);
  }

  function openCompare(opts) {
    opts = opts || {};
    var hostId = 'rd-compare-host';
    var body = '<div id="' + hostId + '"></div>';
    openModal('Corridor comparison', body, '');
    renderCompare(hostId, opts);
  }

  function mountWidgets(ctx) {
    // Optional convenience mounts if host includes placeholders.
    var scoreMount = byId('rd-score-mount');
    if (scoreMount) {
      var country = ctx.getSelectedCountry ? ctx.getSelectedCountry() : null;
      var familySel = byId('familySelect');
      var familyId = familySel ? familySel.value : (getFamilies()[0] && getFamilies()[0].family_id);
      renderScoreCard(scoreMount, country, familyId);
    }
    var calcMount = byId('rd-calculator-mount');
    if (calcMount) renderCalculator(calcMount, {});
    var compareMount = byId('rd-compare-mount');
    if (compareMount) renderCompare(compareMount, {});
  }

  function init(ctx) {
    state.ctx = ctx || {};
    state.atlas = getAtlas();
    if (!state.atlas) {
      // wait for event/poll
      window.addEventListener('rudho:atlas-ready', function onReady(e){
        window.removeEventListener('rudho:atlas-ready', onReady);
        var detail = e && e.detail || {};
        state.ctx = Object.assign({}, state.ctx, detail.ctx || {});
        state.atlas = detail.atlas || getAtlas();
        if (!state.inited) { state.inited = true; mountWidgets(state.ctx); }
      });
      var tries = 0;
      var timer = setInterval(function(){
        tries++; state.atlas = getAtlas();
        if (state.atlas || tries >= CFG.pollMax) {
          clearInterval(timer);
          if (state.atlas && !state.inited) { state.inited = true; mountWidgets(state.ctx); }
        }
      }, CFG.pollMs);
      return { ok: true, deferred: !state.atlas };
    }
    state.inited = true;
    mountWidgets(state.ctx);
    return { ok: true, deferred: false };
  }

  // public API
  window.RudhoDecision = {
    init: init,
    renderScoreCard: renderScoreCard,
    openCalculator: openCalculator,
    openCompare: openCompare,
    computeOpportunity: computeOpportunity,
    _state: state
  };
})();

