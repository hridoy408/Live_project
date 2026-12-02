import React from 'react';
import { PackageCheck, Clock, Shield } from 'lucide-react';
import { FoundForm } from './FoundForm';
import { RetentionBar, StatusPill } from './ui/Primitives';
import { EXPIRING_SOON_DAYS } from '../data/constants';
import { formatDisplayDate, getDaysRemaining } from '../utils/date';

export function DriverHome({ user, foundItems, onAddFound }) {
  // Driver only sees their own submissions, never matches/lost/handover/logs
  const mySubmissions = foundItems
    .filter((item) => item.submittedBy === user.username)
    .sort((a, b) => {
      const aActive = a.status === 'In Store' || a.status === 'Possible Match';
      const bActive = b.status === 'In Store' || b.status === 'Possible Match';
      const aRem = getDaysRemaining(a.dateFound);
      const bRem = getDaysRemaining(b.dateFound);
      const aUrgent = aActive && aRem <= EXPIRING_SOON_DAYS;
      const bUrgent = bActive && bRem <= EXPIRING_SOON_DAYS;
      if (aUrgent !== bUrgent) return aUrgent ? -1 : 1;
      if (aUrgent && bUrgent) return aRem - bRem;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Driver Found Property Desk</h1>
          <p className="page-subtitle">
            Log an item handed in at the end of your shift. Takes about 10 seconds.
          </p>
        </div>
        <div
          className="pill pill-accent"
          style={{ padding: '6px 12px', fontSize: 12.5 }}
        >
          <Shield size={14} />
          Signed in as {user.name} (Driver)
        </div>
      </div>

      <div className="dashboard-split">
        <section className="card card-padded" aria-labelledby="driver-add-heading">
          <div style={{ marginBottom: 16 }}>
            <h2 id="driver-add-heading" className="card-title">
              Add Found Item
            </h2>
            <p className="page-subtitle" style={{ marginTop: 4 }}>
              Defaults are prefilled for quick entry. Hand physical item to Mr. Alam&apos;s office.
            </p>
          </div>
          <FoundForm onSubmit={onAddFound} submitLabel="Submit Found Item" />
        </section>

        <section className="card" aria-labelledby="driver-submissions-heading">
          <div className="card-header">
            <h2 id="driver-submissions-heading" className="card-title">
              <PackageCheck size={17} />
              My Submissions ({mySubmissions.length})
            </h2>
          </div>

          {mySubmissions.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <Clock size={22} />
              </div>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                No submissions yet
              </div>
              <div style={{ fontSize: 13 }}>
                Items you log on the left will appear here for your shift record.
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {mySubmissions.map((item) => {
                // Hide match status from driver (FR-9): display Possible Match as In Store
                const visibleStatus =
                  item.status === 'Possible Match' ? 'In Store' : item.status;
                const remaining = getDaysRemaining(item.dateFound);
                const isActive =
                  item.status === 'In Store' || item.status === 'Possible Match';

                return (
                  <div
                    key={item.id}
                    style={{
                      padding: '14px 20px',
                      borderBottom: '1px solid var(--border)',
                      background:
                        isActive && remaining <= 0
                          ? 'rgba(185, 28, 28, 0.05)'
                          : isActive && remaining <= EXPIRING_SOON_DAYS
                            ? 'rgba(180, 83, 9, 0.05)'
                            : undefined,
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
                        gap: 10,
                        flexWrap: 'wrap',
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
                      <StatusPill status={visibleStatus} />
                    </div>

                    <div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                      {item.description}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span className="form-hint tabular">
                        Found: {formatDisplayDate(item.dateFound)}
                      </span>
                      {isActive && remaining <= 5 ? (
                        <RetentionBar dateFound={item.dateFound} status={item.status} />
                      ) : (
                        <RetentionBar dateFound={item.dateFound} status={item.status} />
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
