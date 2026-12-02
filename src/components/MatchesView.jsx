import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarCheck2,
  Check,
  GitCompare,
  HelpCircle,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { formatDisplayDate, formatDisplayDateTime, getDaysRemaining } from '../utils/date';
import { MATCH_REVIEW_STATUSES } from '../utils/matching';
import {
  HighlightedText,
  RetentionBar,
  ScoreRing,
  StatusPill,
} from './ui/Primitives';

const FILTER_OPTIONS = [
  { id: 'all', label: 'All Matches' },
  { id: MATCH_REVIEW_STATUSES.PENDING, label: 'Pending' },
  { id: MATCH_REVIEW_STATUSES.CONFIRMED, label: 'Confirmed' },
  { id: MATCH_REVIEW_STATUSES.REJECTED, label: 'Rejected' },
  { id: MATCH_REVIEW_STATUSES.INFORMATION_REQUESTED, label: 'Information Requested' },
  { id: 'high', label: 'High Confidence' },
  { id: 'medium', label: 'Medium Confidence' },
];

function BreakdownBars({ breakdown }) {
  if (!breakdown) return null;
  const rows = [
    { key: 'category', title: 'Category', data: breakdown.category },
    { key: 'colour', title: 'Color', data: breakdown.colour },
    { key: 'route', title: 'Route', data: breakdown.route },
    { key: 'description', title: 'Description', data: breakdown.description },
  ];

  return (
    <div className="breakdown-box">
      <div className="breakdown-grid">
        {rows.map(({ key, title, data }) => {
          const pct = data.max > 0 ? Math.round((data.score / data.max) * 100) : 0;
          return (
            <div key={key} className="breakdown-row">
              <div className="breakdown-meta">
                <span>{title}</span>
                <span className="tabular" style={{ fontWeight: 600 }}>
                  {data.score}/{data.max}
                </span>
              </div>
              <div className="breakdown-track" title={data.label}>
                <div
                  className={`breakdown-fill ${pct >= 75 ? 'high' : pct >= 40 ? 'med' : 'low'}`}
                  style={{ width: `${Math.max(pct > 0 ? 8 : 0, pct)}%` }}
                />
              </div>
              <div className="breakdown-sub">{data.label}</div>
            </div>
          );
        })}
      </div>
      <div className="breakdown-date">
        <CalendarCheck2 size={13} style={{ color: 'var(--green-text)', flexShrink: 0 }} />
        <span>
          <strong>Date/Time Compatibility:</strong> {breakdown.dateLabel}
        </span>
      </div>
    </div>
  );
}

