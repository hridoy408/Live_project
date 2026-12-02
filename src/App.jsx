import React, { useEffect, useMemo, useState } from 'react';
import { Briefcase, FilePlus2, GitCompare, PackagePlus } from 'lucide-react';
import { STORAGE_KEYS } from './data/constants';
import { formatDisplayDate, formatDisplayDateTime } from './utils/date';
import { computeAllMatches } from './utils/matching';
import { loadFromStorage, saveToStorage } from './utils/storage';
import { FoundForm } from './components/FoundForm';
import { LostForm } from './components/LostForm';
import { MatchesView } from './components/MatchesView';
import { StatusPill, ToastStack } from './components/ui/Primitives';

function getInitialState() {
  const saved = loadFromStorage(STORAGE_KEYS.STATE, null);
  if (
    saved &&
    Array.isArray(saved.foundItems) &&
    Array.isArray(saved.lostEnquiries)
  ) {
    return {
      foundItems: saved.foundItems,
      lostEnquiries: saved.lostEnquiries,
      nextFoundSeq: Number(saved.nextFoundSeq) || saved.foundItems.length + 101,
      nextLostSeq: Number(saved.nextLostSeq) || saved.lostEnquiries.length + 201,
    };
  }
  return {
    foundItems: [],
    lostEnquiries: [],
    nextFoundSeq: 101,
    nextLostSeq: 201,
  };
}

