import { useEffect, useState } from 'react';
import { API_URL, readErrorMessage } from '../api.js';
import { getToken } from '../auth/session.js';

const STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'RETURNED'];

function formatDate(value) {
  if (!value) {
    return '—';
  }

  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function AdminBorrowRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState('');
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRequests() {
      setState('loading');
      setError('');

      try {
        const query = filter ? `?status=${filter}` : '';
        const response = await fetch(`${API_URL}/borrow-requests${query}`, {
          headers: { Authorization: `Bearer ${getToken()}` },
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(await readErrorMessage(response, 'Could not load borrow requests.'));
        }

        setRequests(await response.json());
        setState('success');
      } catch (requestError) {
        if (requestError.name === 'AbortError') {
          return;
        }

        setError(requestError.message || 'Could not load borrow requests.');
        setState('error');
      }
    }

    loadRequests();

    return () => controller.abort();
  }, [filter, refreshToken]);

  async function updateStatus(id, status) {
    setError('');
    setUpdatingId(id);

    try {
      const response = await fetch(`${API_URL}/borrow-requests/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response, 'Could not update the request.'));
      }

      const updated = await response.json();
      setRequests((current) =>
        current.map((request) => (request.id === updated.id ? updated : request)),
      );
    } catch (requestError) {
      setError(requestError.message || 'Could not update the request.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <main className="page admin-page">
      <header className="page-heading page-heading--row">
        <div>
          <p className="state__eyebrow">Librarian tools</p>
          <h1>Borrow requests</h1>
          <p>Approve requests, mark returns, and see any overdue fines.</p>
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
        <label className="field field--inline" htmlFor="request-filter">
          <span>Status</span>
          <select id="request-filter" value={filter} onChange={(event) => setFilter(event.target.value)}>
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

      {state === 'loading' && <p className="inline-note">Loading borrow requests…</p>}

      {state === 'success' && requests.length === 0 && (
        <div className="state state--empty">
          <h2>No borrow requests</h2>
          <p>Requests submitted from a reading list will appear here.</p>
        </div>
      )}

      {state === 'success' && requests.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Reader</th>
                <th>Book</th>
                <th>Requested</th>
                <th>Due</th>
                <th>Fine</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
                  <td>
                    <strong>{request.user?.name ?? 'Reader'}</strong>
                    <span className="data-table__sub">{request.user?.email}</span>
                  </td>
                  <td>
                    {request.book?.title ?? `Book ${request.bookId}`}
                    <span className="data-table__sub">{request.book?.author}</span>
                  </td>
                  <td>{formatDate(request.requestedAt)}</td>
                  <td>{formatDate(request.dueDate)}</td>
                  <td>{Number(request.fineAmount ?? 0).toFixed(2)}</td>
                  <td>
                    <span className={`status status--${request.status.toLowerCase()}`}>
                      {request.status}
                    </span>
                  </td>
                  <td>
                    <label className="sr-only" htmlFor={`request-status-${request.id}`}>
                      Update status for request {request.id}
                    </label>
                    <select
                      id={`request-status-${request.id}`}
                      value={request.status}
                      disabled={updatingId === request.id}
                      onChange={(event) => updateStatus(request.id, event.target.value)}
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
