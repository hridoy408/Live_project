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

export function parseLocalDateOnly(dateStr) {
  if (!dateStr) return null;
  const datePart = String(dateStr).slice(0, 10);
  const parts = datePart.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0);
}

/**
 * FR-4: Exclude pairs where the found date/time is earlier than the lost date/time.
 * Found items store a calendar date (YYYY-MM-DD), so strictly earlier calendar
 * days are excluded while same-day entries remain eligible.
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
