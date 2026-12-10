import { test } from 'node:test';
import assert from 'node:assert/strict';
import { publicListings } from './publicListings';
import type { PropertyListing } from './data/initialData';

const property = (id: string, address: string, status: PropertyListing['status'], reaId?: string): PropertyListing => ({
  id, address, title: address.split(',')[0], suburb: 'Maylands', state: 'WA', postcode: '6051',
  priceDisplay: '$900 per week', numericPrice: 0, category: status === 'Leased' ? 'Leased' : 'Residential Lease',
  status, propertyType: 'House', bedrooms: 3, bathrooms: 2, carSpaces: 1,
  landSizeSqm: 0, buildingAreaSqm: 0, imageUrl: '/placeholder.jpg', agentId: 'wendy',
  featured: false, inspectionTime: '', headline: '', description: '', features: [], listedDate: '',
  ...(reaId ? { reaUrl: `https://www.realestate.com.au/${reaId}` } : {}),
});

test('one public leased card per address; the newest REA listing wins', () => {
  const entries = [
    property('older', '21 THE ANCHORAGE, Maylands WA 6051', 'Leased', '444731664'),
    property('older-unlinked', '21 The Anchorage, Maylands WA 6051', 'Leased'),
    property('different-unit', '22 The Anchorage, Maylands WA 6051', 'Leased', '444731665'),
    property('current', '21 The Anchorage, Maylands WA 6051', 'Available', '445385964'),
  ];
  assert.deepEqual(publicListings(entries).map(x => x.id), ['older', 'different-unit', 'current']);
});

test('newer lease cycles replace older cards without deleting saved records', () => {
  const entries = [
    property('old', '3/144 Wharf Street, Cannington WA 6107', 'Leased', '442172560'),
    property('new', '3/144 Wharf St, Cannington WA 6107', 'Leased', '444394304'),
  ];
  assert.deepEqual(publicListings(entries).map(x => x.id), ['new']);
  assert.equal(entries.length, 2);
});

