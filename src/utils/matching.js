import { DEFAULT_MATCH_THRESHOLD, ROUTES } from '../data/constants.js';
import { isFoundEarlierThanLost } from './date.js';

export const SYNONYM_GROUPS = [
  {
    id: 'bag',
    label: 'Bag',
    kind: 'type',
    terms: [
      'school bag',
      'backpack',
      'bagpack',
      'rucksack',
      'satchel',
      'handbag',
      'duffel',
      'tote bag',
      'bag',
    ],
  },
  {
    id: 'phone',
    label: 'Phone',
    kind: 'type',
    terms: [
      'smartphone',
      'cellphone',
      'mobile phone',
      'handset',
      'mobile',
      'phone',
      'iphone',
      'android',
      'samsung',
      'xiaomi',
      'realme',
      'redmi',
      'oppo',
      'vivo',
    ],
  },
  {
    id: 'books',
    label: 'Contents',
    kind: 'content',
    terms: [
      'exercise books',
      'exercise book',
      'notebooks',
      'notebook',
      'textbooks',
      'textbook',
      'books',
      'book',
      'copies',
    ],
  },
  {
    id: 'umbrella',
    label: 'Umbrella',
    kind: 'type',
    terms: ['umbrella', 'chhata', 'brolly', 'parasol'],
  },
  {
    id: 'shoes',
    label: 'Shoes',
    kind: 'type',
    terms: [
      'single shoe',
      'sneakers',
      'sneaker',
      'sandals',
      'sandal',
      'slippers',
      'slipper',
      'shoes',
      'shoe',
      'boots',
      'boot',
    ],
  },
  {
    id: 'wallet',
    label: 'Wallet',
    kind: 'type',
    terms: ['cardholder', 'moneybag', 'wallet', 'purse'],
  },
  {
    id: 'keys',
    label: 'Keys',
    kind: 'type',
    terms: ['keychain', 'keyring', 'keys', 'key'],
  },
  {
    id: 'charger',
    label: 'Accessories',
    kind: 'content',
    terms: ['power bank', 'powerbank', 'charger', 'charging cable', 'cable', 'adapter', 'earbuds', 'earphones'],
  },
  {
    id: 'documents',
    label: 'Documents',
    kind: 'type',
    terms: ['driving licence', 'student id', 'id card', 'documents', 'document', 'certificate', 'passport', 'nid', 'folder', 'file'],
  },
  {
    id: 'glasses',
    label: 'Eyewear',
    kind: 'content',
    terms: ['sunglasses', 'spectacles', 'glasses', 'eyeglass'],
  },
];

export const COLOUR_GROUPS = [
  {
    id: 'dark',
    terms: ['black', 'dark', 'navy', 'charcoal'],
  },
  {
    id: 'blue',
    terms: ['blue', 'navy', 'sky blue'],
  },
  {
    id: 'grey',
    terms: ['grey', 'gray', 'silver', 'ash'],
  },
  {
    id: 'brown',
    terms: ['brown', 'tan', 'khaki', 'beige', 'leather'],
  },
];

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'was', 'are', 'were', 'in', 'on', 'at', 'to', 'for',
  'of', 'from', 'by', 'with', 'and', 'or', 'my', 'his', 'her', 'their', 'our',
  'son', 'daughter', 'wife', 'husband', 'some', 'has', 'have', 'had', 'left',
  'found', 'lost', 'forgot', 'dropped', 'inside', 'bus', 'coach', 'seat',
  'colour', 'color', 'pm', 'am', 'around', 'about', 'near', 'under', 'back',
  'very', 'one', 'two', 'three', 'it', 'its', 'that', 'this', 'there', 'here',
  'row', 'express', 'morning', 'evening', 'night', 'afternoon',
]);

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findMatchedTerm(textLower, terms) {
  for (const term of terms) {
    const regex = new RegExp(`\\b${escapeRegex(term)}\\b`, 'i');
    if (regex.test(textLower)) {
      return term;
    }
  }
  return null;
}

