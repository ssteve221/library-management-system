import { useEffect, useMemo, useState } from 'react';
import { API_URL, readErrorMessage } from '../api.js';
import BookCard from './BookCard.jsx';

const PAGE_LIMIT = 24;

function SkeletonCard() {
  return (
    <div className="book-card book-card--skeleton" aria-hidden="true">
      <div className="skeleton skeleton--cover" />
      <div className="book-card__body">
        <div className="skeleton skeleton--line skeleton--badge" />
        <div className="skeleton skeleton--line skeleton--title" />
        <div className="skeleton skeleton--line skeleton--author" />
        <div className="skeleton skeleton--line" />
        <div className="skeleton skeleton--line skeleton--short" />
      </div>
    </div>
  );
}

export default function BookGrid({ genreId = '', search = '', sortBy = 'title' }) {
  const [books, setBooks] = useState([]);
  const [meta, setMeta] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBooks() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams();

      if (genreId) {
        params.set('genreId', genreId);
      }

      if (search) {
        params.set('search', search);
      }

      params.set('page', '1');
      params.set('limit', String(PAGE_LIMIT));

      try {
        const response = await fetch(`${API_URL}/books?${params.toString()}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(await readErrorMessage(response, 'Could not load the catalog.'));
        }

        const payload = await response.json();
        setBooks(Array.isArray(payload) ? payload : (payload.data ?? []));
        setMeta(payload.meta ?? null);
        setStatus('success');
      } catch (requestError) {
        if (requestError.name === 'AbortError') {
          return;
        }

        setError(requestError.message || 'Could not load the catalog.');
        setStatus('error');
      }
    }

    loadBooks();

    return () => controller.abort();
  }, [genreId, search, retryToken]);

  const sortedBooks = useMemo(() => {
    return [...books].sort((left, right) => {
      const leftValue = String(left[sortBy] ?? '').toLowerCase();
      const rightValue = String(right[sortBy] ?? '').toLowerCase();
      return leftValue.localeCompare(rightValue);
    });
  }, [books, sortBy]);

  if (status === 'loading') {
    return (
      <div className="book-grid" aria-busy="true" aria-label="Loading books">
        {Array.from({ length: 8 }, (_, index) => (
          <SkeletonCard key={index} />
        ))}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="state state--error" role="alert">
        <span className="state__eyebrow">Something went wrong</span>
        <h2>We could not load the books</h2>
        <p>{error}</p>
        <button type="button" className="button" onClick={() => setRetryToken((token) => token + 1)}>
          Try again
        </button>
      </div>
    );
  }

  if (sortedBooks.length === 0) {
    return (
      <div className="state state--empty">
        <span className="state__eyebrow">No matches</span>
        <h2>No books found</h2>
        <p>Try a different genre or search term.</p>
      </div>
    );
  }

  return (
    <section aria-label="Book results">
      <p className="results-count" aria-live="polite">
        Showing {sortedBooks.length}
        {meta?.total != null ? ` of ${meta.total}` : ''} {meta?.total === 1 ? 'book' : 'books'}
      </p>
      <div className="book-grid">
        {sortedBooks.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
    </section>
  );
}