export function MatchesView({
  matches,
  rejectedMatches = [],
  errorMessage = '',
  onClearError,
  onRequestConfirmMatch,
  onRequestRejectMatch,
  onOpenNeedInfo,
  onOpenHandOver,
}) {
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleRefresh = () => {
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 180);
  };

  const counts = useMemo(() => {
    return {
      all: matches.length,
      [MATCH_REVIEW_STATUSES.PENDING]: matches.filter(
        (m) => m.reviewStatus === MATCH_REVIEW_STATUSES.PENDING
      ).length,
      [MATCH_REVIEW_STATUSES.CONFIRMED]: matches.filter(
        (m) => m.reviewStatus === MATCH_REVIEW_STATUSES.CONFIRMED
      ).length,
      [MATCH_REVIEW_STATUSES.REJECTED]: rejectedMatches.length,
      [MATCH_REVIEW_STATUSES.INFORMATION_REQUESTED]: matches.filter(
        (m) => m.reviewStatus === MATCH_REVIEW_STATUSES.INFORMATION_REQUESTED
      ).length,
      high: matches.filter((m) => m.score >= 75).length,
      medium: matches.filter((m) => m.score >= 55 && m.score < 75).length,
    };
  }, [matches, rejectedMatches]);

  const filteredMatches = useMemo(() => {
    const source = filter === MATCH_REVIEW_STATUSES.REJECTED ? rejectedMatches : matches;
    const q = searchQuery.trim().toLowerCase();

    return source.filter((m) => {
      if (filter === MATCH_REVIEW_STATUSES.PENDING && m.reviewStatus !== MATCH_REVIEW_STATUSES.PENDING) {
        return false;
      }
      if (filter === MATCH_REVIEW_STATUSES.CONFIRMED && m.reviewStatus !== MATCH_REVIEW_STATUSES.CONFIRMED) {
        return false;
      }
      if (
        filter === MATCH_REVIEW_STATUSES.INFORMATION_REQUESTED &&
        m.reviewStatus !== MATCH_REVIEW_STATUSES.INFORMATION_REQUESTED
      ) {
        return false;
      }
      if (filter === 'high' && m.score < 75) return false;
      if (filter === 'medium' && (m.score < 55 || m.score >= 75)) return false;

      if (q) {
        const hay = [
          m.foundId,
          m.lostId,
          m.found?.type,
          m.found?.colour,
          m.found?.route,
          m.found?.description,
          m.lost?.type,
          m.lost?.colour,
          m.lost?.route,
          m.lost?.description,
          m.lost?.contactNumber,
          ...(m.reasons || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [matches, rejectedMatches, filter, searchQuery]);

  // Group candidates by Lost Enquiry so generic items (e.g. 3 black phones) appear side-by-side
  const groups = useMemo(() => {
    const byLost = new Map();
    for (const m of filteredMatches) {
      if (!byLost.has(m.lostId)) {
        byLost.set(m.lostId, {
          lost: m.lost,
          topScore: m.score,
          candidates: [],
        });
      }
      const group = byLost.get(m.lostId);
      group.candidates.push(m);
      if (m.score > group.topScore) group.topScore = m.score;
    }
    return Array.from(byLost.values()).sort((a, b) => b.topScore - a.topScore);
  }, [filteredMatches]);

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">AI Match Review</h1>
          <p className="page-subtitle">
            Review AI-suggested Lost vs Found pairs side by side. Multiple candidates appear together for generic items.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleRefresh}
          disabled={isLoading}
        >
          <RefreshCw size={14} className={isLoading ? 'spin' : ''} />
          Re-check Matches
        </button>
      </div>

      {/* Business rule banner */}
      <div
        className="card"
        style={{
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          background: 'var(--accent-soft)',
          borderColor: 'transparent',
          color: 'var(--accent-text)',
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        <ShieldCheck size={17} style={{ flexShrink: 0 }} />
        <span>
          AI suggests a possible match, but Mr. Alam makes the final decision. Confirming a match never triggers handover automatically.
        </span>
      </div>

      {/* Error state */}
      {errorMessage && (
        <div
          role="alert"
          className="card"
          style={{
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            background: 'var(--red-bg)',
            borderColor: 'var(--red-border)',
            color: 'var(--red-text)',
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertCircle size={16} />
            <span>{errorMessage}</span>
          </div>
          {onClearError && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--red-text)' }}
              onClick={onClearError}
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ position: 'relative' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            type="text"
            className="input"
            style={{ paddingLeft: 36, height: 38 }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by item ID, category, color, route, description, or phone..."
            aria-label="Search AI match suggestions"
          />
        </div>

        <div className="filter-pills-row" role="tablist" aria-label="Filter matches by status or confidence">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={filter === opt.id}
              className={`filter-chip ${filter === opt.id ? 'active' : ''}`}
              onClick={() => setFilter(opt.id)}
            >
              <span>{opt.label}</span>
              <span className="filter-chip-count tabular">{counts[opt.id] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Loading state */}
      {isLoading ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <Loader2 size={22} className="spin" />
          </div>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            Evaluating open reports...
          </div>
          <div style={{ fontSize: 13 }}>
            Checking category, color, route, description, and date/time compatibility.
          </div>
        </div>
      ) : groups.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <GitCompare size={22} />
          </div>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            {filter === MATCH_REVIEW_STATUSES.REJECTED
              ? 'No rejected match pairs'
              : 'No matches found for this filter'}
          </div>
          <div style={{ fontSize: 13 }}>
            {filter === MATCH_REVIEW_STATUSES.REJECTED
              ? 'Pairs marked "Not a Match" appear here for audit and are permanently excluded from future AI suggestions.'
              : searchQuery
                ? 'Try clearing your search query or switching to All Matches.'
                : 'No Lost and Found pairs currently meet the minimum threshold for this filter.'}
          </div>
          {(filter !== 'all' || searchQuery) && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setFilter('all');
                setSearchQuery('');
              }}
            >
              Show All Matches
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {filter === MATCH_REVIEW_STATUSES.REJECTED && (
            <div className="form-hint" style={{ paddingLeft: 4 }}>
              Showing permanently rejected pairs. These pairs are excluded from AI match suggestions and cannot be re-suggested.
            </div>
          )}

          {groups.map((group) => {
            const { lost, candidates } = group;
            const mergedLostHighlights = Array.from(
              new Set(candidates.flatMap((c) => c.lostHighlights || []))
            );
            const lostItemName = lost.itemName || `${lost.colour} ${lost.type}`;

            return (
              <section key={lost.id} className="match-group-card">
                <div className="match-group-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span className="pill pill-accent">Lost {lost.id}</span>
                    <span style={{ fontWeight: 700, fontSize: 14.5 }}>
                      {lostItemName} — {lost.route}
                    </span>
                    <span className="form-hint tabular" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Phone size={12} />
                      {lost.contactNumber}
                    </span>
                  </div>
                  <span className="pill pill-slate">
                    {candidates.length} {candidates.length === 1 ? 'candidate' : 'candidates side-by-side'}
                  </span>
                </div>

                <div className="match-comparison-body">
                  {/* Left: Lost Item Details */}
                  <div className="report-pane lost-pane">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
                        Lost Item Report
                      </span>
                      <StatusPill status={lost.status} />
                    </div>

                    <div style={{ fontWeight: 700, fontSize: 15 }}>{lostItemName}</div>

                    <div style={{ fontSize: 13.5, lineHeight: 1.55 }}>
                      <HighlightedText
                        text={lost.description}
                        highlights={mergedLostHighlights}
                      />
                    </div>

                    <div className="detail-kv-grid">
                      <div>
                        <span className="detail-k">Category</span>
                        <strong>{lost.type}</strong>
                      </div>
                      <div>
                        <span className="detail-k">Color</span>
                        <strong>{lost.colour}</strong>
                      </div>
                      <div>
                        <span className="detail-k">Lost Route</span>
                        <strong>{lost.route}</strong>
                      </div>
                      <div>
                        <span className="detail-k">Contact</span>
                        <span className="tabular" style={{ fontWeight: 600 }}>{lost.contactNumber}</span>
                      </div>
                      <div style={{ gridColumn: '1 / -1' }}>
                        <span className="detail-k">Lost Date &amp; Approx. Time</span>
                        <span className="tabular" style={{ fontWeight: 500 }}>
                          {formatDisplayDateTime(lost.dateTimeLost)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Found Item Candidate(s) */}
                  <div className="candidates-grid">
                    {candidates.map((m) => {
                      const daysLeft = getDaysRemaining(m.found.dateFound);
                      const foundItemName = m.found.itemName || `${m.found.colour} ${m.found.type}`;
                      const isRejected = m.reviewStatus === MATCH_REVIEW_STATUSES.REJECTED;
                      const isConfirmed = m.reviewStatus === MATCH_REVIEW_STATUSES.CONFIRMED;
                      const infoHistory = m.infoRequests || m.verificationQA || [];

                      return (
                        <div
                          key={m.pairKey}
                          className={`candidate-card ${isConfirmed ? 'confirmed' : ''}`}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <ScoreRing score={m.score} />
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                  <span className="tabular" style={{ fontWeight: 700, fontSize: 13.5 }}>
                                    Found {m.found.id}
                                  </span>
                                  <StatusPill status={m.score >= 75 ? 'High Confidence' : m.score >= 55 ? 'Medium Confidence' : 'Weak'} />
                                  <StatusPill status={m.reviewStatus} />
                                </div>
                                <div style={{ fontWeight: 600, fontSize: 13.5, marginTop: 3 }}>
                                  {foundItemName}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Found item photo if available */}
                          {m.found.imageUrl && (
                            <div className="found-image-wrap">
                              <img
                                src={m.found.imageUrl}
                                alt={`Found item ${m.found.id}`}
                                className="found-item-img"
                              />
                            </div>
                          )}

                          <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>
                            <HighlightedText
                              text={m.found.description}
                              highlights={m.foundHighlights || []}
                            />
                          </div>

                          <div className="detail-kv-grid" style={{ paddingTop: 8 }}>
                            <div>
                              <span className="detail-k">Category</span>
                              <strong>{m.found.type}</strong>
                            </div>
                            <div>
                              <span className="detail-k">Color</span>
                              <strong>{m.found.colour}</strong>
                            </div>
                            <div>
                              <span className="detail-k">Found Route</span>
                              <strong>{m.found.route}</strong>
                            </div>
                            <div>
                              <span className="detail-k">Found Date &amp; Time</span>
                              <span className="tabular" style={{ fontWeight: 500 }}>
                                {m.found.createdAt
                                  ? formatDisplayDateTime(m.found.createdAt)
                                  : formatDisplayDate(m.found.dateFound)}
                              </span>
                            </div>
                            {!m.found.imageUrl && (
                              <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text-muted)', fontSize: 11.5 }}>
                                <ImageIcon size={12} />
                                <span>No item photo uploaded</span>
                              </div>
                            )}
                          </div>

                          {/* AI Matching Breakdown & Reasons */}
                          <BreakdownBars breakdown={m.breakdown} />

                          <div className="reason-chips">
                            {(m.reasons || []).map((r, idx) => (
                              <span key={idx} className="reason-chip">
                                {r}
                              </span>
                            ))}
                          </div>

                          {/* Retention bar */}
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10,
                              paddingTop: 8,
                              borderTop: '1px solid var(--border)',
                              fontSize: 12,
                            }}
                          >
                            <span className="tabular" style={{ color: 'var(--text-muted)' }}>
                              Shelf Date: {formatDisplayDate(m.found.dateFound)}
                            </span>
                            <div style={{ minWidth: 125 }}>
                              <RetentionBar dateFound={m.found.dateFound} status={m.found.status} />
                            </div>
                          </div>

                          {!isRejected && daysLeft <= 5 && (
                            <div
                              style={{
                                fontSize: 11.5,
                                fontWeight: 600,
                                color: daysLeft <= 0 ? 'var(--red-text)' : 'var(--amber-text)',
                              }}
                            >
                              {daysLeft <= 0
                                ? 'Past 30 days — review urgently before disposal'
                                : `Only ${daysLeft} day${daysLeft === 1 ? '' : 's'} remaining before disposal`}
                            </div>
                          )}

                          {/* Decision metadata for Confirmed / Rejected */}
                          {isConfirmed && (
                            <div
                              style={{
                                background: 'var(--green-bg)',
                                color: 'var(--green-text)',
                                borderRadius: 8,
                                padding: '8px 10px',
                                fontSize: 12,
                                fontWeight: 600,
                              }}
                            >
                              Confirmed by {m.confirmedBy || 'Mr. Alam'} on {formatDisplayDateTime(m.confirmedAt)} — Ready for FR-8 Hand Over
                            </div>
                          )}

                          {isRejected && (
                            <div
                              style={{
                                background: 'var(--red-bg)',
                                color: 'var(--red-text)',
                                borderRadius: 8,
                                padding: '8px 10px',
                                fontSize: 12,
                                fontWeight: 600,
                              }}
                            >
                              Rejected by {m.rejectedBy || 'Mr. Alam'} on {formatDisplayDateTime(m.rejectedAt)} — Excluded from future suggestions
                            </div>
                          )}

                          {/* Request More Info History */}
                          {infoHistory.length > 0 && (
                            <div
                              style={{
                                background: 'var(--bg-subtle)',
                                borderRadius: 8,
                                padding: '9px 11px',
                                fontSize: 12,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 6,
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, fontWeight: 700, color: 'var(--text-primary)' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                  <MessageSquare size={12} />
                                  Information Request History ({infoHistory.length})
                                </span>
                                {m.reviewStatus === MATCH_REVIEW_STATUSES.INFORMATION_REQUESTED && (
                                  <span style={{ fontSize: 11, color: 'var(--amber-text)' }}>
                                    Pending verification
                                  </span>
                                )}
                              </div>
                              {infoHistory.map((qa, idx) => (
                                <div key={idx} style={{ borderTop: idx > 0 ? '1px solid var(--border)' : 'none', paddingTop: idx > 0 ? 5 : 0 }}>
                                  <div style={{ fontWeight: 600 }}>
                                    Request: {qa.message || qa.question}
                                  </div>
                                  {qa.answer ? (
                                    <div style={{ color: 'var(--text-secondary)' }}>
                                      Response: {qa.answer}
                                    </div>
                                  ) : (
                                    <div style={{ color: 'var(--amber-text)', fontSize: 11.5 }}>
                                      Awaiting passenger response
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Three Primary Actions (plus separate FR-8 Hand Over when CONFIRMED) */}
                          {!isRejected && (
                            <div
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: 7,
                                marginTop: 'auto',
                                paddingTop: 4,
                              }}
                            >
                              {isConfirmed ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => onOpenHandOver(m)}
                                >
                                  <ShieldCheck size={14} />
                                  Hand Over
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-success btn-sm"
                                  onClick={() => onRequestConfirmMatch(m)}
                                >
                                  <Check size={14} />
                                  Confirm Match
                                </button>
                              )}

                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => onOpenNeedInfo(m)}
                              >
                                <HelpCircle size={14} />
                                Request More Info
                              </button>

                              {!isConfirmed && (
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  style={{ color: 'var(--red-text)' }}
                                  onClick={() => onRequestRejectMatch(m)}
                                >
                                  <X size={14} />
                                  Not a Match
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
