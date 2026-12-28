import { fetchReaExport } from './rea-api.mjs';
import { prepareIgniteImport } from './ignite-import.mjs';
import { validateItem } from './content.mjs';
import { withContentBackups } from './content-backups.mjs';
import { createHash } from 'node:crypto';

const CONTENT_KEY = 'website-content-v1';
const STATUS_KEY = 'rea-sync-status';
const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export function createReaSync({ contentStore, statusStore, backups, authorize, credentials, fetchExport = fetchReaExport, now = () => new Date() }) {
  const store = backups ? withContentBackups(contentStore, backups) : contentStore;
  const configured = Boolean(credentials.clientId && credentials.clientSecret);

  async function prepare() {
    if (!configured) throw new Error('Add the REA Partner Client ID and Client Secret in Netlify to connect Listing Export.');
    const entry = await store.getWithMetadata(CONTENT_KEY, { type: 'json' });
    if (!entry?.data || !Array.isArray(entry.data.listings) || !Array.isArray(entry.data.teamMembers)) throw new Error('Website content is unavailable.');
    const xml = await fetchExport(credentials);
    const prepared = prepareIgniteImport(xml, entry.data.listings, entry.data.teamMembers, validateItem);
    return { entry, prepared };
  }

  async function run({ publish = false, expected = '' } = {}) {
    try {
      const { entry, prepared } = await prepare();
      const { summary } = prepared;
      const fingerprint = createHash('sha256').update(JSON.stringify(prepared.listings)).digest('hex');
      if (publish && expected && fingerprint !== expected) throw new Error('REA listings changed since your preview. Check them again before syncing.');
      let changed = false;
      if (publish && (summary.added.length || summary.changed.length)) {
        const data = { ...entry.data, listings: prepared.listings };
        if (JSON.stringify(data).length > 3000000) throw new Error('Website content would exceed its current storage limit.');
        const result = await store.setJSON(CONTENT_KEY, data, { onlyIfMatch: entry.etag });
        if (!result.modified) throw new Error('An admin changed website content during sync. Retry after reviewing it.');
        changed = true;
      }
      const status = {
        at: now().toISOString(), outcome: publish ? 'success' : 'preview',
        sourceCount: summary.sourceCount, added: summary.added.length, updated: summary.changed.length,
        missing: summary.missing.length, published: changed,
      };
      if (publish) await statusStore.setJSON(STATUS_KEY, status);
      return { status, summary, fingerprint };
    } catch (error) {
      if (publish) await statusStore.setJSON(STATUS_KEY, { at: now().toISOString(), outcome: 'error', message: error.message });
      throw error;
    }
  }

  async function handle(request, context = {}) {
    const denied = await authorize(request, context);
    if (denied) return denied;
    const url = new URL(request.url);
    if (url.pathname !== '/api/admin/rea-sync') return reply({ error: 'Not found.' }, 404);
    if (request.method === 'GET') return reply({ configured, status: (await statusStore.getWithMetadata(STATUS_KEY, { type: 'json' }))?.data || null });
    if (request.method !== 'POST') return reply({ error: 'Method not allowed.' }, 405);
    if (request.headers.get('origin') !== url.origin || !request.headers.get('content-type')?.startsWith('application/json')) return reply({ error: 'Request not allowed.' }, 403);
    let input;
    try { input = await request.json(); } catch { return reply({ error: 'Invalid request.' }, 400); }
    if (!['preview', 'publish'].includes(input?.action)) return reply({ error: 'Invalid sync action.' }, 400);
    if (input.action === 'publish' && !/^[a-f0-9]{64}$/.test(input.fingerprint || '')) return reply({ error: 'Check the latest REA listings before syncing.' }, 400);
    try { return reply(await run({ publish: input.action === 'publish', expected: input.fingerprint })); }
    catch (error) { return reply({ error: error.message }, 400); }
  }

  return { run, handle };
}
