import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepareIgniteImport } from './ignite-import.mjs';
import { validateItem } from './content.mjs';
import listings from '../staged/rea-listings-preview.json' with { type: 'json' };
import team from './team-seed.json' with { type: 'json' };

const record = ({ id, listingId, status = 'current', underOffer = 'no', price = 'From $900,000' }) => `<residential status="${status}"><uniqueID>${id}</uniqueID><agentID>GYTOPA</agentID><listingId>${listingId}</listingId><underOffer value="${underOffer}"/><address display="yes"><streetNumber>9</streetNumber><street>Example St</street><suburb>APPLECROSS</suburb><state>WA</state><postcode>6153</postcode></address><priceView>${price}</priceView><category name="House"/><features><bedrooms>3</bedrooms></features><listingAgent><name>Wendy Chia</name></listingAgent></residential>`;
const xml = (...records) => `<?xml version="1.0"?><propertyList>${records.join('')}</propertyList>`;

test('Ignite import updates a matched listing and leaves absent listings untouched', () => {
  const existing = listings.find(item => item.reaUrl && item.category !== 'Commercial');
  const listingId = existing.reaUrl.match(/\d+$/)[0];
  const prepared = prepareIgniteImport(xml(record({ id: existing.id, listingId, status: 'sold' })), listings, team, validateItem);
  assert.equal(prepared.listings.length, listings.length);
  assert.equal(prepared.listings.find(item => item.id === existing.id).status, 'Sold');
  assert.deepEqual(prepared.listings.find(item => item.id === existing.id).galleryUrls, existing.galleryUrls);
  assert.ok(prepared.summary.missing.length > 0);
  assert.equal(prepared.summary.added.length, 0);
});

test('Ignite import adds an under-offer listing and rejects a foreign agency', () => {
  const source = xml(record({ id: 'new-listing', listingId: '123456789', underOffer: 'yes' }));
  const prepared = prepareIgniteImport(source, listings, team, validateItem);
  assert.equal(prepared.summary.added.length, 1);
  const added = prepared.listings.at(-1);
  assert.equal(added.status, 'Under Offer');
  assert.equal(added.reaUrl, 'https://www.realestate.com.au/123456789');
  assert.equal(added.agentId, 'agent-wendy-chia');
  assert.throws(() => prepareIgniteImport(source.replace('GYTOPA', 'OTHER'), listings, team, validateItem), /different agency/);
});