function tokenizeKeywords(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function getColourFamily(colourLower) {
  return COLOUR_GROUPS.filter((g) => g.terms.includes(colourLower)).map((g) => g.id);
}

function extractColourFromText(textLower, fallbackColour) {
  const fb = (fallbackColour || '').toLowerCase();
  if (fb && fb !== 'other') return fb;
  const known = ['black', 'dark', 'navy', 'blue', 'red', 'brown', 'grey', 'gray', 'white', 'green', 'yellow', 'silver'];
  return findMatchedTerm(textLower, known) || fb;
}

function inferTypeGroup(itemType, descLower) {
  const typeLower = (itemType || '').toLowerCase();
  for (const group of SYNONYM_GROUPS) {
    if (group.kind !== 'type') continue;
    if (group.id === typeLower || group.label.toLowerCase() === typeLower) {
      return group.id;
    }
  }
  for (const group of SYNONYM_GROUPS) {
    if (group.kind !== 'type') continue;
    if (findMatchedTerm(descLower, group.terms)) {
      return group.id;
    }
  }
  return typeLower;
}

export function getPairKey(foundId, lostId) {
  return `${foundId}__${lostId}`;
}

export const MATCH_REVIEW_STATUSES = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  REJECTED: 'REJECTED',
  INFORMATION_REQUESTED: 'INFORMATION_REQUESTED',
};

export function normalizeReviewStatus(status) {
  switch (String(status || '').toLowerCase()) {
    case 'confirmed':
      return MATCH_REVIEW_STATUSES.CONFIRMED;
    case 'rejected':
      return MATCH_REVIEW_STATUSES.REJECTED;
    case 'needs_info':
    case 'information_requested':
      return MATCH_REVIEW_STATUSES.INFORMATION_REQUESTED;
    case 'pending':
    default:
      return MATCH_REVIEW_STATUSES.PENDING;
  }
}

/**
 * Compute match score (0-100), human-readable reasons, and highlighted tokens
 * for a single (found, lost) pair. Returns null if ineligible or score < threshold.
 */
