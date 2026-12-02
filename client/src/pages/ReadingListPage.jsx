import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';
import { useAuth } from '../hooks/useAuth.js';

function requestStorageKey(email) {
  return `library-borrow-requests:${email ?? 'guest'}`;
}

function loadRequests(key) {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export default function ReadingListPage() {
  const { books, count, removeBook, clearList } = useReadingList();
  const { user } = useAuth();
  const requestKey = requestStorageKey(user?.email);
  const [requests, setRequests] = useState(() => loadRequests(requestKey));
  const [message, setMessage] = useState('');

  useEffect(() => {
    setRequests(loadRequests(requestKey));
    setMessage('');
  }, [requestKey]);

  function requestBorrow(book) {
    if (requests.some((request) => String(request.bookId) === String(book.id))) {
      return;
    }

    const nextRequests = [
      ...requests,
      {
        bookId: book.id,
        title: book.title,
        requestedAt: new Date().toISOString(),
        status: 'PENDING',
      },
    ];

    try {
      localStorage.setItem(requestKey, JSON.stringify(nextRequests));
    } catch {
      // Keep the in-memory request even if persistence fails.
    }

    setRequests(nextRequests);
    setMessage(`Borrow request for “${book.title}” submitted.`);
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
            const requested = requests.some(
              (request) => String(request.bookId) === String(book.id),
            );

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
                  </div>
                </div>

                <div className="reading-item__actions">
                  <button
                    type="button"
                    className="button button--small"
                    onClick={() => requestBorrow(book)}
                    disabled={requested}
                  >
                    {requested ? 'Requested ✓' : 'Request borrow'}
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
