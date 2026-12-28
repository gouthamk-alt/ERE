const API = 'https://api.realestate.com.au';
const EXPORT_PATH = '/listing/v1/export';

export async function fetchReaExport({ clientId, clientSecret, agencyId = 'GYTOPA', fetcher = fetch }) {
  if (!clientId || !clientSecret) throw new Error('REA Partner credentials are not configured.');
  if (!/^[A-Z]{6}$/.test(agencyId)) throw new Error('Check the REA agency ID.');
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const tokenResponse = await fetcher(`${API}/oauth/token`, {
    method: 'POST', headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials', signal: AbortSignal.timeout(15000), redirect: 'error',
  });
  if (!tokenResponse.ok) throw new Error(`REA authentication failed (${tokenResponse.status}). Check the Partner credentials.`);
  const token = await tokenResponse.json();
  if (!token.access_token || !String(token.scope || '').split(/[\s,]+/).includes('listing:listings:export')) throw new Error('The REA Partner account does not have Listing Export permission.');

  let next = new URL(`${API}${EXPORT_PATH}?agency_id=${agencyId}`);
  const visited = new Set();
  const pages = [];
  let bytes = 0;
  while (next) {
    if (visited.has(next.href) || visited.size >= 20) throw new Error('REA export pagination did not finish safely.');
    visited.add(next.href);
    const response = await fetcher(next.href, { headers: { Authorization: `Bearer ${token.access_token}`, Accept: 'application/xml' }, signal: AbortSignal.timeout(20000), redirect: 'error' });
    if (!response.ok) throw new Error(`REA listing export failed (${response.status}).`);
    const body = await response.text();
    bytes += body.length;
    if (bytes > 2500000 || !/^\s*(?:<\?xml[^>]*>\s*)?<propertyList\b/i.test(body)) throw new Error('REA returned an invalid or oversized listing export.');
    const inner = body.replace(/^\s*(?:<\?xml[^>]*>\s*)?<propertyList\b[^>]*>/i, '').replace(/<\/propertyList>\s*$/i, '');
    if (inner === body) throw new Error('REA returned an incomplete listing export.');
    pages.push(inner);
    const link = response.headers.get('x-next-link');
    if (!link) { next = null; continue; }
    const candidate = new URL(link.startsWith('/v1/export') ? `/listing${link}` : link, API);
    if (candidate.origin !== API || candidate.pathname !== EXPORT_PATH || candidate.searchParams.get('agency_id') !== agencyId || !candidate.searchParams.get('page')) throw new Error('REA returned an unexpected next page link.');
    next = candidate;
  }
  return `<?xml version="1.0"?><propertyList>${pages.join('')}</propertyList>`;
}
