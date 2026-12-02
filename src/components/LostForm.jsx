import React, { useState } from 'react';
import { FilePlus2 } from 'lucide-react';
import { ITEM_COLOURS, ITEM_TYPES, ROUTES } from '../data/constants';
import { getNowDateTimeLocal } from '../utils/date';

export function LostForm({ onSubmit, onCancel, submitLabel = 'Save Lost Enquiry' }) {
  const [type, setType] = useState('Bag');
  const [colour, setColour] = useState('Dark');
  const [route, setRoute] = useState('Rangpur');
  const [dateTimeLost, setDateTimeLost] = useState(getNowDateTimeLocal());
  const [contactNumber, setContactNumber] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!dateTimeLost) nextErrors.dateTimeLost = 'Please enter approximate date and time lost.';
    if (!contactNumber.trim() || contactNumber.trim().length < 6) {
      nextErrors.contactNumber = 'Enter a valid passenger phone number.';
    }
    if (!description.trim() || description.trim().length < 4) {
      nextErrors.description = 'Enter what the passenger described.';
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
      dateTimeLost,
      contactNumber: contactNumber.trim(),
      description: description.trim(),
    });
    setDescription('');
    setContactNumber('');
    setDateTimeLost(getNowDateTimeLocal());
  };

  return (
    <form onSubmit={handleSubmit} className="form-grid" noValidate>
      <div className="form-field">
        <label className="form-label" htmlFor="lost-type">
          Item Type
        </label>
        <select
          id="lost-type"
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
        <label className="form-label" htmlFor="lost-colour">
          Colour
        </label>
        <select
          id="lost-colour"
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
        <label className="form-label" htmlFor="lost-route">
          Bus Route
        </label>
        <select
          id="lost-route"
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
        <label className="form-label" htmlFor="lost-datetime">
          Approx. Date &amp; Time Lost
        </label>
        <input
          id="lost-datetime"
          type="datetime-local"
          className={`input input-lg ${errors.dateTimeLost ? 'input-error' : ''}`}
          value={dateTimeLost}
          onChange={(e) => setDateTimeLost(e.target.value)}
        />
        {errors.dateTimeLost && <span className="error-text">{errors.dateTimeLost}</span>}
      </div>

      <div className="form-field full">
        <label className="form-label" htmlFor="lost-contact">
          Passenger Contact Number
        </label>
        <input
          id="lost-contact"
          type="tel"
          className={`input input-lg ${errors.contactNumber ? 'input-error' : ''}`}
          value={contactNumber}
          onChange={(e) => {
            setContactNumber(e.target.value);
            if (errors.contactNumber) setErrors((prev) => ({ ...prev, contactNumber: undefined }));
          }}
          placeholder="e.g. 01711-482910"
        />
        {errors.contactNumber && <span className="error-text">{errors.contactNumber}</span>}
      </div>

      <div className="form-field full">
        <label className="form-label" htmlFor="lost-desc">
          Passenger Description
        </label>
        <textarea
          id="lost-desc"
          className={`textarea ${errors.description ? 'input-error' : ''}`}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
          }}
          placeholder="e.g. my son left his school bag on the 6pm bus from Rangpur, dark colour, has his exercise books"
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
          <FilePlus2 size={17} />
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
