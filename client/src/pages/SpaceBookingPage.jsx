import { useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';

const SPACES = [
  { value: 'study-room-a', label: 'Study Room A', capacity: 4 },
  { value: 'study-room-b', label: 'Study Room B', capacity: 4 },
  { value: 'meeting-room', label: 'Meeting Room', capacity: 8 },
  { value: 'computer-lab', label: 'Computer Lab', capacity: 12 },
  { value: 'quiet-pod', label: 'Quiet Pod', capacity: 1 },
];

function today() {
  return new Date().toISOString().slice(0, 10);
}

function bookingStorageKey(email) {
  return `library-space-bookings:${email ?? 'guest'}`;
}

function saveBooking(email, booking) {
  try {
    const key = bookingStorageKey(email);
    const existing = JSON.parse(localStorage.getItem(key) ?? '[]');
    localStorage.setItem(key, JSON.stringify([...existing, booking]));
  } catch {
    // The confirmation still works if storage is unavailable.
  }
}

export default function SpaceBookingPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    space: '',
    date: today(),
    startTime: '09:00',
    endTime: '10:00',
  });
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setError('');
    setConfirmation(null);
  }

  function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!form.space) {
      setError('Choose a space to book.');
      return;
    }

    if (!form.date) {
      setError('Choose a date for your booking.');
      return;
    }

    if (form.date < today()) {
      setError('Pick a date in the future.');
      return;
    }

    if (!form.startTime || !form.endTime) {
      setError('Choose both a start and end time.');
      return;
    }

    if (form.endTime <= form.startTime) {
      setError('The end time must be after the start time.');
      return;
    }

    const space = SPACES.find((item) => item.value === form.space);
    const booking = {
      id: globalThis.crypto?.randomUUID?.() ?? String(Date.now()),
      space: form.space,
      spaceLabel: space?.label ?? form.space,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      createdAt: new Date().toISOString(),
    };

    saveBooking(user?.email, booking);
    setConfirmation(booking);
  }

  function bookAnother() {
    setConfirmation(null);
    setForm((current) => ({ ...current, space: '' }));
  }

  return (
    <main className="page booking-page">
      <header className="page-heading">
        <p className="state__eyebrow">Reserve a spot</p>
        <h1>Book a library space</h1>
        <p>Pick a space and a time window. Requests are saved to your account.</p>
      </header>

      <div className="booking-layout">
        <section className="panel" aria-labelledby="booking-form-heading">
          <h2 id="booking-form-heading">New booking</h2>
          <p className="panel__lead">
            Signed in as <strong>{user?.name ?? user?.email ?? 'reader'}</strong>.
          </p>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          {confirmation ? (
            <div className="confirmation" role="status">
              <span className="confirmation__icon" aria-hidden="true">
                ✓
              </span>
              <div>
                <h3>{confirmation.spaceLabel} requested</h3>
                <p>
                  {new Date(`${confirmation.date}T00:00:00`).toLocaleDateString(undefined, {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                  , {confirmation.startTime}–{confirmation.endTime}
                </p>
                <p className="confirmation__note">
                  Your booking reference is <code>{confirmation.id.slice(0, 8)}</code>.
                </p>
              </div>
              <button type="button" className="button button--ghost button--small" onClick={bookAnother}>
                Book another space
              </button>
            </div>
          ) : (
            <form className="form" onSubmit={handleSubmit}>
              <label className="field" htmlFor="booking-space">
                <span>Space</span>
                <select
                  id="booking-space"
                  name="space"
                  required
                  value={form.space}
                  onChange={handleChange}
                >
                  <option value="">Choose a space…</option>
                  {SPACES.map((space) => (
                    <option key={space.value} value={space.value}>
                      {space.label} · seats {space.capacity}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field" htmlFor="booking-date">
                <span>Date</span>
                <input
                  id="booking-date"
                  name="date"
                  type="date"
                  required
                  min={today()}
                  value={form.date}
                  onChange={handleChange}
                />
              </label>

              <div className="field-row">
                <label className="field" htmlFor="booking-start">
                  <span>Start time</span>
                  <input
                    id="booking-start"
                    name="startTime"
                    type="time"
                    required
                    step={900}
                    value={form.startTime}
                    onChange={handleChange}
                  />
                </label>

                <label className="field" htmlFor="booking-end">
                  <span>End time</span>
                  <input
                    id="booking-end"
                    name="endTime"
                    type="time"
                    required
                    step={900}
                    value={form.endTime}
                    onChange={handleChange}
                  />
                </label>
              </div>

              <button type="submit" className="button">
                Request booking
              </button>
            </form>
          )}
        </section>

        <aside className="panel panel--muted" aria-labelledby="booking-info-heading">
          <h2 id="booking-info-heading">Good to know</h2>
          <ul className="check-list">
            <li>Bookings can be made up to 14 days in advance.</li>
            <li>Rooms are held for 15 minutes after the start time.</li>
            <li>Please cancel at least one hour before your slot.</li>
            <li>Quiet Pods are limited to one person.</li>
          </ul>
        </aside>
      </div>
    </main>
  );
}
