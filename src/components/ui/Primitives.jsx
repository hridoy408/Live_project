import React from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';

export function StatusPill({ status }) {
  const map = {
    'In Store': 'pill-slate',
    Open: 'pill-slate',
    Strong: 'pill-green',
    Possible: 'pill-accent',
    Weak: 'pill-amber',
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

export function ToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => {
        const Icon = toast.type === 'success' ? CheckCircle2 : Info;
        const iconColor =
          toast.type === 'success' ? 'var(--green-text)' : 'var(--accent-text)';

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
