import { DEFAULT_MATCH_THRESHOLD } from '../data/constants.js';
import { computeAllMatches } from './matching.js';

/**
 * Recompute statuses on Found Items and Lost Enquiries based on active matches.
 * Keeps Handed Over / Disposed / Resolved / Closed untouched.
 */
export function syncStatusesWithMatches(
  foundItems,
  lostEnquiries,
  dismissedPairs = [],
  matchMeta = {}
) {
  const matches = computeAllMatches(
    foundItems,
    lostEnquiries,
    dismissedPairs,
    matchMeta,
    DEFAULT_MATCH_THRESHOLD
  );
  const matchedFoundIds = new Set(matches.map((m) => m.foundId));
  const matchedLostIds = new Set(matches.map((m) => m.lostId));

  const nextFound = foundItems.map((item) => {
    if (item.status === 'Handed Over' || item.status === 'Disposed') {
      return item;
    }
    return {
      ...item,
      status: matchedFoundIds.has(item.id) ? 'Possible Match' : 'In Store',
    };
  });

  const nextLost = lostEnquiries.map((item) => {
    if (item.status === 'Resolved' || item.status === 'Closed') {
      return item;
    }
    return {
      ...item,
      status: matchedLostIds.has(item.id) ? 'Possible Match' : 'Open',
    };
  });

  return {
    foundItems: nextFound,
    lostEnquiries: nextLost,
    matches,
  };
}

export function appendLog(state, { action, who, what }) {
  const seq = state.nextActivitySeq || state.activityLog.length + 1;
  const entry = {
    id: `ACT-${String(seq).padStart(2, '0')}`,
    action,
    who,
    when: new Date().toISOString(),
    what,
  };
  return {
    activityLog: [entry, ...state.activityLog],
    nextActivitySeq: seq + 1,
  };
}
