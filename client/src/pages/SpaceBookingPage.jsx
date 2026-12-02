import { useEffect, useState } from 'react';
import { API_URL, readErrorMessage } from '../api.js';
import { getToken } from '../auth/session.js';
import { useAuth } from '../hooks/useAuth.js';

function today() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(value) {
  return new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function SpaceBookingPage() {
  const { user } = useAuth();
  const [spaces, setSpaces] = useState([]);
  const [spacesStatus, setSpacesStatus] = useState('loading');
  const [spacesRetry, setSpacesRetry] = useState(0);
  const [form, setForm] = useState({
    spaceId: '',
    date: today(),
    startTime: '09:00',
    endTime: '10:00',
  });
  const [error, setError] = useState('');
  const [status, setStatus] = useState('idle');
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSpaces() {
      setSpacesStatus('loading');

      try {
        const response = await fetch(`${API_URL}/spaces`, { signal: controller.signal });

        if (!response.ok) {
          throw new Error(await readErrorMessage(response, 'Could not load spaces.'));
        }

        setSpaces(await response.json());
        setSpacesStatus('success');
      } catch (requestError) {
        if (requestError.name === 'AbortError') {
          return;
        }

        setSpacesStatus('error');
      }
    }

    loadSpaces();

    return () => controller.abort();
  }, [spacesRetry]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setError('');
    setConfirmation(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!form.spaceId) {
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

    setStatus('submitting');

    try {
      const response = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          spaceId: Number(form.spaceId),
          date: form.date,
          startTime: form.startTime,
          endTime: form.endTime,
        }),
      });

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(response, 'That space could not be booked for that time.'),
        );
      }

      setConfirmation(await response.json());
      setStatus('idle');
    } catch (requestError) {
      setError(requestError.message || 'That space could not be booked for that time.');
      setStatus('error');
    }
  }

  function bookAnother() {
    setConfirmation(null);
    setForm((current) => ({ ...current, spaceId: '' }));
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
                <h3>{confirmation.space?.name ?? 'Space'} requested</h3>
                <p>
                  {formatDate(confirmation.date)}, {confirmation.startTime}–{confirmation.endTime}
                </p>
                <p className="confirmation__note">
                  Your booking reference is <code>{String(confirmation.id).slice(0, 8)}</code>.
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
                  name="spaceId"
                  required
                  value={form.spaceId}
                  onChange={handleChange}
                  disabled={spacesStatus === 'loading'}
                >
                  <option value="">
                    {spacesStatus === 'loading' ? 'Loading spaces…' : 'Choose a space…'}
                  </option>
                  {spaces.map((space) => (
                    <option key={space.id} value={space.id}>
                      {space.name} · seats {space.capacity}
                    </option>
                  ))}
                </select>
              </label>

              {spacesStatus === 'error' && (
                <p className="inline-note" role="status">
                  Spaces could not be loaded.{' '}
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => setSpacesRetry((token) => token + 1)}
                  >
                    Try again
                  </button>
                </p>
              )}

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

              <button type="submit" className="button" disabled={status === 'submitting'}>
                {status === 'submitting' ? 'Requesting…' : 'Request booking'}
              </button>
            </form>
          )}
        </section>

        <aside className="panel panel--muted" aria-labelledby="booking-info-heading">
          <h2 id="booking-info-heading">Good to know</h2>
          <ul className="check-list">
            <li>Pick any date from today onwards.</li>
            <li>Requests start as pending until library staff confirm them.</li>
            <li>A space can only be booked by one reader at a time.</li>
            <li>Quiet Pods are limited to one person.</li>
          </ul>
        </aside>
      </div>
    </main>
  );
}
