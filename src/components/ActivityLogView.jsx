import React, { useMemo, useState } from 'react';
import { History, Search } from 'lucide-react';
import { formatDisplayDateTime } from '../utils/date';

const ACTION_BADGES = {
  'entry added': 'pill-accent',
  'match confirmed': 'pill-green',
  'not a match': 'pill-slate',
  'need more info': 'pill-amber',
  handover: 'pill-green',
  disposal: 'pill-red',
  login: 'pill-slate',
  'enquiry closed': 'pill-slate',
  'demo reset': 'pill-amber',
};

export function ActivityLogView({ activityLog }) {
  const [query, setQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activityLog.filter((entry) => {
      if (actionFilter && entry.action !== actionFilter) return false;
      if (!q) return true;
      return `${entry.who} ${entry.action} ${entry.what} ${entry.id}`
        .toLowerCase()
        .includes(q);
    });
  }, [activityLog, query, actionFilter]);

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Activity Log</h1>
          <p className="page-subtitle">
            Complete audit trail of entries, match decisions, handovers, disposals, and sign-ins.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="filter-bar">
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              className="input"
              style={{ paddingLeft: 34, height: 36 }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search who, action, item ID, or details..."
              aria-label="Search activity log"
            />
          </div>

          <select
            className="select"
            style={{ width: 'auto', height: 36, padding: '0 10px' }}
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            aria-label="Filter by action type"
          >
            <option value="">All Actions</option>
            <option value="entry added">Entry added</option>
            <option value="match confirmed">Match confirmed</option>
            <option value="not a match">Not a match</option>
            <option value="need more info">Need more info</option>
            <option value="handover">Handover</option>
            <option value="disposal">Disposal</option>
            <option value="login">Login</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <History size={22} />
            </div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              No matching log entries
            </div>
            <div style={{ fontSize: 13 }}>
              Try clearing your search or action filter.
            </div>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Who</th>
                  <th>Action</th>
                  <th>What Happened</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((entry) => (
                  <tr key={entry.id}>
                    <td className="tabular" style={{ whiteSpace: 'nowrap', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      {formatDisplayDateTime(entry.when)}
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>{entry.who}</td>
                    <td>
                      <span className={`pill ${ACTION_BADGES[entry.action] || 'pill-slate'}`}>
                        {entry.action}
                      </span>
                    </td>
                    <td>{entry.what}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
