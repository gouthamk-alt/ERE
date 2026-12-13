import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepareIgniteImport } from './ignite-import.mjs';
import { validateItem } from './content.mjs';
import listings from '../staged/rea-listings-preview.json' with { type: 'json' };
import team from './team-seed.json' with { type: 'json' };

const record = ({ id, listingId, status = 'current', underOffer = 'no', price = 'From $900,000' }) => `<residential status="${status}"><uniqueID>${id}</uniqueID><agentID>GYTOPA</agentID><listingId>${listingId}</listingId><underOffer value="${underOffer}"/><address display="yes"><streetNumber>9</streetNumber><street>Example St</street><suburb>APPLECROSS</suburb><state>WA</state><postcode>6153</postcode></address><priceView>${price}</priceView><category name="House"/><features><bedrooms>3</bedrooms></features><listingAgent><name>Wendy Chia</name></listingAgent></residential>`;
const xml = (...records) => `<?xml version="1.0"?><propertyList>${records.join('')}</propertyList>`;
const commercial = ({ id = 'commercial-new', listingId = '505296852', status = 'current', address = 'Milligan Street', streetNumber = '69', subNumber = '1', priceView = '' } = {}) => `<commercial status="${status}"><uniqueID>${id}</uniqueID><agentID>GYTOPA</agentID><listingId>${listingId}</listingId><commercialCategory name="Offices"/><commercialListingType value="Lease"/><address display="yes"><subNumber>${subNumber}</subNumber><streetNumber>${streetNumber}</streetNumber><street>${address}</street><suburb>PERTH</suburb><state>WA</state><postcode>6000</postcode></address><priceView>${priceView}</priceView><buildingDetails><area>76</area></buildingDetails><headline>CBD office</headline><description>Street-front office.</description><listingAgent><name>Wendy Chia</name></listingAgent></commercial>`;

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

test('Ignite commercial records add an office with a Realcommercial link and skip new off-market records', () => {
  const source = xml(commercial(), commercial({ id: 'old-commercial', listingId: '505052596', status: 'offmarket', address: 'Old Street', subNumber: '', streetNumber: '2' }));
  const prepared = prepareIgniteImport(source, listings, team, validateItem);
  assert.equal(prepared.summary.added.length, 1);
  const added = prepared.listings.at(-1);
  assert.equal(added.category, 'Commercial');
  assert.equal(added.propertyType, 'Offices');
  assert.equal(added.buildingAreaSqm, 76);
  assert.equal(added.badgeText, 'For Lease');
  assert.equal(added.reaUrl, 'https://www.realcommercial.com.au/property-505296852');
  assert.match(prepared.summary.warnings.join(' '), /1 off-market commercial/);
});

test('Ignite commercial import matches a manually published listing and preserves its edited price and copy', () => {
  const live = validateItem('listings', { ...listings[0], id: 'milligan-live', title: '1/69 Milligan Street', address: '1/69 Milligan Street, Perth WA 6000', category: 'Commercial', status: 'Available', badgeText: 'For Lease', propertyType: 'Offices', priceDisplay: '$35,527 p.a. excl. GST and outgoings', description: 'Office-approved copy', reaUrl: 'https://www.realcommercial.com.au/for-lease/property-1-69-milligan-street-perth-wa-6000-505296852' });
  const prepared = prepareIgniteImport(xml(commercial()), [...listings, live], team, validateItem);
  assert.equal(prepared.summary.added.length, 0);
  assert.equal(prepared.summary.changed.length, 0);
  assert.equal(prepared.listings.at(-1).priceDisplay, live.priceDisplay);
  assert.equal(prepared.listings.at(-1).description, live.description);
  assert.equal(prepared.listings.at(-1).reaUrl, live.reaUrl);
});

test('Ignite commercial import holds an unmatched same-address record for manual review', () => {
  const live = { ...listings[0], id: 'commercial-manual', address: '1/69 Milligan Street, Perth WA 6000', category: 'Commercial', reaUrl: undefined };
  const prepared = prepareIgniteImport(xml(commercial()), [...listings, live], team, validateItem);
  assert.equal(prepared.summary.added.length, 0);
  assert.match(prepared.summary.warnings.join(' '), /avoid a duplicate/);
});
