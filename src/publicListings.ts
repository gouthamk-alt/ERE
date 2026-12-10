import type { PropertyListing } from './data/initialData';

function addressKey(item: PropertyListing): string {
  return item.address.toLowerCase()
    .replace(/\bstreet\b/g, 'st').replace(/\broad\b/g, 'rd')
    .replace(/\bavenue\b/g, 'ave').replace(/\bparade\b/g, 'pde')
    .replace(/\s+/g, ' ').trim();
}

function rank(item: PropertyListing): number {
  const listingId = item.reaUrl?.match(/\d+\/?$/)?.[0];
  return listingId ? Number.parseInt(listingId, 10) : 0;
}

/** Keep all records in admin, but show one card for each leased address. */
export function publicListings(listings: PropertyListing[]): PropertyListing[] {
  const selected = new Map<string, PropertyListing>();
  for (const item of listings) {
    if (item.status !== 'Leased') continue;
    const key = addressKey(item);
    if (item.title === 'Address available on request') continue;
    const previous = selected.get(key);
    if (!previous || rank(item) > rank(previous)) selected.set(key, item);
  }
  return listings.filter(item => item.status !== 'Leased' || selected.get(addressKey(item)) === item || item.title === 'Address available on request');
}
