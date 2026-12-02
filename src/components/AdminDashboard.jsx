import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  FileSearch,
  GitCompare,
  HelpCircle,
  Package,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { EXPIRING_SOON_DAYS } from '../data/constants';
import { formatDisplayDate, formatDisplayDateTime, getDaysRemaining } from '../utils/date';
import { MATCH_REVIEW_STATUSES } from '../utils/matching';
import {
  AnimatedCounter,
  HighlightedText,
  RetentionBar,
  ScoreRing,
  StatusPill,
} from './ui/Primitives';

export function AdminDashboard({
  foundItems,
  lostEnquiries,
  matches,
  onNavigate,
  onConfirmMatch,
  onDismissMatch,
  onOpenNeedInfo,
  onOpenHandOver,
  onOpenDispose,
  onOpenAddModal,
}) {
  const activeFound = foundItems.filter(
    (f) => f.status === 'In Store' || f.status === 'Possible Match'
  );
  const openLost = lostEnquiries.filter(
    (l) => l.status === 'Open' || l.status === 'Possible Match'
  );
  const expiringItems = activeFound
    .filter((f) => getDaysRemaining(f.dateFound) <= EXPIRING_SOON_DAYS)
    .sort((a, b) => getDaysRemaining(a.dateFound) - getDaysRemaining(b.dateFound));

  const topMatches = matches.slice(0, 4);

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Terminal Overview</h1>
          <p className="page-subtitle">
            Suggested matches and 30-day shelf retention across all 6 bus routes.
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onOpenAddModal('found')}
          >
            + Add Found
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onOpenAddModal('lost')}
          >
            + Add Lost
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="stat-grid">
        <button
          type="button"
          className="stat-card"
          onClick={() => onNavigate('reports', { kind: 'found' })}
        >
          <div className="stat-top">
            <span>Items in store</span>
            <span className="stat-icon accent">
              <Package size={17} />
            </span>
          </div>
          <div className="stat-value">
            <AnimatedCounter value={activeFound.length} />
          </div>
          <div className="stat-foot">Active found items on shelves</div>
        </button>

        <button
          type="button"
          className="stat-card"
          onClick={() => onNavigate('reports', { kind: 'lost' })}
        >
          <div className="stat-top">
            <span>Open enquiries</span>
            <span className="stat-icon">
              <FileSearch size={17} />
            </span>
          </div>
          <div className="stat-value">
            <AnimatedCounter value={openLost.length} />
          </div>
          <div className="stat-foot">Passengers waiting for match</div>
        </button>

        <button
          type="button"
          className="stat-card"
          onClick={() => onNavigate('matches')}
        >
          <div className="stat-top">
            <span>Possible matches</span>
            <span className="stat-icon accent">
              <GitCompare size={17} />
            </span>
          </div>
          <div className="stat-value">
            <AnimatedCounter value={matches.length} />
          </div>
          <div className="stat-foot">Auto-scored pairs (&ge; 40%)</div>
        </button>

        <button
          type="button"
          className="stat-card"
          onClick={() => onNavigate('reports', { kind: 'found' })}
        >
          <div className="stat-top">
            <span>Expiring soon</span>
            <span className={`stat-icon ${expiringItems.length > 0 ? 'red' : ''}`}>
              <AlertTriangle size={17} />
            </span>
          </div>
          <div
            className="stat-value"
            style={{ color: expiringItems.length > 0 ? 'var(--red-text)' : undefined }}
          >
            <AnimatedCounter value={expiringItems.length} />
          </div>
          <div className="stat-foot">&le; 5 days left or past 30 days</div>
        </button>
      </div>

      {/* Decision Rule Note */}
      <div
        className="card"
        style={{
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          background: 'var(--bg-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
          <ShieldCheck size={17} style={{ color: 'var(--accent-text)', flexShrink: 0 }} />
          <span>
            <strong>Only Mr. Alam decides.</strong> The system only suggests possible matches — no item is ever handed over or disposed automatically.
          </span>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onNavigate('matches')}
        >
          Open AI Match Review
          <ArrowRight size={14} />
        </button>
      </div>

      {/* Main Split: Top Matches + Expiring List */}
      <div className="dashboard-split">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <GitCompare size={17} />
              Top Possible Matches
            </h2>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('matches')}
            >
              View all ({matches.length})
              <ArrowRight size={14} />
            </button>
          </div>

          {topMatches.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <GitCompare size={22} />
              </div>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                No pending matches right now
              </div>
              <div style={{ fontSize: 13 }}>
                New found items and lost enquiries are automatically cross-checked on save.
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {topMatches.map((m) => (
                <div
                  key={m.pairKey}
                  style={{
                    padding: '18px 20px',
                    borderBottom: '1px solid var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <ScoreRing score={m.score} />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span className="tabular" style={{ fontWeight: 700, fontSize: 13.5 }}>
                            {m.foundId} ↔ {m.lostId}
                          </span>
                          <StatusPill status={m.confidence} />
                          {m.reviewStatus !== MATCH_REVIEW_STATUSES.PENDING && (
                            <StatusPill status={m.reviewStatus} />
                          )}
                        </div>
                        <div className="reason-chips" style={{ marginTop: 6 }}>
                          {m.reasons.slice(0, 4).map((r, idx) => (
                            <span key={idx} className="reason-chip">
                              {r}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Side-by-side Lost vs Found */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: 10,
                    }}
                  >
                    <div className="report-pane" style={{ padding: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-muted)' }}>
                        <strong>FOUND • {m.found.route}</strong>
                        <span className="tabular">{formatDisplayDate(m.found.dateFound)}</span>
                      </div>
                      <div style={{ fontSize: 13 }}>
                        <HighlightedText text={m.found.description} highlights={m.foundHighlights} />
                      </div>
                    </div>

                    <div className="report-pane lost-pane" style={{ padding: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-muted)' }}>
                        <strong>LOST • {m.lost.route}</strong>
                        <span className="tabular">{formatDisplayDateTime(m.lost.dateTimeLost)}</span>
                      </div>
                      <div style={{ fontSize: 13 }}>
                        <HighlightedText text={m.lost.description} highlights={m.lostHighlights} />
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {m.reviewStatus === MATCH_REVIEW_STATUSES.CONFIRMED ? (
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
                      Request More Info
                    </button>
                    {m.reviewStatus !== MATCH_REVIEW_STATUSES.CONFIRMED && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--red-text)' }}
                        onClick={() => onDismissMatch(m)}
                      >
                        <X size={14} />
                        Not a Match
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Expiring Soon List */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <AlertTriangle size={17} style={{ color: 'var(--amber-text)' }} />
              Expiring Soon ({expiringItems.length})
            </h2>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('reports', { kind: 'found' })}
            >
              All found
            </button>
          </div>

          {expiringItems.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <Package size={22} />
              </div>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                Nothing expiring soon
              </div>
              <div style={{ fontSize: 13 }}>
                All items in store have more than 5 days left in their 30-day window.
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {expiringItems.map((item) => {
                const remaining = getDaysRemaining(item.dateFound);
                const eligible = remaining <= 0;

                return (
                  <div
                    key={item.id}
                    style={{
                      padding: '15px 20px',
                      borderBottom: '1px solid var(--border)',
                      background: eligible ? 'rgba(185, 28, 28, 0.04)' : undefined,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="tabular" style={{ fontWeight: 700, fontSize: 13 }}>
                          {item.id}
                        </span>
                        <span style={{ fontWeight: 600 }}>
                          {item.colour} {item.type}
                        </span>
                        <span className="pill pill-slate">{item.route}</span>
                      </div>
                      <StatusPill
                        status={eligible ? 'Eligible for disposal' : 'Expiring soon'}
                      />
                    </div>

                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      {item.description}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        marginTop: 2,
                      }}
                    >
                      <RetentionBar dateFound={item.dateFound} status={item.status} />
                      {eligible && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => onOpenDispose(item)}
                        >
                          <Trash2 size={14} />
                          Dispose
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
