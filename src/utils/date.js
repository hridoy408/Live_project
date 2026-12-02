import { RETENTION_DAYS } from '../data/constants.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function getTodayISO() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function getNowDateTimeLocal() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}T${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

export function daysAgoISO(days) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function daysAgoDateTimeISO(days, time = '18:00') {
  return `${daysAgoISO(days)}T${time}`;
}

export function daysAgoTimestamp(days, hour = 10, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function parseLocalDateOnly(dateStr) {
  if (!dateStr) return null;
  const datePart = String(dateStr).slice(0, 10);
  const parts = datePart.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0);
}

export function getDaysElapsed(dateFoundStr) {
  const found = parseLocalDateOnly(dateFoundStr);
  if (!found) return 0;
  const today = parseLocalDateOnly(getTodayISO());
  return Math.max(0, Math.round((today.getTime() - found.getTime()) / MS_PER_DAY));
}

export function getDaysRemaining(dateFoundStr) {
  return RETENTION_DAYS - getDaysElapsed(dateFoundStr);
}

/**
 * FR-4: Exclude pairs where found date/time is earlier than the lost date/time.
 * Found items store a calendar date (driver end-of-shift entry), so same-day
 * found items are NOT excluded against same-day lost times; only strictly earlier
 * calendar days are excluded.
 */
export function isFoundEarlierThanLost(foundDateStr, lostDateTimeStr) {
  const foundDate = parseLocalDateOnly(foundDateStr);
  const lostDate = parseLocalDateOnly(lostDateTimeStr);
  if (!foundDate || !lostDate) return false;
  return foundDate.getTime() < lostDate.getTime();
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '—';
  const d = parseLocalDateOnly(dateStr);
  if (!d) return dateStr;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDisplayDateTime(dateTimeStr) {
  if (!dateTimeStr) return '—';
  const d = new Date(dateTimeStr);
  if (Number.isNaN(d.getTime())) return dateTimeStr;
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}
