import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  FilePlus2,
  FileText,
  GitCompare,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PackagePlus,
  RotateCcw,
  Search,
  Sun,
  ChevronDown,
} from 'lucide-react';
import { STORAGE_KEYS, USERS } from './data/constants';
import { createInitialSeedData } from './data/seedData';
import { computeAllMatches, MATCH_REVIEW_STATUSES, normalizeReviewStatus } from './utils/matching';
import { loadFromStorage, removeFromStorage, saveToStorage } from './utils/storage';
import { appendLog, syncStatusesWithMatches } from './utils/store';
import { LoginScreen } from './components/LoginScreen';
import { DriverHome } from './components/DriverHome';
import { AdminDashboard } from './components/AdminDashboard';
import { MatchesView } from './components/MatchesView';
import { AllReportsView } from './components/AllReportsView';
import { ActivityLogView } from './components/ActivityLogView';
import { FoundForm } from './components/FoundForm';
import { LostForm } from './components/LostForm';
import {
  AddReportModal,
  DisposeConfirmModal,
  HandoverDetailModal,
  HandOverModal,
  MatchDecisionConfirmModal,
  NeedMoreInfoModal,
  ResetDemoModal,
} from './components/Modals';
import { ToastStack } from './components/ui/Primitives';

function getInitialAppState() {
  const saved = loadFromStorage(STORAGE_KEYS.STATE, null);
  if (
    saved &&
    Array.isArray(saved.foundItems) &&
    Array.isArray(saved.lostEnquiries) &&
    Array.isArray(saved.activityLog)
  ) {
    return {
      ...saved,
      dismissedPairs: Array.isArray(saved.dismissedPairs) ? saved.dismissedPairs : [],
      rejectedMatches: Array.isArray(saved.rejectedMatches) ? saved.rejectedMatches : [],
      matchMeta: saved.matchMeta && typeof saved.matchMeta === 'object' ? saved.matchMeta : {},
    };
  }
  const fresh = { ...createInitialSeedData(), rejectedMatches: [] };
  saveToStorage(STORAGE_KEYS.STATE, fresh);
  return fresh;
}

function getInitialSession() {
  const saved = loadFromStorage(STORAGE_KEYS.SESSION, null);
  if (!saved || typeof saved !== 'object') return null;
  const matchedUser = USERS.find(
    (u) => u.username === saved.username && u.role === saved.role
  );
  if (!matchedUser) {
    removeFromStorage(STORAGE_KEYS.SESSION);
    return null;
  }
  return {
    id: matchedUser.id,
    username: matchedUser.username,
    name: matchedUser.name,
    role: matchedUser.role,
    title: matchedUser.title,
    initials: matchedUser.initials,
  };
}

