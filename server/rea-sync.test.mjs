import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createReaSync } from './rea-sync.mjs';
import { initialContent } from './content.mjs';

function memoryStore(data) {
  let value = structuredClone(data), version = 1;
  return {
    async getWithMetadata() { return value ? { data: structuredClone(value), etag: String(version) } : null; },
    async setJSON(_key, next, options = {}) {
      if (options.onlyIfMatch && options.onlyIfMatch !== String(version)) return { modified: false };
      value = structuredClone(next); version++;
      return { modified: true, etag: String(version) };
    },
    read: () => value,
  };
}

test('REA sync previews before publishing and records status', async () => {
  const contentStore = memoryStore(initialContent), statusStore = memoryStore(null);
  const fetchExport = async () => `<?xml version="1.0"?><propertyList><residential status="current"><uniqueID>api-test-listing</uniqueID><agentID>GYTOPA</agentID><listingId>123456789</listingId><address display="yes"><streetNumber>1</streetNumber><street>Example Road</street><suburb>APPLECROSS</suburb><state>WA</state><postcode>6153</postcode></address><priceView>Contact Agent</priceView><listingAgent><name>Wendy Chia</name></listingAgent></residential></propertyList>`;
  const service = createReaSync({ contentStore, statusStore, authorize: async () => null, credentials: { clientId: 'id', clientSecret: 'secret' }, fetchExport });
  const preview = await service.run();
  assert.equal(preview.summary.added.length, 1);
  assert.equal(contentStore.read().listings.length, initialContent.listings.length);
  await assert.rejects(service.run({ publish: true, expected: 'wrong' }), /changed since your preview/);
  const result = await service.run({ publish: true, expected: preview.fingerprint });
  assert.equal(result.status.published, true);
  assert.equal(contentStore.read().listings.length, initialContent.listings.length + 1);
  assert.equal((await statusStore.getWithMetadata()).data.outcome, 'success');
});
