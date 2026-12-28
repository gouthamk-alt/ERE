import { getStore } from '@netlify/blobs';
import { createContentBackups } from '../../server/content-backups.mjs';
import { createReaSync } from '../../server/rea-sync.mjs';
import { authenticateAdmin } from '../../server/netlify-auth.mjs';

function service(context) {
  const production = context.deploy.context === 'production';
  const namespace = production ? 'production' : `preview-${context.deploy.id}`;
  return createReaSync({
    contentStore: getStore({ name: `ere-website-content-${namespace}`, consistency: 'strong' }),
    statusStore: getStore({ name: `ere-rea-sync-${namespace}`, consistency: 'strong' }),
    backups: createContentBackups(getStore({ name: `ere-content-backups-${namespace}`, consistency: 'strong' })),
    authorize: authenticateAdmin,
    credentials: {
      clientId: process.env.REA_CLIENT_ID,
      clientSecret: process.env.REA_CLIENT_SECRET,
      agencyId: process.env.REA_AGENCY_ID || 'GYTOPA',
    },
  });
}

export default async function handler(request, context) {
  return service(context).handle(request, context);
}
export const config = { path: '/api/admin/rea-sync' };

export async function scheduledReaSync(context) {
  if (context.deploy.context !== 'production' || process.env.REA_AUTO_SYNC !== 'true') return;
  await service(context).run({ publish: true });
}