export default function App() {
  const [appState, setAppState] = useState(getInitialAppState);
  const [session, setSession] = useState(getInitialSession);
  const [theme, setTheme] = useState(() => loadFromStorage(STORAGE_KEYS.THEME, 'light'));

  const [activeNav, setActiveNav] = useState('dashboard');
  const [reportsInitialKind, setReportsInitialKind] = useState('all');
  const [globalSearch, setGlobalSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  // Modals
  const [addModalKind, setAddModalKind] = useState(null); // 'found' | 'lost' | null
  const [needInfoMatch, setNeedInfoMatch] = useState(null);
  const [handOverMatch, setHandOverMatch] = useState(null);
  const [pendingDecision, setPendingDecision] = useState(null); // { type: 'confirm' | 'reject', match }
  const [matchError, setMatchError] = useState('');
  const [disposeItem, setDisposeItem] = useState(null);
  const [handoverDetailItem, setHandoverDetailItem] = useState(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const [toasts, setToasts] = useState([]);
  const userMenuRef = useRef(null);

  // Persist appState safely
  useEffect(() => {
    const savedOk = saveToStorage(STORAGE_KEYS.STATE, appState);
    if (!savedOk) {
      setMatchError('Unable to save changes to browser storage. Check storage permissions.');
    }
  }, [appState]);

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
    saveToStorage(STORAGE_KEYS.THEME, theme);
  }, [theme]);

  // Close user menu on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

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
    () =>
      computeAllMatches(
        appState.foundItems,
        appState.lostEnquiries,
        appState.dismissedPairs,
        appState.matchMeta
      ),
    [appState.foundItems, appState.lostEnquiries, appState.dismissedPairs, appState.matchMeta]
  );

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleLogin = (user) => {
    const userSession = {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      title: user.title,
      initials: user.initials,
    };
    setSession(userSession);
    saveToStorage(STORAGE_KEYS.SESSION, userSession);
    setActiveNav(user.role === 'admin' ? 'dashboard' : 'driver');
    setGlobalSearch('');

    setAppState((prev) => ({
      ...prev,
      ...appendLog(prev, {
        action: 'login',
        who: `${user.name} (${user.role === 'admin' ? 'Admin' : 'Driver'})`,
        what: `Signed in to FoundIt`,
      }),
    }));

    pushToast({
      type: 'success',
      title: `Welcome back, ${user.name}`,
      message:
        user.role === 'admin'
          ? 'Terminal dashboard and match review ready.'
          : 'Driver quick-entry desk ready.',
    });
  };

  const handleLogout = () => {
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
    setSession(null);
    removeFromStorage(STORAGE_KEYS.SESSION);
  };

  const handleNavigate = (nav, opts = {}) => {
    setActiveNav(nav);
    if (nav === 'reports' && opts.kind) {
      setReportsInitialKind(opts.kind);
    } else if (nav === 'reports' && !opts.kind) {
      setReportsInitialKind('all');
    }
    setMobileMenuOpen(false);
  };

  const handleAddFound = (formData) => {
    if (!session) return;
    const seq = appState.nextFoundSeq || appState.foundItems.length + 101;
    const newId = `FND-${seq}`;
    const newItem = {
      id: newId,
      ...formData,
      status: 'In Store',
      submittedBy: session.username,
      submittedByName: session.name,
      createdAt: new Date().toISOString(),
    };

    const nextFoundList = [newItem, ...appState.foundItems];
    const synced = syncStatusesWithMatches(
      nextFoundList,
      appState.lostEnquiries,
      appState.dismissedPairs,
      appState.matchMeta
    );
    const newMatchesCount = synced.matches.filter((m) => m.foundId === newId).length;

    setAppState((prev) => {
      const prevSeq = prev.nextFoundSeq || prev.foundItems.length + 101;
      const itemId = `FND-${prevSeq}`;
      const item = { ...newItem, id: itemId };
      const nextSynced = syncStatusesWithMatches(
        [item, ...prev.foundItems],
        prev.lostEnquiries,
        prev.dismissedPairs,
        prev.matchMeta
      );
      const logPatch = appendLog(prev, {
        action: 'entry added',
        who: `${session.name} (${session.role === 'admin' ? 'Admin' : 'Driver'})`,
        what: `Added Found Item ${itemId}: ${formData.colour} ${formData.type} on ${formData.route} route`,
      });
      return {
        ...prev,
        foundItems: nextSynced.foundItems,
        lostEnquiries: nextSynced.lostEnquiries,
        nextFoundSeq: prevSeq + 1,
        ...logPatch,
      };
    });

    if (session.role === 'driver') {
      pushToast({
        type: 'success',
        title: `Found item ${newId} saved`,
        message: 'Logged to your submissions list and handed to terminal office.',
      });
    } else {
      pushToast({
        type: 'success',
        title: `Found item ${newId} saved`,
        message:
          newMatchesCount > 0
            ? `Auto-match found ${newMatchesCount} possible lost ${newMatchesCount === 1 ? 'enquiry' : 'enquiries'}.`
            : 'Checked against all open lost enquiries — no match above 40% yet.',
      });
    }
  };

  const handleAddLost = (formData) => {
    if (!session || session.role !== 'admin') return;
    const seq = appState.nextLostSeq || appState.lostEnquiries.length + 201;
    const newId = `LST-${seq}`;
    const newEnquiry = {
      id: newId,
      ...formData,
      status: 'Open',
      createdBy: session.name,
      createdAt: new Date().toISOString(),
    };

    const nextLostList = [newEnquiry, ...appState.lostEnquiries];
    const synced = syncStatusesWithMatches(
      appState.foundItems,
      nextLostList,
      appState.dismissedPairs,
      appState.matchMeta
    );
    const newMatchesCount = synced.matches.filter((m) => m.lostId === newId).length;

    setAppState((prev) => {
      const prevSeq = prev.nextLostSeq || prev.lostEnquiries.length + 201;
      const enquiryId = `LST-${prevSeq}`;
      const enquiry = { ...newEnquiry, id: enquiryId };
      const nextSynced = syncStatusesWithMatches(
        prev.foundItems,
        [enquiry, ...prev.lostEnquiries],
        prev.dismissedPairs,
        prev.matchMeta
      );
      const logPatch = appendLog(prev, {
        action: 'entry added',
        who: `${session.name} (Admin)`,
        what: `Added Lost Enquiry ${enquiryId}: ${formData.colour} ${formData.type} on ${formData.route} route`,
      });
      return {
        ...prev,
        foundItems: nextSynced.foundItems,
        lostEnquiries: nextSynced.lostEnquiries,
        nextLostSeq: prevSeq + 1,
        ...logPatch,
      };
    });

    pushToast({
      type: 'success',
      title: `Lost enquiry ${newId} saved`,
      message:
        newMatchesCount > 0
          ? `Found ${newMatchesCount} possible ${newMatchesCount === 1 ? 'match' : 'matches'} in store.`
          : 'No current store item scored above 40%. Will auto-check new arrivals.',
    });
  };

  const handleConfirmMatch = (match) => {
    if (!session || session.role !== 'admin') {
      setMatchError('Permission denied: Only an authenticated Manager can confirm matches.');
      pushToast({ type: 'error', title: 'Permission denied', message: 'Only Mr. Alam can confirm matches.' });
      return;
    }

    const existingStatus = normalizeReviewStatus(appState.matchMeta[match.pairKey]?.reviewStatus);
    if (existingStatus === MATCH_REVIEW_STATUSES.CONFIRMED) {
      pushToast({
        type: 'warning',
        title: 'Already confirmed',
        message: `Pair ${match.foundId} ↔ ${match.lostId} is already CONFIRMED.`,
      });
      return;
    }
    if (appState.dismissedPairs.includes(match.pairKey)) {
      setMatchError(`Pair ${match.foundId} ↔ ${match.lostId} was already rejected and cannot be confirmed.`);
      return;
    }

    setMatchError('');
    setAppState((prev) => {
      const existing = prev.matchMeta[match.pairKey] || {};
      const nextMeta = {
        ...prev.matchMeta,
        [match.pairKey]: {
          ...existing,
          reviewStatus: MATCH_REVIEW_STATUSES.CONFIRMED,
          confirmedAt: new Date().toISOString(),
          confirmedBy: session.name,
        },
      };
      const logPatch = appendLog(prev, {
        action: 'match confirmed',
        who: `${session.name} (Admin)`,
        what: `Confirmed match ${match.foundId} ↔ ${match.lostId} (score ${match.score}%, status: CONFIRMED)`,
      });
      return {
        ...prev,
        matchMeta: nextMeta,
        ...logPatch,
      };
    });

    pushToast({
      type: 'success',
      title: `Match CONFIRMED (${match.foundId} ↔ ${match.lostId})`,
      message: 'Decision recorded. Use "Hand Over" separately when releasing the item.',
    });
  };

  const handleDismissMatch = (match) => {
    if (!session || session.role !== 'admin') {
      setMatchError('Permission denied: Only an authenticated Manager can reject matches.');
      pushToast({ type: 'error', title: 'Permission denied', message: 'Only Mr. Alam can reject matches.' });
      return;
    }

    if (appState.dismissedPairs.includes(match.pairKey)) {
      pushToast({
        type: 'warning',
        title: 'Already rejected',
        message: `Pair ${match.foundId} ↔ ${match.lostId} is already permanently rejected.`,
      });
      return;
    }

    setMatchError('');
    const rejectedAt = new Date().toISOString();
    setAppState((prev) => {
      const nextDismissed = prev.dismissedPairs.includes(match.pairKey)
        ? prev.dismissedPairs
        : [...prev.dismissedPairs, match.pairKey];

      const nextMeta = { ...prev.matchMeta };
      delete nextMeta[match.pairKey];

      const prevRejected = Array.isArray(prev.rejectedMatches) ? prev.rejectedMatches : [];
      const alreadyStored = prevRejected.some((r) => r.pairKey === match.pairKey);
      const nextRejected = alreadyStored
        ? prevRejected
        : [
            {
              ...match,
              reviewStatus: MATCH_REVIEW_STATUSES.REJECTED,
              rejectedAt,
              rejectedBy: session.name,
            },
            ...prevRejected,
          ];

      const synced = syncStatusesWithMatches(
        prev.foundItems,
        prev.lostEnquiries,
        nextDismissed,
        nextMeta
      );

      const logPatch = appendLog(prev, {
        action: 'not a match',
        who: `${session.name} (Admin)`,
        what: `Rejected ${match.foundId} ↔ ${match.lostId} as Not a Match (status: REJECTED, permanently excluded)`,
      });

      return {
        ...prev,
        foundItems: synced.foundItems,
        lostEnquiries: synced.lostEnquiries,
        dismissedPairs: nextDismissed,
        rejectedMatches: nextRejected,
        matchMeta: nextMeta,
        ...logPatch,
      };
    });

    pushToast({
      type: 'info',
      title: 'Match REJECTED',
      message: `Pair ${match.foundId} ↔ ${match.lostId} is permanently excluded from future suggestions.`,
    });
  };

  const handleSaveNeedInfo = (match, qaEntry) => {
    if (!session || session.role !== 'admin') {
      setMatchError('Permission denied: Only an authenticated Manager can request more information.');
      pushToast({ type: 'error', title: 'Permission denied', message: 'Only Mr. Alam can request more information.' });
      return;
    }

    if (appState.dismissedPairs.includes(match.pairKey)) {
      setMatchError('Cannot request information for a rejected match pair.');
      return;
    }

    setMatchError('');
    const enrichedEntry = {
      ...qaEntry,
      requestedBy: session.name,
    };

    setAppState((prev) => {
      const existing = prev.matchMeta[match.pairKey] || {};
      const prevQA = existing.verificationQA || existing.infoRequests || [];
      const currentStatus = normalizeReviewStatus(existing.reviewStatus);
      const nextStatus =
        currentStatus === MATCH_REVIEW_STATUSES.CONFIRMED
          ? MATCH_REVIEW_STATUSES.CONFIRMED
          : MATCH_REVIEW_STATUSES.INFORMATION_REQUESTED;

      const nextMeta = {
        ...prev.matchMeta,
        [match.pairKey]: {
          ...existing,
          reviewStatus: nextStatus,
          verificationQA: [...prevQA, enrichedEntry],
          infoRequests: [...prevQA, enrichedEntry],
        },
      };
      const logPatch = appendLog(prev, {
        action: 'need more info',
        who: `${session.name} (Admin)`,
        what: `Requested more info on ${match.foundId} ↔ ${match.lostId} (status: ${nextStatus}): "${qaEntry.message || qaEntry.question}"`,
      });
      return {
        ...prev,
        matchMeta: nextMeta,
        ...logPatch,
      };
    });

    pushToast({
      type: 'success',
      title: 'Information request saved',
      message: `${match.foundId} ↔ ${match.lostId} updated to INFORMATION_REQUESTED.`,
    });
  };

  const handleConfirmHandOver = (match, handoverData) => {
    if (!session || session.role !== 'admin') return;
    setAppState((prev) => {
      const nextFound = prev.foundItems.map((f) =>
        f.id === match.foundId
          ? {
              ...f,
              status: 'Handed Over',
              handover: {
                ...handoverData,
                authorizedBy: session.name,
              },
            }
          : f
      );

      const nextLost = prev.lostEnquiries.map((l) =>
        l.id === match.lostId
          ? {
              ...l,
              status: 'Resolved',
              resolvedAt: handoverData.handedOverAt,
            }
          : l
      );

      const synced = syncStatusesWithMatches(
        nextFound,
        nextLost,
        prev.dismissedPairs,
        prev.matchMeta
      );

      const logPatch = appendLog(prev, {
        action: 'handover',
        who: `${session.name} (Admin)`,
        what: `Handed over ${match.foundId} (${match.found.colour} ${match.found.type}) to ${handoverData.receiverName} (${handoverData.idType}: ${handoverData.idNumber}); resolved ${match.lostId}`,
      });

      return {
        ...prev,
        foundItems: synced.foundItems,
        lostEnquiries: synced.lostEnquiries,
        ...logPatch,
      };
    });

    pushToast({
      type: 'success',
      title: 'Handover completed',
      message: `${match.foundId} is now Handed Over and ${match.lostId} is Resolved.`,
    });
  };

  const handleConfirmDispose = (item) => {
    if (!session || session.role !== 'admin') return;
    setAppState((prev) => {
      const nextFound = prev.foundItems.map((f) =>
        f.id === item.id
          ? { ...f, status: 'Disposed', disposedAt: new Date().toISOString() }
          : f
      );

      const synced = syncStatusesWithMatches(
        nextFound,
        prev.lostEnquiries,
        prev.dismissedPairs,
        prev.matchMeta
      );

      const logPatch = appendLog(prev, {
        action: 'disposal',
        who: `${session.name} (Admin)`,
        what: `Disposed expired item ${item.id} (${item.colour} ${item.type}, ${item.route}) after 30-day retention`,
      });

      return {
        ...prev,
        foundItems: synced.foundItems,
        lostEnquiries: synced.lostEnquiries,
        ...logPatch,
      };
    });

    pushToast({
      type: 'warning',
      title: `${item.id} marked as Disposed`,
      message: 'Removed from active store inventory.',
    });
  };

  const handleCloseEnquiry = (lostItem) => {
    if (!session || session.role !== 'admin') return;
    setAppState((prev) => {
      const nextLost = prev.lostEnquiries.map((l) =>
        l.id === lostItem.id ? { ...l, status: 'Closed' } : l
      );
      const synced = syncStatusesWithMatches(
        prev.foundItems,
        nextLost,
        prev.dismissedPairs,
        prev.matchMeta
      );
      const logPatch = appendLog(prev, {
        action: 'enquiry closed',
        who: `${session.name} (Admin)`,
        what: `Closed Lost Enquiry ${lostItem.id} (${lostItem.colour} ${lostItem.type})`,
      });
      return {
        ...prev,
        foundItems: synced.foundItems,
        lostEnquiries: synced.lostEnquiries,
        ...logPatch,
      };
    });
    pushToast({
      type: 'info',
      title: `${lostItem.id} closed`,
      message: 'Enquiry status updated to Closed.',
    });
  };

  const handleResetDemoData = () => {
    if (!session || session.role !== 'admin') return;
    const fresh = { ...createInitialSeedData(), rejectedMatches: [] };
    const withResetLog = {
      ...fresh,
      ...appendLog(fresh, {
        action: 'demo reset',
        who: `${session.name} (Admin)`,
        what: 'Reset demo data to initial terminal dataset',
      }),
    };
    setAppState(withResetLog);
    saveToStorage(STORAGE_KEYS.STATE, withResetLog);
    setMatchError('');
    setGlobalSearch('');
    pushToast({
      type: 'success',
      title: 'Demo data reset',
      message: 'Initial found items, lost enquiries, and logs have been restored.',
    });
  };

  if (!session) {
    return (
      <>
        <LoginScreen
          onLogin={handleLogin}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // FR-9: Driver sees ONLY Add Found Item + My Submissions. Admin screens are completely hidden.
  if (session.role === 'driver') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <header className="topbar">
          <div className="topbar-left">
            <div className="brand-mark">
              <Briefcase size={18} />
            </div>
            <div>
              <div className="brand-title">FoundIt</div>
              <div className="brand-subtitle">Driver Submission Portal</div>
            </div>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="icon-btn"
              onClick={handleToggleTheme}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <div className="user-menu-wrap" ref={userMenuRef}>
              <button
                type="button"
                className="user-trigger"
                onClick={() => setUserMenuOpen((o) => !o)}
              >
                <span className="avatar">{session.initials}</span>
                <span className="user-name-meta" style={{ textAlign: 'left', fontSize: 12.5 }}>
                  <strong style={{ display: 'block', lineHeight: 1.1 }}>{session.name}</strong>
                  <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>Driver</span>
                </span>
                <ChevronDown size={14} style={{ color: 'var(--text-muted)' }} />
              </button>

              {userMenuOpen && (
                <div className="user-dropdown">
                  <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                    <div style={{ fontWeight: 700 }}>{session.name}</div>
                    <div style={{ color: 'var(--text-muted)' }}>{session.title}</div>
                  </div>
                  <button
                    type="button"
                    className="nav-item"
                    style={{ marginTop: 4, color: 'var(--red-text)' }}
                    onClick={handleLogout}
                  >
                    <LogOut size={15} />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main style={{ flex: 1 }}>
          <DriverHome
            user={session}
            foundItems={appState.foundItems}
            onAddFound={handleAddFound}
          />
        </main>
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  // Admin Layout (Mr. Alam)
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'matches', label: 'AI Match Review', icon: GitCompare, badge: matches.length },
    {
      id: 'reports',
      label: 'All Reports',
      icon: FileText,
      badge: appState.foundItems.length + appState.lostEnquiries.length,
    },
    { id: 'add-found', label: 'Add Found Item', icon: PackagePlus },
    { id: 'add-lost', label: 'Add Lost Enquiry', icon: FilePlus2 },
    { id: 'logs', label: 'Activity Log', icon: History },
  ];

  return (
    <div className="app-shell">
      {mobileMenuOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <Briefcase size={18} />
          </div>
          <div>
            <div className="brand-title">FoundIt</div>
            <div className="brand-subtitle">Terminal Lost Property</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          <div className="nav-section-label">Operations</div>
          {navItems.slice(0, 3).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeNav === item.id ? 'active' : ''}`}
                onClick={() => handleNavigate(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {typeof item.badge === 'number' && (
                  <span className="nav-badge">{item.badge}</span>
                )}
              </button>
            );
          })}

          <div className="nav-section-label">Register</div>
          {navItems.slice(3, 5).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeNav === item.id ? 'active' : ''}`}
                onClick={() => handleNavigate(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="nav-section-label">Audit</div>
          {navItems.slice(5).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeNav === item.id ? 'active' : ''}`}
                onClick={() => handleNavigate(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="decision-note">
            <strong>Only Mr. Alam decides.</strong> Matches are suggestions only.
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={() => setResetModalOpen(true)}
          >
            <RotateCcw size={14} />
            Reset demo data
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
            >
              <Menu size={19} />
            </button>

            <div className="topbar-search">
              <Search size={15} className="topbar-search-icon" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  if (activeNav !== 'reports' && e.target.value.trim().length > 0) {
                    setActiveNav('reports');
                  }
                }}
                placeholder="Quick search items, routes, phone..."
                aria-label="Quick search across reports"
              />
            </div>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="icon-btn"
              onClick={handleToggleTheme}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <div className="user-menu-wrap" ref={userMenuRef}>
              <button
                type="button"
                className="user-trigger"
                onClick={() => setUserMenuOpen((o) => !o)}
              >
                <span className="avatar">{session.initials}</span>
                <span className="user-name-meta" style={{ textAlign: 'left', fontSize: 12.5 }}>
                  <strong style={{ display: 'block', lineHeight: 1.1 }}>{session.name}</strong>
                  <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>Admin</span>
                </span>
                <ChevronDown size={14} style={{ color: 'var(--text-muted)' }} />
              </button>

              {userMenuOpen && (
                <div className="user-dropdown">
                  <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                    <div style={{ fontWeight: 700 }}>{session.name}</div>
                    <div style={{ color: 'var(--text-muted)' }}>{session.title}</div>
                  </div>
                  <button
                    type="button"
                    className="nav-item"
                    style={{ marginTop: 4 }}
                    onClick={() => {
                      setUserMenuOpen(false);
                      setResetModalOpen(true);
                    }}
                  >
                    <RotateCcw size={15} />
                    Reset demo data
                  </button>
                  <button
                    type="button"
                    className="nav-item"
                    style={{ color: 'var(--red-text)' }}
                    onClick={handleLogout}
                  >
                    <LogOut size={15} />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main style={{ flex: 1 }}>
          {activeNav === 'dashboard' && (
            <AdminDashboard
              foundItems={appState.foundItems}
              lostEnquiries={appState.lostEnquiries}
              matches={matches}
              onNavigate={handleNavigate}
              onConfirmMatch={(m) => setPendingDecision({ type: 'confirm', match: m })}
              onDismissMatch={(m) => setPendingDecision({ type: 'reject', match: m })}
              onOpenNeedInfo={(m) => setNeedInfoMatch(m)}
              onOpenHandOver={(m) => setHandOverMatch(m)}
              onOpenDispose={(item) => setDisposeItem(item)}
              onOpenAddModal={(kind) => setAddModalKind(kind)}
            />
          )}

          {activeNav === 'matches' && (
            <MatchesView
              matches={matches}
              rejectedMatches={appState.rejectedMatches || []}
              errorMessage={matchError}
              onClearError={() => setMatchError('')}
              onRequestConfirmMatch={(m) => setPendingDecision({ type: 'confirm', match: m })}
              onRequestRejectMatch={(m) => setPendingDecision({ type: 'reject', match: m })}
              onOpenNeedInfo={(m) => setNeedInfoMatch(m)}
              onOpenHandOver={(m) => setHandOverMatch(m)}
            />
          )}

          {activeNav === 'reports' && (
            <AllReportsView
              key={reportsInitialKind}
              foundItems={appState.foundItems}
              lostEnquiries={appState.lostEnquiries}
              initialKind={reportsInitialKind}
              globalSearch={globalSearch}
              onGlobalSearchChange={setGlobalSearch}
              onOpenAddModal={(kind) => setAddModalKind(kind)}
              onOpenDispose={(item) => setDisposeItem(item)}
              onOpenHandoverDetail={(item) => setHandoverDetailItem(item)}
              onCloseEnquiry={handleCloseEnquiry}
              onNavigateMatches={() => handleNavigate('matches')}
            />
          )}

          {activeNav === 'add-found' && (
            <div className="page-content">
              <div className="page-header">
                <div>
                  <h1 className="page-title">Add Found Item</h1>
                  <p className="page-subtitle">
                    Log an item turned in at the terminal office. Automatically compared with all open lost enquiries.
                  </p>
                </div>
              </div>
              <div className="card card-padded" style={{ maxWidth: 680 }}>
                <FoundForm
                  onSubmit={(data) => {
                    handleAddFound(data);
                    setActiveNav('reports');
                    setReportsInitialKind('found');
                  }}
                />
              </div>
            </div>
          )}

          {activeNav === 'add-lost' && (
            <div className="page-content">
              <div className="page-header">
                <div>
                  <h1 className="page-title">Add Lost Enquiry</h1>
                  <p className="page-subtitle">
                    Record a passenger lost item enquiry. Automatically compared with all items currently in store.
                  </p>
                </div>
              </div>
              <div className="card card-padded" style={{ maxWidth: 680 }}>
                <LostForm
                  onSubmit={(data) => {
                    handleAddLost(data);
                    setActiveNav('matches');
                  }}
                />
              </div>
            </div>
          )}

          {activeNav === 'logs' && (
            <ActivityLogView activityLog={appState.activityLog} />
          )}
        </main>
      </div>

      {/* Modals */}
      {addModalKind && (
        <AddReportModal
          kind={addModalKind}
          onClose={() => setAddModalKind(null)}
          onAddFound={handleAddFound}
          onAddLost={handleAddLost}
        />
      )}

      {needInfoMatch && (
        <NeedMoreInfoModal
          match={needInfoMatch}
          onClose={() => setNeedInfoMatch(null)}
          onSave={handleSaveNeedInfo}
        />
      )}

      {pendingDecision && (
        <MatchDecisionConfirmModal
          decisionType={pendingDecision.type}
          match={pendingDecision.match}
          onClose={() => setPendingDecision(null)}
          onConfirm={(m) => {
            if (pendingDecision.type === 'confirm') {
              handleConfirmMatch(m);
            } else {
              handleDismissMatch(m);
            }
          }}
        />
      )}

      {handOverMatch && (
        <HandOverModal
          match={handOverMatch}
          onClose={() => setHandOverMatch(null)}
          onConfirmHandOver={handleConfirmHandOver}
        />
      )}

      {disposeItem && (
        <DisposeConfirmModal
          item={disposeItem}
          onClose={() => setDisposeItem(null)}
          onConfirm={handleConfirmDispose}
        />
      )}

      {handoverDetailItem && (
        <HandoverDetailModal
          item={handoverDetailItem}
          onClose={() => setHandoverDetailItem(null)}
        />
      )}

      {resetModalOpen && (
        <ResetDemoModal
          onClose={() => setResetModalOpen(false)}
          onConfirm={handleResetDemoData}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
