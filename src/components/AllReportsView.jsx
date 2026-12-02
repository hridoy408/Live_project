import React, { useMemo, useState } from 'react';
import {
  FileText,
  GitCompare,
  Phone,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  EXPIRING_SOON_DAYS,
  FOUND_STATUSES,
  ITEM_COLOURS,
  ITEM_TYPES,
  LOST_STATUSES,
  ROUTES,
} from '../data/constants';
import { formatDisplayDate, formatDisplayDateTime, getDaysRemaining } from '../utils/date';
import { RetentionBar, StatusPill } from './ui/Primitives';

export function AllReportsView({
  foundItems,
  lostEnquiries,
  initialKind = 'all',
  globalSearch = '',
  onGlobalSearchChange,
  onOpenAddModal,
  onOpenDispose,
  onOpenHandoverDetail,
  onCloseEnquiry,
  onNavigateMatches,
}) {
  const [kindTab, setKindTab] = useState(initialKind); // 'all' | 'found' | 'lost'
  const [typeFilter, setTypeFilter] = useState('');
  const [colourFilter, setColourFilter] = useState('');
  const [routeFilter, setRouteFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const statusOptions = useMemo(() => {
    if (kindTab === 'found') return [...FOUND_STATUSES, 'Expiring soon', 'Eligible for disposal'];
    if (kindTab === 'lost') return LOST_STATUSES;
    return Array.from(new Set([...FOUND_STATUSES, ...LOST_STATUSES, 'Expiring soon', 'Eligible for disposal']));
  }, [kindTab]);

  const unifiedRows = useMemo(() => {
    const foundRows = foundItems.map((f) => {
      const remaining = getDaysRemaining(f.dateFound);
      const isActive = f.status === 'In Store' || f.status === 'Possible Match';
      const isUrgent = isActive && remaining <= EXPIRING_SOON_DAYS;
      const isEligibleDisposal = isActive && remaining <= 0;
      return {
        kind: 'found',
        id: f.id,
        type: f.type,
        colour: f.colour,
        route: f.route,
        dateOnly: f.dateFound,
        dateLabel: formatDisplayDate(f.dateFound),
        description: f.description,
        status: f.status,
        isUrgent,
        isEligibleDisposal,
        daysRemaining: remaining,
        createdAt: f.createdAt,
        raw: f,
      };
    });

    const lostRows = lostEnquiries.map((l) => ({
      kind: 'lost',
      id: l.id,
      type: l.type,
      colour: l.colour,
      route: l.route,
      dateOnly: (l.dateTimeLost || '').slice(0, 10),
      dateLabel: formatDisplayDateTime(l.dateTimeLost),
      description: l.description,
      status: l.status,
      isUrgent: false,
      isEligibleDisposal: false,
      daysRemaining: 999,
      createdAt: l.createdAt,
      raw: l,
    }));

    const merged = [...foundRows, ...lostRows];

    const q = globalSearch.trim().toLowerCase();

    return merged
      .filter((row) => {
        if (kindTab !== 'all' && row.kind !== kindTab) return false;
        if (typeFilter && row.type !== typeFilter) return false;
        if (colourFilter && row.colour !== colourFilter) return false;
        if (routeFilter && row.route !== routeFilter) return false;
        if (dateFilter && row.dateOnly !== dateFilter) return false;
        if (statusFilter) {
          if (statusFilter === 'Eligible for disposal') {
            if (!row.isEligibleDisposal) return false;
          } else if (statusFilter === 'Expiring soon') {
            if (!row.isUrgent) return false;
          } else if (row.status !== statusFilter) {
            return false;
          }
        }
        if (q) {
          const hay = `${row.id} ${row.kind} ${row.type} ${row.colour} ${row.route} ${row.description} ${row.status} ${row.raw.contactNumber || ''} ${row.raw.submittedByName || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // FR-7: <= 5 days remaining moved to top of lists
        if (a.isUrgent !== b.isUrgent) return a.isUrgent ? -1 : 1;
        if (a.isUrgent && b.isUrgent) return a.daysRemaining - b.daysRemaining;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }, [
    foundItems,
    lostEnquiries,
    kindTab,
    typeFilter,
    colourFilter,
    routeFilter,
    dateFilter,
    statusFilter,
    globalSearch,
  ]);

  const hasActiveFilters =
    Boolean(globalSearch || typeFilter || colourFilter || routeFilter || dateFilter || statusFilter);

  const clearFilters = () => {
    if (onGlobalSearchChange) onGlobalSearchChange('');
    setTypeFilter('');
    setColourFilter('');
    setRouteFilter('');
    setDateFilter('');
    setStatusFilter('');
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">All Reports</h1>
          <p className="page-subtitle">
            Unified register for Found Items and Lost Enquiries. Items with &le; 5 days remaining are pinned to the top.
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onOpenAddModal('found')}
          >
            <Plus size={15} />
            Add Found
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onOpenAddModal('lost')}
          >
            <Plus size={15} />
            Add Lost
          </button>
        </div>
      </div>

      <div className="card">
        {/* Tabs & Filter Bar */}
        <div className="filter-bar">
          <div className="segmented" role="tablist" aria-label="Report type filter">
            <button
              type="button"
              className={kindTab === 'all' ? 'active' : ''}
              onClick={() => setKindTab('all')}
            >
              All ({foundItems.length + lostEnquiries.length})
            </button>
            <button
              type="button"
              className={kindTab === 'found' ? 'active' : ''}
              onClick={() => setKindTab('found')}
            >
              Found ({foundItems.length})
            </button>
            <button
              type="button"
              className={kindTab === 'lost' ? 'active' : ''}
              onClick={() => setKindTab('lost')}
            >
              Lost ({lostEnquiries.length})
            </button>
          </div>

          <div style={{ position: 'relative', flex: '1 1 200px', minWidth: 180 }}>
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
              value={globalSearch}
              onChange={(e) => onGlobalSearchChange && onGlobalSearchChange(e.target.value)}
              placeholder="Search description, ID, phone..."
              aria-label="Search all reports"
            />
          </div>

          <select
            className="select"
            style={{ width: 'auto', height: 36, padding: '0 10px' }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by item type"
          >
            <option value="">All Types</option>
            {ITEM_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: 'auto', height: 36, padding: '0 10px' }}
            value={colourFilter}
            onChange={(e) => setColourFilter(e.target.value)}
            aria-label="Filter by colour"
          >
            <option value="">All Colours</option>
            {ITEM_COLOURS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: 'auto', height: 36, padding: '0 10px' }}
            value={routeFilter}
            onChange={(e) => setRouteFilter(e.target.value)}
            aria-label="Filter by route"
          >
            <option value="">All Routes</option>
            {ROUTES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <input
            type="date"
            className="input"
            style={{ width: 'auto', height: 36, padding: '0 10px' }}
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
          />

          <select
            className="select"
            style={{ width: 'auto', height: 36, padding: '0 10px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            {statusOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={clearFilters}
            >
              <RotateCcw size={13} />
              Clear
            </button>
          )}
        </div>

        {/* Table */}
        {unifiedRows.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <FileText size={22} />
            </div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              No matching reports found
            </div>
            <div style={{ fontSize: 13 }}>
              Try adjusting your filters or search query.
            </div>
            {hasActiveFilters && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Report</th>
                  <th>Item &amp; Description</th>
                  <th>Route</th>
                  <th>Date</th>
                  <th>Retention / Contact</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {unifiedRows.map((row) => (
                  <tr
                    key={row.id}
                    className={
                      row.isEligibleDisposal
                        ? 'row-urgent'
                        : row.isUrgent
                          ? 'row-warning'
                          : ''
                    }
                  >
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <span className="tabular" style={{ fontWeight: 700, fontSize: 13 }}>
                          {row.id}
                        </span>
                        <span
                          className={`pill ${row.kind === 'found' ? 'pill-accent' : 'pill-slate'}`}
                          style={{ width: 'fit-content', fontSize: 11 }}
                        >
                          {row.kind === 'found' ? 'Found' : 'Lost'}
                        </span>
                      </div>
                    </td>

                    <td style={{ maxWidth: 340 }}>
                      <div style={{ fontWeight: 600 }}>
                        {row.colour} {row.type}
                      </div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>
                        {row.description}
                      </div>
                      {row.kind === 'found' && row.raw.submittedByName && (
                        <div className="form-hint" style={{ marginTop: 2 }}>
                          Logged by {row.raw.submittedByName}
                        </div>
                      )}
                    </td>

                    <td>
                      <span className="pill pill-slate">{row.route}</span>
                    </td>

                    <td className="tabular" style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>
                      {row.dateLabel}
                    </td>

                    <td>
                      {row.kind === 'found' ? (
                        <RetentionBar dateFound={row.raw.dateFound} status={row.status} />
                      ) : (
                        <div
                          className="tabular"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 13,
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <Phone size={13} />
                          {row.raw.contactNumber}
                        </div>
                      )}
                    </td>

                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                        <StatusPill status={row.status} />
                        {row.isEligibleDisposal ? (
                          <StatusPill status="Eligible for disposal" />
                        ) : (
                          row.isUrgent && <StatusPill status="Expiring soon" />
                        )}
                      </div>
                    </td>

                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'flex-end' }}>
                        {row.status === 'Possible Match' && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={onNavigateMatches}
                          >
                            <GitCompare size={13} />
                            Review
                          </button>
                        )}

                        {row.kind === 'found' && row.isEligibleDisposal && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => onOpenDispose(row.raw)}
                          >
                            <Trash2 size={13} />
                            Dispose
                          </button>
                        )}

                        {row.kind === 'found' && row.status === 'Handed Over' && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onOpenHandoverDetail(row.raw)}
                          >
                            <Receipt size={13} />
                            Receipt
                          </button>
                        )}

                        {row.kind === 'lost' &&
                          (row.status === 'Open' || row.status === 'Possible Match') && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => onCloseEnquiry(row.raw)}
                              title="Close lost enquiry without handover"
                            >
                              <XCircle size={13} />
                              Close
                            </button>
                          )}
                      </div>
                    </td>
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
