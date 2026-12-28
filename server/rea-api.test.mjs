import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchReaExport } from './rea-api.mjs';

const page = value => `<?xml version="1.0"?><propertyList><residential status="current"><uniqueID>${value}</uniqueID></residential></propertyList>`;

test('REA export authenticates with scope and follows agency pagination', async () => {
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith('/oauth/token')) return Response.json({ access_token: 'token', scope: 'listing:listings:export' });
    if (url.includes('page=123')) return new Response(page('second'));
    return new Response(page('first'), { headers: { 'x-next-link': '/v1/export?agency_id=GYTOPA&page=123' } });
  };
  const xml = await fetchReaExport({ clientId: 'id', clientSecret: 'secret', fetcher });
  assert.match(xml, /first/);
  assert.match(xml, /second/);
  assert.equal(calls.length, 3);
  assert.match(calls[0].options.headers.Authorization, /^Basic /);
  assert.equal(calls[2].url, 'https://api.realestate.com.au/listing/v1/export?agency_id=GYTOPA&page=123');
});

test('REA export refuses missing scope and foreign pagination', async () => {
  await assert.rejects(fetchReaExport({ clientId: 'id', clientSecret: 'secret', fetcher: async () => Response.json({ access_token: 'token', scope: 'listing:listings:write' }) }), /Listing Export permission/);
  let count = 0;
  await assert.rejects(fetchReaExport({ clientId: 'id', clientSecret: 'secret', fetcher: async () => ++count === 1
    ? Response.json({ access_token: 'token', scope: 'listing:listings:export' })
    : new Response(page('first'), { headers: { 'x-next-link': 'https://other.example/v1/export?agency_id=GYTOPA&page=1' } }) }), /unexpected next page/);
});