export function scorePair(found, lost, options = {}) {
  const threshold = options.threshold ?? DEFAULT_MATCH_THRESHOLD;

  if (!found || !lost) return null;
  if (!['In Store', 'Possible Match'].includes(found.status)) return null;
  if (!['Open', 'Possible Match'].includes(lost.status)) return null;

  // FR-4: Exclude pairs where found date/time is earlier than lost date/time
  if (isFoundEarlierThanLost(found.dateFound, lost.dateTimeLost)) {
    return null;
  }

  const fDesc = (found.description || '').toLowerCase();
  const lDesc = (lost.description || '').toLowerCase();

  let score = 0;
  const reasons = [];
  const foundHighlights = new Set();
  const lostHighlights = new Set();

  let categoryScore = 0;
  let categoryLabel = 'Unmatched';
  let routeScore = 0;
  let routeLabel = 'Different route';
  let colourScore = 0;
  let colourLabel = 'Different or unspecified';

  // 1. Item Type (max 30 pts)
  const fTypeLower = (found.type || '').toLowerCase();
  const lTypeLower = (lost.type || '').toLowerCase();
  const fTypeGroup = inferTypeGroup(found.type, fDesc);
  const lTypeGroup = inferTypeGroup(lost.type, lDesc);

  if (fTypeLower === lTypeLower && fTypeLower !== 'other') {
    categoryScore = 30;
    categoryLabel = `Exact category (${found.type})`;
    score += 30;
    reasons.push(`Item type: ${found.type}`);
  } else if (fTypeGroup && lTypeGroup && fTypeGroup === lTypeGroup) {
    categoryScore = 24;
    categoryLabel = `Related category (${fTypeGroup})`;
    score += 24;
    reasons.push(`Type match: ${fTypeGroup}`);
  } else if (
    fTypeLower !== 'other' &&
    lTypeLower !== 'other' &&
    fTypeLower !== lTypeLower
  ) {
    // Concrete mismatched types (e.g. Phone vs Umbrella)
    return null;
  } else {
    categoryLabel = 'Other / unspecified';
  }

  // 2. Route (max 25 pts)
  const fRoute = (found.route || '').trim();
  const lRoute = (lost.route || '').trim();
  if (fRoute && lRoute && fRoute.toLowerCase() === lRoute.toLowerCase()) {
    routeScore = 25;
    routeLabel = `Exact route (${fRoute})`;
    score += 25;
    reasons.push(`Same route: ${fRoute}`);
    if (fDesc.includes(fRoute.toLowerCase())) foundHighlights.add(fRoute);
    if (lDesc.includes(lRoute.toLowerCase())) lostHighlights.add(lRoute);
  } else if (fRoute && lDesc.includes(fRoute.toLowerCase())) {
    routeScore = 18;
    routeLabel = `Route mentioned (${fRoute})`;
    score += 18;
    reasons.push(`Route mentioned: ${fRoute}`);
    foundHighlights.add(fRoute);
    lostHighlights.add(fRoute);
  } else if (lRoute && fDesc.includes(lRoute.toLowerCase())) {
    routeScore = 18;
    routeLabel = `Route mentioned (${lRoute})`;
    score += 18;
    reasons.push(`Route mentioned: ${lRoute}`);
    foundHighlights.add(lRoute);
    lostHighlights.add(lRoute);
  }

  // 3. Colour (max 20 pts)
  const fColour = extractColourFromText(fDesc, found.colour);
  const lColour = extractColourFromText(lDesc, lost.colour);
  if (fColour && lColour && fColour !== 'other' && lColour !== 'other') {
    if (fColour === lColour) {
      colourScore = 20;
      colourLabel = `Exact match (${fColour})`;
      score += 20;
      reasons.push(`Same colour: ${fColour}`);
      if (fDesc.includes(fColour)) foundHighlights.add(fColour);
      if (lDesc.includes(lColour)) lostHighlights.add(lColour);
    } else {
      const fFam = getColourFamily(fColour);
      const lFam = getColourFamily(lColour);
      const sharedFam = fFam.some((id) => lFam.includes(id));
      if (sharedFam) {
        colourScore = 17;
        colourLabel = `Close shade (${fColour} ≈ ${lColour})`;
        score += 17;
        reasons.push(`Colour close: ${fColour} ≈ ${lColour}`);
        if (fDesc.includes(fColour)) foundHighlights.add(fColour);
        if (lDesc.includes(lColour)) lostHighlights.add(lColour);
      }
    }
  }

  // 4. Description & Contents Synonyms + Keywords (max 25 pts)
  let descScore = 0;
  const matchedGroupIds = new Set();

  for (const group of SYNONYM_GROUPS) {
    const fTerm = findMatchedTerm(fDesc, group.terms);
    const lTerm = findMatchedTerm(lDesc, group.terms);
    if (fTerm && lTerm) {
      matchedGroupIds.add(group.id);
      foundHighlights.add(fTerm);
      lostHighlights.add(lTerm);

      if (group.kind === 'content') {
        descScore += fTerm === lTerm ? 14 : 12;
        reasons.push(
          fTerm === lTerm
            ? `${group.label}: ${fTerm}`
            : `${group.label}: ${fTerm} ≈ ${lTerm}`
        );
      } else {
        // Type synonym in description (e.g. backpack ≈ school bag, chhata ≈ umbrella)
        if (fTerm !== lTerm) {
          descScore += 8;
          reasons.push(`Description: ${fTerm} ≈ ${lTerm}`);
        } else {
          descScore += 10;
        }
      }
    }
  }

  // Additional plain keyword overlap (excluding routes, colours, already-matched synonym tokens)
  const routeSet = new Set(ROUTES.map((r) => r.toLowerCase()));
  const colourSet = new Set([fColour, lColour, 'dark', 'black', 'navy', 'blue', 'red', 'brown', 'grey', 'white', 'green', 'yellow', 'silver']);
  const alreadyHighlighted = new Set(
    [...foundHighlights, ...lostHighlights].flatMap((t) => t.toLowerCase().split(/\s+/))
  );

  const fTokens = new Set(tokenizeKeywords(fDesc));
  const lTokens = new Set(tokenizeKeywords(lDesc));
  const extraMatches = [];

  for (const tok of fTokens) {
    if (routeSet.has(tok) || colourSet.has(tok) || alreadyHighlighted.has(tok)) continue;
    if (lTokens.has(tok)) {
      extraMatches.push(tok);
      foundHighlights.add(tok);
      lostHighlights.add(tok);
    }
  }

  if (extraMatches.length > 0) {
    descScore += Math.min(12, extraMatches.length * 6);
    reasons.push(`Keywords: ${extraMatches.slice(0, 3).join(', ')}`);
  }

  const clampedDescScore = Math.min(25, descScore);
  score += clampedDescScore;
  score = Math.min(100, Math.round(score));

  if (score < threshold) return null;

  const confidence =
    score >= 75 ? 'Strong' : score >= 55 ? 'Possible' : 'Weak';

  const sameDay =
    String(found.dateFound || '').slice(0, 10) ===
    String(lost.dateTimeLost || '').slice(0, 10);

  return {
    pairKey: getPairKey(found.id, lost.id),
    foundId: found.id,
    lostId: lost.id,
    found,
    lost,
    score,
    confidence,
    reasons,
    breakdown: {
      category: { score: categoryScore, max: 30, label: categoryLabel },
      colour: { score: colourScore, max: 20, label: colourLabel },
      route: { score: routeScore, max: 25, label: routeLabel },
      description: {
        score: clampedDescScore,
        max: 25,
        label:
          clampedDescScore >= 16
            ? 'Strong keyword & synonym overlap'
            : clampedDescScore > 0
              ? 'Partial keyword overlap'
              : 'No shared keywords',
      },
      dateCompatible: true,
      dateLabel: sameDay
        ? 'Same day (found on lost date)'
        : 'Found after lost date/time',
    },
    foundHighlights: Array.from(foundHighlights),
    lostHighlights: Array.from(lostHighlights),
  };
}