export default function App() {
  const [appState, setAppState] = useState(getInitialState);
  const [activeTab, setActiveTab] = useState('found'); // 'found' | 'lost' | 'matches'
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.STATE, appState);
  }, [appState]);

  const pushToast = (toast) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, ...toast }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const matches = useMemo(
    () => computeAllMatches(appState.foundItems, appState.lostEnquiries),
    [appState.foundItems, appState.lostEnquiries]
  );

  // FR-1 + FR-4: Save Found Item ("In Store") and immediately compare against open Lost Enquiries
  const handleAddFound = (formData) => {
    const seq = appState.nextFoundSeq;
    const newId = `FND-${seq}`;
    const newItem = {
      id: newId,
      ...formData,
      status: 'In Store',
      createdAt: new Date().toISOString(),
    };

    const nextFoundItems = [newItem, ...appState.foundItems];
    const nextMatches = computeAllMatches(nextFoundItems, appState.lostEnquiries);
    const newMatchCount = nextMatches.filter((m) => m.foundId === newId).length;

    setAppState((prev) => ({
      ...prev,
      foundItems: [newItem, ...prev.foundItems],
      nextFoundSeq: seq + 1,
    }));

    pushToast({
      type: 'success',
      title: `Found item ${newId} saved (In Store)`,
      message:
        newMatchCount > 0
          ? `Automatic matching suggested ${newMatchCount} possible ${newMatchCount === 1 ? 'match' : 'matches'}.`
          : 'Compared against open lost enquiries — no possible match yet.',
    });
  };

  // FR-2 + FR-4: Save Lost Enquiry ("Open") and immediately compare against open Found Items
  const handleAddLost = (formData) => {
    const seq = appState.nextLostSeq;
    const newId = `LST-${seq}`;
    const newEnquiry = {
      id: newId,
      ...formData,
      status: 'Open',
      createdAt: new Date().toISOString(),
    };

    const nextLostEnquiries = [newEnquiry, ...appState.lostEnquiries];
    const nextMatches = computeAllMatches(appState.foundItems, nextLostEnquiries);
    const newMatchCount = nextMatches.filter((m) => m.lostId === newId).length;

    setAppState((prev) => ({
      ...prev,
      lostEnquiries: [newEnquiry, ...prev.lostEnquiries],
      nextLostSeq: seq + 1,
    }));

    pushToast({
      type: 'success',
      title: `Lost enquiry ${newId} saved (Open)`,
      message:
        newMatchCount > 0
          ? `Automatic matching suggested ${newMatchCount} possible ${newMatchCount === 1 ? 'match' : 'matches'}.`
          : 'Compared against In Store items — no possible match yet.',
    });
  };

  return (
    <div className="app-container">
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand-mark">
            <Briefcase size={18} />
          </div>
          <div>
            <div className="brand-title">FoundIt</div>
            <div className="brand-subtitle">Terminal Lost Property — FR-1, FR-2 &amp; FR-4</div>
          </div>
        </div>

        <nav className="tab-nav" aria-label="Primary navigation">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'found' ? 'active' : ''}`}
            onClick={() => setActiveTab('found')}
          >
            <PackagePlus size={16} />
            <span>Add Found Item</span>
            <span className="nav-badge">{appState.foundItems.length}</span>
          </button>

          <button
            type="button"
            className={`tab-btn ${activeTab === 'lost' ? 'active' : ''}`}
            onClick={() => setActiveTab('lost')}
          >
            <FilePlus2 size={16} />
            <span>Add Lost Enquiry</span>
            <span className="nav-badge">{appState.lostEnquiries.length}</span>
          </button>

          <button
            type="button"
            className={`tab-btn ${activeTab === 'matches' ? 'active' : ''}`}
            onClick={() => setActiveTab('matches')}
          >
            <GitCompare size={16} />
            <span>Possible Matches</span>
            <span className="nav-badge">{matches.length}</span>
          </button>
        </nav>
      </header>

      <main className="page-content">
        {activeTab === 'found' && (
          <div className="split-layout">
            <section className="card card-padded" aria-labelledby="fr1-heading">
              <div style={{ marginBottom: 16 }}>
                <h1 id="fr1-heading" className="page-title">Add Found Item</h1>
                <p className="page-subtitle">
                  FR-1: Drivers/staff can log a found item with dropdowns and a prefilled date. Saved with a unique ID and status &quot;In Store&quot;.
                </p>
              </div>
              <FoundForm onSubmit={handleAddFound} />
            </section>

            <section className="card" aria-labelledby="found-list-heading">
              <div className="card-header">
                <h2 id="found-list-heading" className="card-title">
                  Found Items ({appState.foundItems.length})
                </h2>
              </div>

              {appState.foundItems.length === 0 ? (
                <div className="empty-state">
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    No found items logged yet
                  </div>
                  <div style={{ fontSize: 13 }}>
                    Use the form on the left to add a found item.
                  </div>
                </div>
              ) : (
                <div className="report-list">
                  {appState.foundItems.map((item) => (
                    <div key={item.id} className="report-row">
                      <div className="report-row-top">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span className="tabular" style={{ fontWeight: 700 }}>{item.id}</span>
                          <span style={{ fontWeight: 600 }}>{item.colour} {item.type}</span>
                          <span className="form-hint">• {item.route}</span>
                        </div>
                        <StatusPill status={item.status} />
                      </div>
                      <div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                        {item.description}
                      </div>
                      <div className="form-hint tabular">
                        Found: {formatDisplayDate(item.dateFound)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'lost' && (
          <div className="split-layout">
            <section className="card card-padded" aria-labelledby="fr2-heading">
              <div style={{ marginBottom: 16 }}>
                <h1 id="fr2-heading" className="page-title">Add Lost Enquiry</h1>
                <p className="page-subtitle">
                  FR-2: Mr. Alam can record a passenger lost enquiry. Saved with a unique ID and status &quot;Open&quot;.
                </p>
              </div>
              <LostForm onSubmit={handleAddLost} />
            </section>

            <section className="card" aria-labelledby="lost-list-heading">
              <div className="card-header">
                <h2 id="lost-list-heading" className="card-title">
                  Lost Enquiries ({appState.lostEnquiries.length})
                </h2>
              </div>

              {appState.lostEnquiries.length === 0 ? (
                <div className="empty-state">
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    No lost enquiries logged yet
                  </div>
                  <div style={{ fontSize: 13 }}>
                    Use the form on the left to record a passenger enquiry.
                  </div>
                </div>
              ) : (
                <div className="report-list">
                  {appState.lostEnquiries.map((item) => (
                    <div key={item.id} className="report-row">
                      <div className="report-row-top">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span className="tabular" style={{ fontWeight: 700 }}>{item.id}</span>
                          <span style={{ fontWeight: 600 }}>{item.colour} {item.type}</span>
                          <span className="form-hint">• {item.route}</span>
                        </div>
                        <StatusPill status={item.status} />
                      </div>
                      <div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                        {item.description}
                      </div>
                      <div className="form-hint tabular">
                        Approx. Lost: {formatDisplayDateTime(item.dateTimeLost)} • Contact: {item.contactNumber}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'matches' && <MatchesView matches={matches} />}
      </main>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
