import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_URL, readErrorMessage } from '../api.js';
import { getToken } from '../auth/session.js';
import { useReadingList } from '../context/ReadingListContext.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function ReadingListPage() {
  const { books, count, removeBook, clearList } = useReadingList();
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submittingId, setSubmittingId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRequests() {
      try {
        const response = await fetch(`${API_URL}/borrow-requests/mine`, {
          headers: { Authorization: `Bearer ${getToken()}` },
          signal: controller.signal,
        });

        if (response.ok) {
          setRequests(await response.json());
        }
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError('Could not load your borrow requests.');
        }
      }
    }

    loadRequests();

    return () => controller.abort();
  }, [user?.email]);

  async function requestBorrow(book) {
    setError('');
    setMessage('');
    setSubmittingId(book.id);

    try {
      const response = await fetch(`${API_URL}/borrow-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ bookId: book.id }),
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response, 'Could not submit the borrow request.'));
      }

      const created = await response.json();
      setRequests((current) => [created, ...current]);
      setMessage(`Borrow request for “${book.title}” submitted.`);
    } catch (requestError) {
      setError(requestError.message || 'Could not submit the borrow request.');
    } finally {
      setSubmittingId(null);
    }
  }

  function handleClear() {
    clearList();
    setMessage('Reading list cleared.');
  }

  return (
    <main className="page reading-page">
      <header className="page-heading page-heading--row">
        <div>
          <p className="state__eyebrow">For later</p>
          <h1>Your reading list</h1>
          <p>
            {count} {count === 1 ? 'book' : 'books'} saved. Request a borrow when you are ready.
          </p>
        </div>
        {count > 0 && (
          <button type="button" className="button button--ghost button--small" onClick={handleClear}>
            Clear list
          </button>
        )}
      </header>

      {message && (
        <p className="inline-note inline-note--success" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {count === 0 ? (
        <div className="state state--empty">
          <span className="state__eyebrow">Nothing saved</span>
          <h2>Your reading list is empty</h2>
          <p>Browse the catalog and add books you want to borrow.</p>
          <Link className="button" to="/">
            Browse the catalog
          </Link>
        </div>
      ) : (
        <ul className="reading-list">
          {books.map((book) => {
            const request = requests.find(
              (item) =>
                String(item.bookId) === String(book.id) &&
                (item.status === 'PENDING' || item.status === 'APPROVED'),
            );
            const requested = Boolean(request);
            const submitting = String(submittingId) === String(book.id);

            return (
              <li key={book.id} className="reading-item">
                <div
                  className="reading-item__cover"
                  style={{ '--cover-hue': ((book.genre?.id ?? book.id ?? 1) * 47) % 360 }}
                  aria-hidden="true"
                >
                  {book.title?.charAt(0) ?? '?'}
                </div>

                <div className="reading-item__info">
                  <Link to={`/books/${book.id}`} className="reading-item__title">
                    {book.title}
                  </Link>
                  <p className="reading-item__author">{book.author}</p>
                  <div className="reading-item__meta">
                    <span className="badge">{book.genre?.name ?? 'Uncategorized'}</span>
                    {book.isbn && <span>ISBN {book.isbn}</span>}
                    {request && <span className={`status status--${request.status.toLowerCase()}`}>{request.status}</span>}
                  </div>
                </div>

                <div className="reading-item__actions">
                  <button
                    type="button"
                    className="button button--small"
                    onClick={() => requestBorrow(book)}
                    disabled={requested || submitting}
                  >
                    {requested ? `Requested · ${request.status}` : submitting ? 'Requesting…' : 'Request borrow'}
                  </button>
                  <button
                    type="button"
                    className="button button--ghost button--small"
                    onClick={() => removeBook(book.id)}
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