/**
 * Compute all valid match suggestions across current found & lost lists.
 * Respects dismissedPairs ("Not a Match") and attaches any matchMeta (CONFIRMED / INFORMATION_REQUESTED).
 */
export function computeAllMatches(foundItems, lostEnquiries, dismissedPairs = [], matchMeta = {}, threshold = DEFAULT_MATCH_THRESHOLD) {
  const dismissedSet = new Set(dismissedPairs);
  const matches = [];

  for (const lost of lostEnquiries) {
    if (!['Open', 'Possible Match'].includes(lost.status)) continue;
    for (const found of foundItems) {
      if (!['In Store', 'Possible Match'].includes(found.status)) continue;
      const key = getPairKey(found.id, lost.id);
      if (dismissedSet.has(key)) continue;

      const result = scorePair(found, lost, { threshold });
      if (result) {
        const meta = matchMeta[key] || {};
        const requests = meta.verificationQA || meta.infoRequests || [];
        matches.push({
          ...result,
          reviewStatus: normalizeReviewStatus(meta.reviewStatus),
          verificationQA: requests,
          infoRequests: requests,
          confirmedAt: meta.confirmedAt || null,
          confirmedBy: meta.confirmedBy || null,
        });
      }
    }
  }

  matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.foundId.localeCompare(b.foundId);
  });

  return matches;
}
