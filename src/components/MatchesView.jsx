import React, { useMemo } from 'react';
import { GitCompare, Info, Phone } from 'lucide-react';
import { formatDisplayDate, formatDisplayDateTime } from '../utils/date';
import { HighlightedText, ScoreRing, StatusPill } from './ui/Primitives';

export function MatchesView({ matches }) {
  const groups = useMemo(() => {
    const byLost = new Map();
    for (const m of matches) {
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
  }, [matches]);

  return (
    <div className="section-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Possible Matches</h1>
          <p className="page-subtitle">
            Automatically compares open Found Items (&quot;In Store&quot;) with open Lost Enquiries (&quot;Open&quot;) by type, route, colour, keywords, synonyms, and date/time order.
          </p>
        </div>
      </div>

      <div className="notice-banner">
        <Info size={17} style={{ flexShrink: 0 }} />
        <span>
          Suggestions only — pairs where the found date is earlier than the lost date are excluded, and the system never hands anything over.
        </span>
      </div>

      {groups.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <GitCompare size={22} />
          </div>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            No possible matches yet
          </div>
          <div style={{ fontSize: 13 }}>
            Add a Found Item and a Lost Enquiry to see automatic match suggestions here.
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
                    {candidates.length} {candidates.length === 1 ? 'suggested match' : 'suggested matches'}
                  </span>
                </div>

                <div className="match-comparison-body">
                  <div className="report-pane lost-pane">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="pane-label">Lost Enquiry</span>
                      <StatusPill status={lost.status} />
                    </div>

                    <div style={{ fontSize: 14.5, lineHeight: 1.55 }}>
                      <HighlightedText
                        text={lost.description}
                        highlights={mergedLostHighlights}
                      />
                    </div>

                    <div className="meta-grid">
                      <div>
                        <span className="meta-label">Route: </span>
                        <strong>{lost.route}</strong>
                      </div>
                      <div>
                        <span className="meta-label">Colour: </span>
                        <strong>{lost.colour}</strong>
                      </div>
                      <div style={{ gridColumn: '1 / -1' }}>
                        <span className="meta-label">Approx. Lost: </span>
                        <span className="tabular">{formatDisplayDateTime(lost.dateTimeLost)}</span>
                      </div>
                      <div style={{ gridColumn: '1 / -1' }}>
                        <span className="meta-label">Contact: </span>
                        <span className="tabular">{lost.contactNumber}</span>
                      </div>
                    </div>
                  </div>

                  <div className="candidates-grid">
                    {candidates.map((m) => (
                      <div key={m.pairKey} className="candidate-card">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <ScoreRing score={m.score} />
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span className="tabular" style={{ fontWeight: 700, fontSize: 13.5 }}>
                                {m.found.id}
                              </span>
                              <StatusPill status={m.found.status} />
                              <StatusPill status={m.confidence} />
                            </div>
                            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                              {m.found.colour} {m.found.type} • {m.found.route}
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

                        <div className="candidate-footer">
                          <span className="tabular" style={{ color: 'var(--text-muted)' }}>
                            Found {formatDisplayDate(m.found.dateFound)}
                          </span>
                        </div>
                      </div>
                    ))}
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
