const ROBOTS_HEADER = 'noindex, nofollow, noarchive, nosnippet, noimageindex, nocache, notranslate, max-snippet:0';

const BOT_UA_RE = new RegExp([
  'googlebot', 'google-extended', 'googleother', 'apis-google', 'mediapartners-google',
  'bingbot', 'bingpreview', 'msnbot', 'adidxbot',
  'slurp', 'duckduckbot', 'baiduspider', 'yandex', 'sogou', 'exabot', 'seznambot', 'qwantify',
  'gptbot', 'chatgpt-user', 'oai-searchbot', 'claudebot', 'claude-web', 'anthropic-ai',
  'ccbot', 'perplexitybot', 'perplexity', 'bytespider', 'bytedance',
  'applebot', 'amazonbot', 'meta-externalagent', 'meta-externalfetcher', 'facebookexternalhit', 'facebot', 'twitterbot', 'linkedinbot', 'slackbot', 'discordbot', 'whatsapp', 'telegrambot',
  'cohere-ai', 'diffbot', 'imagesiftbot', 'omgili', 'youbot', 'ai2bot', 'friendlycrawler', 'timpibot', 'velenpublicwebcrawler',
  'ia_archiver', 'archive\\.org_bot', 'wayback',
  'semrushbot', 'ahrefsbot', 'mj12bot', 'dotbot', 'dataforseobot', 'blexbot', 'petalbot', 'rogerbot', 'megaindex', 'siteauditbot',
  'screaming frog', 'httrack', 'scrapy', 'heritrix', 'nutch',
  'headlesschrome', 'phantomjs', 'puppeteer', 'playwright', 'selenium',
  'curl/', 'wget/', 'python-requests', 'python-urllib', 'aiohttp', 'httpx', 'go-http-client', 'java/', 'libwww-perl', 'okhttp', 'axios/', 'node-fetch', 'undici', 'postmanruntime'
].join('|'), 'i');

function applySecurityHeaders(headers, isData = false) {
  headers.set('X-Robots-Tag', ROBOTS_HEADER);
  headers.set('X-Frame-Options', 'DENY');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), browsing-topics=()');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  if (isData) {
    headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    headers.set('Pragma', 'no-cache');
  }
}

export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);
  const path = url.pathname.toLowerCase();
  const ua = (request.headers.get('user-agent') || '').trim();

  // Always let well-behaved crawlers read robots.txt so they honor Disallow: /
  if (path === '/robots.txt') {
    const resp = await next();
    const out = new Response(resp.body, resp);
    out.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return out;
  }

  // Strictly block empty UAs, search indexers, AI crawlers, headless browsers & HTTP scrapers
  if (!ua || ua.length < 10 || BOT_UA_RE.test(ua)) {
    const headers = new Headers({
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    applySecurityHeaders(headers, true);
    return new Response('Access denied: automated indexing and scraping are strictly prohibited.', {
      status: 403,
      headers,
    });
  }

  // Protect raw JSON datasets from cross-site scraping & direct browser download navigation
  const isData = path.startsWith('/data/') && path.endsWith('.json');
  if (isData) {
    const fetchSite = (request.headers.get('sec-fetch-site') || '').toLowerCase();
    const fetchDest = (request.headers.get('sec-fetch-dest') || '').toLowerCase();
    const fetchMode = (request.headers.get('sec-fetch-mode') || '').toLowerCase();
    const referer = request.headers.get('referer') || '';

    const isCrossSite = fetchSite === 'cross-site' || (referer && !referer.startsWith(url.origin));
    const isDirectDoc = fetchDest === 'document' && fetchMode === 'navigate';

    if (isCrossSite || isDirectDoc) {
      const headers = new Headers({
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      applySecurityHeaders(headers, true);
      return new Response(JSON.stringify({ error: 'Direct dataset access prohibited. View inside application.' }), {
        status: 403,
        headers,
      });
    }
  }

  const response = await next();
  const secured = new Response(response.body, response);
  applySecurityHeaders(secured.headers, isData);
  return secured;
}
