import React, { useState } from 'react';
import { Check, PackagePlus } from 'lucide-react';
import { ITEM_COLOURS, ITEM_TYPES, ROUTES } from '../data/constants';
import { getTodayISO } from '../utils/date';

export function FoundForm({ onSubmit, onCancel, submitLabel = 'Save Found Item' }) {
  const [type, setType] = useState('Bag');
  const [colour, setColour] = useState('Black');
  const [route, setRoute] = useState('Rangpur');
  const [dateFound, setDateFound] = useState(getTodayISO());
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!dateFound) nextErrors.dateFound = 'Please select the date found.';
    if (!description.trim() || description.trim().length < 4) {
      nextErrors.description = 'Add a short description (at least 4 characters).';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    onSubmit({
      type,
      colour,
      route,
      dateFound,
      description: description.trim(),
    });
    setDescription('');
    setDateFound(getTodayISO());
  };

  return (
    <form onSubmit={handleSubmit} className="form-grid" noValidate>
      <div className="form-field">
        <label className="form-label" htmlFor="found-type">
          Item Type
        </label>
        <select
          id="found-type"
          className="select select-lg"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          {ITEM_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="found-colour">
          Colour
        </label>
        <select
          id="found-colour"
          className="select select-lg"
          value={colour}
          onChange={(e) => setColour(e.target.value)}
        >
          {ITEM_COLOURS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="found-route">
          Bus Route
        </label>
        <select
          id="found-route"
          className="select select-lg"
          value={route}
          onChange={(e) => setRoute(e.target.value)}
        >
          {ROUTES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="found-date">
          Date Found
          <span className="form-hint">Today prefilled</span>
        </label>
        <input
          id="found-date"
          type="date"
          className={`input input-lg ${errors.dateFound ? 'input-error' : ''}`}
          value={dateFound}
          max={getTodayISO()}
          onChange={(e) => setDateFound(e.target.value)}
        />
        {errors.dateFound && <span className="error-text">{errors.dateFound}</span>}
      </div>

      <div className="form-field full">
        <label className="form-label" htmlFor="found-desc">
          Description
          <span className="form-hint">One quick line from the shift</span>
        </label>
        <textarea
          id="found-desc"
          className={`textarea ${errors.description ? 'input-error' : ''}`}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
          }}
          placeholder="e.g. black backpack, Rangpur coach, some books inside"
        />
        {errors.description && <span className="error-text">{errors.description}</span>}
      </div>

      <div
        className="form-field full"
        style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}
      >
        {onCancel && (
          <button type="button" className="btn btn-secondary btn-lg" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary btn-lg">
          <PackagePlus size={17} />
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
