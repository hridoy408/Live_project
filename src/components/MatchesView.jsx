import React, { useMemo, useState } from 'react';
import {
  Check,
  GitCompare,
  HelpCircle,
  MessageSquare,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { formatDisplayDate, formatDisplayDateTime, getDaysRemaining } from '../utils/date';
import {
  HighlightedText,
  RetentionBar,
  ScoreRing,
  StatusPill,
} from './ui/Primitives';

export function MatchesView({
  matches,
  onConfirmMatch,
  onDismissMatch,
  onOpenNeedInfo,
  onOpenHandOver,
}) {
  const [filter, setFilter] = useState('all'); // 'all' | 'pending' | 'needs_info' | 'confirmed'

  const filteredMatches = useMemo(() => {
    if (filter === 'all') return matches;
    return matches.filter((m) => m.reviewStatus === filter);
  }, [matches, filter]);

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

  const counts = useMemo(() => {
    return {
      all: matches.length,
      pending: matches.filter((m) => m.reviewStatus === 'pending').length,
      needs_info: matches.filter((m) => m.reviewStatus === 'needs_info').length,
      confirmed: matches.filter((m) => m.reviewStatus === 'confirmed').length,
    };
  }, [matches]);

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Possible Matches</h1>
          <p className="page-subtitle">
            Side-by-side comparison sorted by match score. Generic items show multiple candidates together.
          </p>
        </div>

        <div className="segmented" role="tablist" aria-label="Filter matches by review state">
          <button
            type="button"
            className={filter === 'all' ? 'active' : ''}
            onClick={() => setFilter('all')}
          >
            All ({counts.all})
          </button>
          <button
            type="button"
            className={filter === 'pending' ? 'active' : ''}
            onClick={() => setFilter('pending')}
          >
            Pending ({counts.pending})
          </button>
          <button
            type="button"
            className={filter === 'needs_info' ? 'active' : ''}
            onClick={() => setFilter('needs_info')}
          >
            Needs Info ({counts.needs_info})
          </button>
          <button
            type="button"
            className={filter === 'confirmed' ? 'active' : ''}
            onClick={() => setFilter('confirmed')}
          >
            Confirmed ({counts.confirmed})
          </button>
        </div>
      </div>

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
          Only Mr. Alam decides. Confirming a match marks it ready for verification — handover happens only after you complete the Hand Over form.
        </span>
      </div>

      {groups.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <GitCompare size={22} />
          </div>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            No matches in this view
          </div>
          <div style={{ fontSize: 13 }}>
            {filter === 'all'
              ? 'All current pairs have been resolved or dismissed.'
              : 'Try switching to "All" to see other suggested pairs.'}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {groups.map((group) => {
            const { lost, candidates } = group;
            const mergedLostHighlights = Array.from(
              new Set(candidates.flatMap((c) => c.lostHighlights))
            );

            return (
              <section key={lost.id} className="match-group-card">
                <div className="match-group-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span className="pill pill-accent">Lost Enquiry {lost.id}</span>
                    <span style={{ fontWeight: 700, fontSize: 14.5 }}>
                      {lost.colour} {lost.type} — {lost.route}
                    </span>
                    <span className="form-hint tabular" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Phone size={12} />
                      {lost.contactNumber}
                    </span>
                  </div>
                  <span className="pill pill-slate">
                    {candidates.length} {candidates.length === 1 ? 'candidate found item' : 'candidates side-by-side'}
                  </span>
                </div>

                <div className="match-comparison-body">
                  {/* Left: Lost Enquiry */}
                  <div className="report-pane lost-pane">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
                        Passenger Lost Report
                      </span>
                      <StatusPill status={lost.status} />
                    </div>

                    <div style={{ fontSize: 14.5, lineHeight: 1.55 }}>
                      <HighlightedText
                        text={lost.description}
                        highlights={mergedLostHighlights}
                      />
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                        gap: 8,
                        paddingTop: 10,
                        borderTop: '1px solid var(--border)',
                        fontSize: 12.5,
                      }}
                    >
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Route: </span>
                        <strong>{lost.route}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Colour: </span>
                        <strong>{lost.colour}</strong>
                      </div>
                      <div style={{ gridColumn: '1 / -1' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Approx. Lost: </span>
                        <span className="tabular">{formatDisplayDateTime(lost.dateTimeLost)}</span>
                      </div>
                      <div style={{ gridColumn: '1 / -1' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Contact: </span>
                        <span className="tabular">{lost.contactNumber}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: 1 or Multiple Candidate Found Items side-by-side */}
                  <div className="candidates-grid">
                    {candidates.map((m) => {
                      const daysLeft = getDaysRemaining(m.found.dateFound);
                      return (
                        <div
                          key={m.pairKey}
                          className={`candidate-card ${m.reviewStatus === 'confirmed' ? 'confirmed' : ''}`}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <ScoreRing score={m.score} />
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                  <span className="tabular" style={{ fontWeight: 700, fontSize: 13.5 }}>
                                    {m.found.id}
                                  </span>
                                  <StatusPill status={m.confidence} />
                                  {m.reviewStatus === 'confirmed' && (
                                    <StatusPill status="Confirmed" />
                                  )}
                                  {m.reviewStatus === 'needs_info' && (
                                    <StatusPill status="Needs Info" />
                                  )}
                                </div>
                                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                                  {m.found.colour} {m.found.type} • {m.found.route}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>
                            <HighlightedText
                              text={m.found.description}
                              highlights={m.foundHighlights}
                            />
                          </div>

                          <div className="reason-chips">
                            {m.reasons.map((r, idx) => (
                              <span key={idx} className="reason-chip">
                                {r}
                              </span>
                            ))}
                          </div>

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
                              Found {formatDisplayDate(m.found.dateFound)}
                            </span>
                            <div style={{ minWidth: 125 }}>
                              <RetentionBar dateFound={m.found.dateFound} status={m.found.status} />
                            </div>
                          </div>

                          {daysLeft <= 5 && (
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

                          {m.verificationQA && m.verificationQA.length > 0 && (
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
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 700, color: 'var(--text-primary)' }}>
                                <MessageSquare size={12} />
                                Verification Notes
                              </div>
                              {m.verificationQA.map((qa, idx) => (
                                <div key={idx}>
                                  <div style={{ fontWeight: 600 }}>Q: {qa.question}</div>
                                  <div style={{ color: 'var(--text-secondary)' }}>A: {qa.answer}</div>
                                </div>
                              ))}
                            </div>
                          )}

                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: 7,
                              marginTop: 'auto',
                              paddingTop: 4,
                            }}
                          >
                            {m.reviewStatus === 'confirmed' ? (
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
                                onClick={() => onConfirmMatch(m)}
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
                              Need More Info
                            </button>

                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ color: 'var(--red-text)' }}
                              onClick={() => onDismissMatch(m)}
                            >
                              <X size={14} />
                              Not a Match
                            </button>
                          </div>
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
