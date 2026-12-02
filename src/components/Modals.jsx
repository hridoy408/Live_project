import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle, Plus, RotateCcw, ShieldCheck, Trash2, X } from 'lucide-react';
import { ID_TYPES } from '../data/constants';
import { formatDisplayDateTime, getNowDateTimeLocal } from '../utils/date';
import { FoundForm } from './FoundForm';
import { LostForm } from './LostForm';

function ModalShell({ title, subtitle, onClose, children, maxWidth = 540 }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel" style={{ maxWidth }}>
        <div className="modal-header">
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{title}</h2>
            {subtitle && (
              <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function AddReportModal({ kind, onClose, onAddFound, onAddLost }) {
  return (
    <ModalShell
      title={kind === 'found' ? 'Add Found Item' : 'Add Lost Enquiry'}
      subtitle={
        kind === 'found'
          ? 'Log an item handed in at the terminal office.'
          : 'Record a passenger lost property enquiry.'
      }
      onClose={onClose}
      maxWidth={600}
    >
      <div className="modal-body">
        {kind === 'found' ? (
          <FoundForm
            onSubmit={(data) => {
              onAddFound(data);
              onClose();
            }}
            onCancel={onClose}
          />
        ) : (
          <LostForm
            onSubmit={(data) => {
              onAddLost(data);
              onClose();
            }}
            onCancel={onClose}
          />
        )}
      </div>
    </ModalShell>
  );
}

export function NeedMoreInfoModal({ match, onClose, onSave }) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');

  const suggestions = [
    'What is the school name written on the exercise books?',
    'What brand and lockscreen wallpaper is on the phone?',
    'Are there any stickers, keychains, or marks inside?',
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!question.trim() || !answer.trim()) {
      setError('Enter both a verification question and the passenger’s answer.');
      return;
    }
    onSave(match, {
      question: question.trim(),
      answer: answer.trim(),
      recordedAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <ModalShell
      title="Verification Questions — Need More Info"
      subtitle={`Pair ${match.foundId} ↔ ${match.lostId} (${match.score}% match)`}
      onClose={onClose}
      maxWidth={560}
    >
      <form onSubmit={handleSubmit}>
        <div className="modal-body">
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: 'var(--bg-subtle)',
              fontSize: 12.5,
              color: 'var(--text-secondary)',
            }}
          >
            Ask the claimant details only the real owner would know before confirming this match.
          </div>

          {match.verificationQA && match.verificationQA.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>
                Previously Recorded Checks
              </div>
              {match.verificationQA.map((qa, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-surface)',
                    fontSize: 13,
                  }}
                >
                  <div style={{ fontWeight: 600 }}>Q: {qa.question}</div>
                  <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
                    A: {qa.answer}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>
              Quick Question Prompts
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ height: 'auto', padding: '5px 9px', fontSize: 11.5, whiteSpace: 'normal', textAlign: 'left' }}
                  onClick={() => setQuestion(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="qa-question">
              Verification Question
            </label>
            <input
              id="qa-question"
              className="input"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. What school name is on the notebooks?"
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="qa-answer">
              Passenger&apos;s Answer
            </label>
            <textarea
              id="qa-answer"
              className="textarea"
              style={{ minHeight: 72 }}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Record exact answer given by passenger..."
            />
          </div>

          {error && <span className="error-text">{error}</span>}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            <HelpCircle size={15} />
            Save Verification Note
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function HandOverModal({ match, onClose, onConfirmHandOver }) {
  const [receiverName, setReceiverName] = useState('');
  const [phone, setPhone] = useState(match?.lost?.contactNumber || '');
  const [idType, setIdType] = useState('NID');
  const [idNumber, setIdNumber] = useState('');
  const [handedOverAt, setHandedOverAt] = useState(getNowDateTimeLocal());
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = {};
    if (!receiverName.trim()) next.receiverName = 'Receiver full name is required.';
    if (!phone.trim() || phone.trim().length < 6) next.phone = 'Valid phone number is required.';
    if (!idNumber.trim()) next.idNumber = 'ID number is required for terminal register.';
    if (!handedOverAt) next.handedOverAt = 'Handover date & time is required.';
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    onConfirmHandOver(match, {
      receiverName: receiverName.trim(),
      phone: phone.trim(),
      idType,
      idNumber: idNumber.trim(),
      handedOverAt,
    });
    onClose();
  };

  return (
    <ModalShell
      title="Authorize Hand Over"
      subtitle={`Handing over ${match.foundId} (${match.found.colour} ${match.found.type}) for ${match.lostId}`}
      onClose={onClose}
      maxWidth={560}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '12px 14px',
              borderRadius: 10,
              background: 'var(--accent-soft)',
              color: 'var(--accent-text)',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              Only Mr. Alam decides. The system never hands over automatically — verify ID before releasing property.
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label className="form-label" htmlFor="ho-name">
                Receiver Name
              </label>
              <input
                id="ho-name"
                className={`input ${errors.receiverName ? 'input-error' : ''}`}
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                placeholder="Full name on ID"
              />
              {errors.receiverName && <span className="error-text">{errors.receiverName}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="ho-phone">
                Phone Number
              </label>
              <input
                id="ho-phone"
                className={`input ${errors.phone ? 'input-error' : ''}`}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XX-XXXXXX"
              />
              {errors.phone && <span className="error-text">{errors.phone}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="ho-idtype">
                ID Type
              </label>
              <select
                id="ho-idtype"
                className="select"
                value={idType}
                onChange={(e) => setIdType(e.target.value)}
              >
                {ID_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="ho-idnum">
                ID Number
              </label>
              <input
                id="ho-idnum"
                className={`input ${errors.idNumber ? 'input-error' : ''}`}
                value={idNumber}
                onChange={(e) => setIdNumber(e.target.value)}
                placeholder="Enter ID number"
              />
              {errors.idNumber && <span className="error-text">{errors.idNumber}</span>}
            </div>

            <div className="form-field full">
              <label className="form-label" htmlFor="ho-time">
                Handover Date &amp; Time
                <span className="form-hint">Auto-filled</span>
              </label>
              <input
                id="ho-time"
                type="datetime-local"
                className={`input ${errors.handedOverAt ? 'input-error' : ''}`}
                value={handedOverAt}
                onChange={(e) => setHandedOverAt(e.target.value)}
              />
              {errors.handedOverAt && <span className="error-text">{errors.handedOverAt}</span>}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            <CheckCircle2 size={16} />
            Complete Hand Over
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function DisposeConfirmModal({ item, onClose, onConfirm }) {
  return (
    <ModalShell
      title="Confirm Item Disposal"
      subtitle={`${item.id} — ${item.colour} ${item.type} (${item.route})`}
      onClose={onClose}
      maxWidth={460}
    >
      <div className="modal-body">
        <div
          style={{
            display: 'flex',
            gap: 12,
            padding: 14,
            borderRadius: 10,
            background: 'var(--red-bg)',
            color: 'var(--red-text)',
          }}
        >
          <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 13.5 }}>
            This item has passed the 30-day retention period. Confirming will mark{' '}
            <strong>{item.id}</strong> as <strong>Disposed</strong> and remove it from active matching.
          </div>
        </div>
        <div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
          <strong>Description:</strong> {item.description}
        </div>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => {
            onConfirm(item);
            onClose();
          }}
        >
          <Trash2 size={15} />
          Confirm Disposal
        </button>
      </div>
    </ModalShell>
  );
}

export function HandoverDetailModal({ item, onClose }) {
  const ho = item?.handover;
  if (!ho) return null;
  return (
    <ModalShell
      title="Handover Receipt"
      subtitle={`${item.id} — ${item.colour} ${item.type}`}
      onClose={onClose}
      maxWidth={460}
    >
      <div className="modal-body">
        <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: '10px 12px', fontSize: 13.5 }}>
          <span style={{ color: 'var(--text-muted)' }}>Receiver</span>
          <strong>{ho.receiverName}</strong>
          <span style={{ color: 'var(--text-muted)' }}>Phone</span>
          <span className="tabular">{ho.phone}</span>
          <span style={{ color: 'var(--text-muted)' }}>ID Document</span>
          <span className="tabular">
            {ho.idType}: {ho.idNumber}
          </span>
          <span style={{ color: 'var(--text-muted)' }}>Handed Over</span>
          <span className="tabular">{formatDisplayDateTime(ho.handedOverAt)}</span>
          <span style={{ color: 'var(--text-muted)' }}>Authorized By</span>
          <span>{ho.authorizedBy || 'Mr. Alam'}</span>
        </div>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Done
        </button>
      </div>
    </ModalShell>
  );
}

export function ResetDemoModal({ onClose, onConfirm }) {
  return (
    <ModalShell
      title="Reset Demo Data"
      subtitle="Restore initial terminal register and enquiries"
      onClose={onClose}
      maxWidth={440}
    >
      <div className="modal-body">
        <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
          This will replace your current items, enquiries, match reviews, and activity log with the
          original demo dataset (including the Rangpur school bag match, 3 black phones, and expiring items).
        </p>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          <RotateCcw size={15} />
          Reset Demo Data
        </button>
      </div>
    </ModalShell>
  );
}
