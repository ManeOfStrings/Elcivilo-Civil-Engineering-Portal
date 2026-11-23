/**
 * Cloudflare Worker CDN Proxy for Supabase Storage / Cloudflare R2
 * 
 * Benefits:
 * - 100% FREE Egress bandwidth (Cloudflare charges $0 for cached egress)
 * - Absorbs all student PDF downloads and previews on Cloudflare edge (300+ data centers)
 * - Automatically injects 1-year Cache-Control headers (max-age=31536000, immutable)
 * - Drastically drops Supabase Storage egress to nearly 0 MB
 * 
 * Deployment:
 * 1. Go to Cloudflare Dashboard -> Workers & Pages -> Create Application -> Create Worker.
 * 2. Paste this code into the editor.
 * 3. Set the environment variable SUPABASE_PROJECT_URL (e.g., https://your-project.supabase.co).
 * 4. Deploy! Your worker gets a free URL like: https://elcivilo-cdn.<your-subdomain>.workers.dev
 * 5. Add to Vercel/environment: VITE_STORAGE_CDN_URL="https://elcivilo-cdn.<your-subdomain>.workers.dev"
 */

export default {
  async fetch(request, env, ctx) {
    // Only allow safe GET and HEAD requests to prevent unauthorized mutations
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    const url = new URL(request.url);

    // Target Supabase Storage URL
    // Can be configured in Worker Environment Variables as SUPABASE_PROJECT_URL
    const supabaseOrigin = (env?.SUPABASE_PROJECT_URL || 'https://your-project.supabase.co').replace(/\/$/, '');

    // Construct the backend Supabase Storage URL
    // Example: https://elcivilo-cdn.workers.dev/academic-vault/notes/123.pdf
    // maps to: https://your-project.supabase.co/storage/v1/object/public/academic-vault/notes/123.pdf
    let pathname = url.pathname;
    if (!pathname.startsWith('/storage/v1/object/public/')) {
      pathname = `/storage/v1/object/public${pathname.startsWith('/') ? '' : '/'}${pathname}`;
    }

    const targetUrl = `${supabaseOrigin}${pathname}${url.search}`;

    // Cloudflare Edge Cache API: check if this file is already in Cloudflare Edge cache
    const cacheKey = new Request(targetUrl, request);
    const cache = caches.default;
    let response = await cache.match(cacheKey);

    if (response) {
      // Served from Cloudflare Edge Cache ($0 egress, ultra fast)
      const cachedHeaders = new Headers(response.headers);
      cachedHeaders.set('X-Cache-Status', 'HIT-Cloudflare-Edge');
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: cachedHeaders,
      });
    }

    // Cache MISS: Fetch from origin (Supabase Storage) once
    const originResponse = await fetch(targetUrl, {
      method: request.method,
      headers: {
        'Accept': request.headers.get('Accept') || '*/*',
        'User-Agent': 'Elcivilo-Cloudflare-CDN/1.0',
      },
    });

    if (!originResponse.ok) {
      return originResponse;
    }

    // Build new response with aggressive 1-year cache headers
    const newHeaders = new Headers(originResponse.headers);
    newHeaders.set('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
    newHeaders.set('Access-Control-Allow-Origin', '*');
    newHeaders.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    newHeaders.set('X-Cache-Status', 'MISS-Cached-To-Cloudflare');
    newHeaders.set('X-Robots-Tag', 'noindex, nofollow, noarchive');

    response = new Response(originResponse.body, {
      status: originResponse.status,
      statusText: originResponse.statusText,
      headers: newHeaders,
    });

    // Store in Cloudflare's global edge cache for subsequent visitors
    ctx.waitUntil(cache.put(cacheKey, response.clone()));

    return response;
  },
};

