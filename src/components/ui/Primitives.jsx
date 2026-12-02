import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X, AlertCircle } from 'lucide-react';
import { EXPIRING_SOON_DAYS, RETENTION_DAYS } from '../../data/constants';
import { getDaysRemaining } from '../../utils/date';

export function StatusPill({ status }) {
  const map = {
    'In Store': 'pill-slate',
    Open: 'pill-slate',
    'Possible Match': 'pill-amber',
    'Handed Over': 'pill-green',
    Resolved: 'pill-green',
    Disposed: 'pill-red',
    Closed: 'pill-slate',
    'Eligible for disposal': 'pill-red',
    'Expiring soon': 'pill-amber',
    Strong: 'pill-green',
    Possible: 'pill-accent',
    Weak: 'pill-slate',
    'High Confidence': 'pill-green',
    'Medium Confidence': 'pill-accent',
    PENDING: 'pill-slate',
    CONFIRMED: 'pill-green',
    REJECTED: 'pill-red',
    INFORMATION_REQUESTED: 'pill-amber',
    Confirmed: 'pill-green',
    'Needs Info': 'pill-amber',
  };
  const cls = map[status] || 'pill-slate';
  return <span className={`pill ${cls}`}>{status}</span>;
}

export function ScoreRing({ score }) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 75
      ? 'var(--green-text)'
      : clamped >= 55
        ? 'var(--accent)'
        : 'var(--amber-text)';

  return (
    <div className="score-ring-wrap" title={`Match score: ${clamped}/100`}>
      <svg width="56" height="56" viewBox="0 0 56 56">
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth="4.5"
        />
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 320ms ease' }}
        />
      </svg>
      <span className="score-ring-label">{clamped}</span>
    </div>
  );
}

export function RetentionBar({ dateFound, status }) {
  if (status === 'Handed Over') {
    return <span className="form-hint">Completed (Handed over)</span>;
  }
  if (status === 'Disposed') {
    return <span className="form-hint">Disposed after retention</span>;
  }

  const remaining = getDaysRemaining(dateFound);
  const clampedRemaining = Math.max(0, Math.min(RETENTION_DAYS, remaining));
  const pct = (clampedRemaining / RETENTION_DAYS) * 100;
  const isExpired = remaining <= 0;
  const isUrgent = remaining > 0 && remaining <= EXPIRING_SOON_DAYS;

  const tone = isExpired ? 'danger' : isUrgent ? 'warn' : 'ok';

  return (
    <div className="retention-cell">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <span
          className="tabular"
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: isExpired
              ? 'var(--red-text)'
              : isUrgent
                ? 'var(--amber-text)'
                : 'var(--text-secondary)',
          }}
        >
          {isExpired
            ? `0 / ${RETENTION_DAYS} days left${remaining < 0 ? ` (${Math.abs(remaining)}d overdue)` : ''}`
            : `${remaining} / ${RETENTION_DAYS} days left`}
        </span>
      </div>
      <div className="retention-bar-track" aria-label={`${clampedRemaining} of ${RETENTION_DAYS} days remaining`}>
        <div
          className={`retention-bar-fill ${tone}`}
          style={{ width: `${isExpired ? 100 : Math.max(4, pct)}%` }}
        />
      </div>
    </div>
  );
}

export function HighlightedText({ text, highlights = [] }) {
  if (!text) return null;
  const validTerms = highlights
    .map((h) => String(h || '').trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  if (validTerms.length === 0) {
    return <span>{text}</span>;
  }

  const escaped = validTerms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = String(text).split(regex);

  return (
    <span>
      {parts.map((part, idx) => {
        const isMatch = validTerms.some((t) => t.toLowerCase() === part.toLowerCase());
        return isMatch ? (
          <mark key={idx} className="highlight-mark">
            {part}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        );
      })}
    </span>
  );
}

export function AnimatedCounter({ value }) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    let raf = 0;
    const start = display;
    const end = Number(value) || 0;
    if (start === end) return;
    const duration = 220;
    const t0 = performance.now();

    const tick = (now) => {
      const progress = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className="tabular">{display}</span>;
}

export function ToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'warning'
              ? AlertTriangle
              : toast.type === 'error'
                ? AlertCircle
                : Info;
        const iconColor =
          toast.type === 'success'
            ? 'var(--green-text)'
            : toast.type === 'warning'
              ? 'var(--amber-text)'
              : toast.type === 'error'
                ? 'var(--red-text)'
                : 'var(--accent-text)';

        return (
          <div key={toast.id} className="toast">
            <Icon size={18} style={{ color: iconColor, marginTop: 1, flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{toast.title}</div>
              {toast.message && (
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {toast.message}
                </div>
              )}
            </div>
            <button
              type="button"
              className="btn-ghost"
              style={{ border: 'none', padding: 4, borderRadius: 6 }}
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
