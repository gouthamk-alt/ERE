import { DOMParser } from '@xmldom/xmldom';

const children = node => Array.from(node?.childNodes || []).filter(child => child.nodeType === 1);
const child = (node, name) => children(node).find(item => item.tagName === name);
const value = (node, name) => child(node, name)?.textContent?.trim() || '';
const number = text => Number.parseFloat(String(text || '').replace(/,/g, '')) || 0;
const kind = node => node.tagName === 'rental' ? 'lease' : node.tagName === 'commercial' ? 'commercial' : 'sale';
const commercialType = node => child(node, 'commercialListingType')?.getAttribute('value') || '';
const listingIdOf = item => item.reaUrl?.match(/\d+\/?$/)?.[0]?.replace('/', '');
const capitalize = text => /^[A-Z\s&'-]+$/.test(text) ? text.toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase()) : text;
const active = status => ['Available', 'Under Offer', 'Under Contract'].includes(status);

function statusOf(node) {
  if (value(node, 'listingId') === '445501472') return 'Leased'; // Confirmed by the office.
  if (node.getAttribute('status') === 'sold') return 'Sold';
  if (node.getAttribute('status') === 'leased') return 'Leased';
  if (node.getAttribute('status') === 'offmarket') return 'Off-Market';
  return child(node, 'underOffer')?.getAttribute('value') === 'yes' ? 'Under Offer' : 'Available';
}

function addressOf(node) {
  const address = child(node, 'address');
  const unit = value(address, 'subNumber');
  const streetNumber = value(address, 'streetNumber');
  const street = capitalize(value(address, 'street'));
  const title = address?.getAttribute('display') === 'no' ? 'Address available on request' : `${unit && streetNumber ? `${unit}/` : unit ? `${unit} ` : ''}${streetNumber}${streetNumber ? ' ' : ''}${street}`.trim();
  const suburb = capitalize(value(address, 'suburb'));
  const state = value(address, 'state');
  const postcode = value(address, 'postcode');
  return { title, suburb, state, postcode, address: `${title}, ${suburb} ${state} ${postcode}` };
}

function categoryOf(node, status) {
  if (kind(node) === 'commercial') return 'Commercial';
  if (status === 'Sold') return 'Sold';
  if (status === 'Leased') return 'Leased';
  return kind(node) === 'lease' ? 'Residential Lease' : 'Residential Sale';
}

function badgeOf(node, status) {
  if (status !== 'Available') return status;
  if (kind(node) === 'commercial') return commercialType(node) === 'Both' ? 'For Sale or Lease' : commercialType(node) === 'Sale' ? 'For Sale' : 'For Lease';
  return kind(node) === 'lease' ? 'For Lease' : 'For Sale';
}

function propertyTypeOf(node) {
  if (kind(node) === 'commercial') {
    const category = child(node, 'commercialCategory')?.getAttribute('name');
    return ['Retail', 'Offices', 'Industrial/Warehouse', 'Showrooms/Bulky Goods'].includes(category) ? category : 'Commercial Suite';
  }
  if (node.tagName === 'land') return 'Vacant Land';
  if (node.tagName === 'rural') return 'Mixed Farming';
  return ({ House: 'House', Apartment: 'Apartment', Unit: 'Unit', Townhouse: 'Townhouse' })[child(node, 'category')?.getAttribute('name')] || 'Residential';
}

function areaOf(node) {
  const area = child(node, 'area');
  return child(area, 'range') ? 0 : number(area?.textContent);
}

export function prepareIgniteImport(xmlText, currentListings, teamMembers, validateItem) {
  if (typeof xmlText !== 'string' || xmlText.length > 2500000 || !/^\s*<\?xml|^\s*<propertyList\b/.test(xmlText)) throw new Error('Choose an Ignite listing XML export under 2.5 MB.');
  if (/<!DOCTYPE|<!ENTITY/i.test(xmlText)) throw new Error('This XML contains unsupported declarations.');
  const errors = [];
  const document = new DOMParser({ errorHandler: { warning: message => errors.push(message), error: message => errors.push(message), fatalError: message => errors.push(message) } }).parseFromString(xmlText, 'text/xml');
  if (errors.length || document.documentElement?.tagName !== 'propertyList') throw new Error('This is not a valid Ignite property export.');
  const records = children(document.documentElement);
  if (!records.length || records.length > 1500 || records.some(node => value(node, 'agentID') !== 'GYTOPA' || !value(node, 'listingId') || !value(node, 'uniqueID'))) throw new Error('The export is empty, too large, or belongs to a different agency.');
  const agentByName = new Map(teamMembers.map(member => [member.name.toLowerCase(), member.id]));
  const byRea = new Map(currentListings.filter(item => listingIdOf(item)).map(item => [listingIdOf(item), item]));
  const byId = new Map(currentListings.map(item => [item.id, item]));
  const used = new Set();
  const sourceIds = new Set();
  const additions = [], changes = [], warnings = [];
  let skippedOffMarketCommercial = 0;
  const next = [...currentListings];
  for (const node of records) {
    const commercial = kind(node) === 'commercial';
    const listingId = value(node, 'listingId');
    if (listingId === '445716336' && /grest easter/i.test(value(child(node, 'address'), 'street'))) {
      warnings.push('308/239 Grest Easter Hwy: address and suburb conflict with the existing catalogue. Correct it in Ignite before importing.');
      continue;
    }
    if (sourceIds.has(listingId)) throw new Error(`The export repeats REA listing ${listingId}.`);
    sourceIds.add(listingId);
    const uniqueId = value(node, 'uniqueID');
    const existing = byRea.get(listingId) || byId.get(uniqueId);
    if (existing && used.has(existing.id)) throw new Error(`Two exported records match ${existing.address}.`);
    if (existing) used.add(existing.id);
    const status = statusOf(node);
    const category = categoryOf(node, status);
    const rental = kind(node) === 'lease';
    const rent = number(value(node, 'rent'));
    const priceView = value(node, 'priceView');
    const priceDisplay = rental ? rent ? `$${rent.toLocaleString('en-AU')} per week` : 'Contact Agent' : priceView || 'Contact Agent';
    const reaUrl = commercial ? `https://www.realcommercial.com.au/property-${listingId}` : `https://www.realestate.com.au/${listingId}`;
    if (existing) {
      const updated = validateItem('listings', { ...existing, status, category, priceDisplay: commercial && (!priceView || !active(status)) ? existing.priceDisplay : priceDisplay, badgeText: badgeOf(node, status), reaUrl: commercial && existing.reaUrl?.includes('realcommercial.com.au') ? existing.reaUrl : reaUrl });
      if (JSON.stringify(updated) !== JSON.stringify(existing)) {
        next[next.findIndex(item => item.id === existing.id)] = updated;
        changes.push({ id: existing.id, address: existing.address, from: existing.status, to: status, priceDisplay: updated.priceDisplay });
      }
      continue;
    }
    if (commercial && status === 'Off-Market') {
      skippedOffMarketCommercial++;
      continue;
    }
    const address = addressOf(node);
    if (commercial && currentListings.some(item => item.category === 'Commercial' && item.address.toLowerCase() === address.address.toLowerCase())) {
      warnings.push(`${address.address}: a commercial listing already exists at this address but its REA ID does not match. Review it manually to avoid a duplicate.`);
      continue;
    }
    const photoUrls = children(child(node, 'objects')).filter(item => item.tagName === 'img').map(item => item.getAttribute('url') || '').filter(url => /^https?:\/\/i2\.au\.reastatic\.net\//i.test(url)).slice(0, 100).map(url => url.replace(/^http:/, 'https:'));
    const agentNames = children(node).filter(item => item.tagName === 'listingAgent').map(item => value(item, 'name').toLowerCase());
    const matchedAgents = agentNames.map(name => agentByName.get(name)).filter(Boolean);
    const agentId = matchedAgents[0] || teamMembers.find(member => member.name === 'Wendy Chia')?.id;
    if (!agentId) throw new Error('Add a lead agent before importing listings.');
    if (!matchedAgents.length) warnings.push(`${address.address}: agent was not matched; Wendy was assigned.`);
    if (!photoUrls.length) warnings.push(`${address.address}: no photo in the export.`);
    const feature = child(node, 'features');
    const newId = byId.has(uniqueId) || additions.some(item => item.id === uniqueId) ? `${uniqueId}-${listingId}` : uniqueId;
    const item = validateItem('listings', {
      id: newId, ...address, priceDisplay, numericPrice: 0, category, status, badgeText: badgeOf(node, status),
      propertyType: propertyTypeOf(node),
      bedrooms: number(value(feature, 'bedrooms')), bathrooms: number(value(feature, 'bathrooms')),
      carSpaces: number(value(feature, 'garages')) + number(value(feature, 'carports')) + number(value(feature, 'openSpaces')),
      landSizeSqm: areaOf(child(node, 'landDetails')), buildingAreaSqm: areaOf(child(node, 'buildingDetails')),
      imageUrl: photoUrls[0] || '', galleryUrls: photoUrls, agentId, ...(matchedAgents[1] ? { coAgentId: matchedAgents[1] } : {}),
      featured: false, inspectionTime: '', headline: value(node, 'headline') || address.title,
      description: value(node, 'description'), features: [], listedDate: '', reaUrl,
    });
    additions.push(item);
    next.push(item);
  }
  if (next.length > 1000) throw new Error('The combined catalogue exceeds the website limit.');
  if (skippedOffMarketCommercial) warnings.push(`${skippedOffMarketCommercial} off-market commercial records were left out of the new listings.`);
  const unlinkedCommercial = currentListings.filter(item => item.category === 'Commercial' && !used.has(item.id) && !item.reaUrl && active(item.status));
  if (unlinkedCommercial.length) warnings.push(`${unlinkedCommercial.length} current website commercial listings have no REA ID to match against the export. They remain unchanged for manual review.`);
  const missing = currentListings.filter(item => !used.has(item.id) && item.reaUrl && active(item.status)).map(item => item.address);
  if (missing.length) warnings.push(`${missing.length} current website listings are absent from this export. They will remain unchanged for review.`);
  if (additions.some(item => item.imageUrl.startsWith('https://'))) warnings.push('Photos for new listings load from REA until copied into the website media library.');
  return { listings: next, summary: { sourceCount: records.length, added: additions.map(item => ({ id: item.id, address: item.address, status: item.status })), changed: changes, missing, warnings } };
}
