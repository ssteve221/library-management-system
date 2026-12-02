import { useEffect, useState } from 'react';
import { API_URL, readErrorMessage } from '../api.js';
import { getToken } from '../auth/session.js';

const STATUSES = ['PENDING', 'CONFIRMED', 'CANCELLED'];

function formatDate(value) {
  return new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('');
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBookings() {
      setState('loading');
      setError('');

      try {
        const query = filter ? `?status=${filter}` : '';
        const response = await fetch(`${API_URL}/bookings${query}`, {
          headers: { Authorization: `Bearer ${getToken()}` },
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(await readErrorMessage(response, 'Could not load bookings.'));
        }

        setBookings(await response.json());
        setState('success');
      } catch (requestError) {
        if (requestError.name === 'AbortError') {
          return;
        }

        setError(requestError.message || 'Could not load bookings.');
        setState('error');
      }
    }

    loadBookings();

    return () => controller.abort();
  }, [filter, refreshToken]);

  async function updateStatus(id, status) {
    setError('');
    setUpdatingId(id);

    try {
      const response = await fetch(`${API_URL}/bookings/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response, 'Could not update the booking.'));
      }

      const updated = await response.json();
      setBookings((current) =>
        current.map((booking) => (booking.id === updated.id ? updated : booking)),
      );
    } catch (requestError) {
      setError(requestError.message || 'Could not update the booking.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <main className="page admin-page">
      <header className="page-heading page-heading--row">
        <div>
          <p className="state__eyebrow">Librarian tools</p>
          <h1>Space bookings</h1>
          <p>Review requested slots and confirm or cancel them.</p>
        </div>
        <button
          type="button"
          className="button button--ghost button--small"
          onClick={() => setRefreshToken((token) => token + 1)}
        >
          Refresh
        </button>
      </header>

      <div className="admin-toolbar">
        <label className="field field--inline" htmlFor="booking-filter">
          <span>Status</span>
          <select id="booking-filter" value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {state === 'loading' && <p className="inline-note">Loading bookings…</p>}

      {state === 'success' && bookings.length === 0 && (
        <div className="state state--empty">
          <h2>No bookings</h2>
          <p>Space requests submitted by readers will appear here.</p>
        </div>
      )}

      {state === 'success' && bookings.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Reader</th>
                <th>Space</th>
                <th>Date</th>
                <th>Time</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td>
                    <strong>{booking.user?.name ?? 'Reader'}</strong>
                    <span className="data-table__sub">{booking.user?.email}</span>
                  </td>
                  <td>{booking.space?.name ?? `Space ${booking.spaceId}`}</td>
                  <td>{formatDate(booking.date)}</td>
                  <td>
                    {booking.startTime}–{booking.endTime}
                  </td>
                  <td>
                    <span className={`status status--${booking.status.toLowerCase()}`}>
                      {booking.status}
                    </span>
                  </td>
                  <td>
                    <label className="sr-only" htmlFor={`booking-status-${booking.id}`}>
                      Update status for booking {booking.id}
                    </label>
                    <select
                      id={`booking-status-${booking.id}`}
                      value={booking.status}
                      disabled={updatingId === booking.id}
                      onChange={(event) => updateStatus(booking.id, event.target.value)}
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
