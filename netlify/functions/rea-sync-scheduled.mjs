import { scheduledReaSync } from './rea-sync.mjs';

export default async function handler(_request, context) {
  await scheduledReaSync(context);
  return new Response(null, { status: 204 });
}

// Check at the start of each hour once explicitly enabled in Netlify.
export const config = { schedule: '0 * * * *' };
