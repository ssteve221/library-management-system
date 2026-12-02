import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { API_URL, readErrorMessage } from '../api.js';
import { useReadingList } from '../context/ReadingListContext.jsx';

function DetailSkeleton() {
  return (
    <div className="detail__layout" aria-busy="true" aria-label="Loading book">
      <div className="skeleton skeleton--detail-cover" />
      <div className="detail__info">
        <div className="skeleton skeleton--line skeleton--badge" />
        <div className="skeleton skeleton--line skeleton--detail-title" />
        <div className="skeleton skeleton--line skeleton--detail-author" />
        <div className="skeleton skeleton--line" />
        <div className="skeleton skeleton--line" />
        <div className="skeleton skeleton--line skeleton--short" />
      </div>
    </div>
  );
}

function Reviews({ reviews }) {
  if (reviews.length === 0) {
    return <p className="inline-note">No reviews yet. Be the first to share your thoughts.</p>;
  }

  return (
    <ul className="reviews__list">
      {reviews.map((review) => (
        <li key={review.id} className="review">
          <div className="review__header">
            <span className="review__author">{review.user?.name ?? 'Anonymous reader'}</span>
            <span className="review__rating" aria-label={`${review.rating} out of 5 stars`}>
              {'★'.repeat(review.rating)}
              <span aria-hidden="true">{'☆'.repeat(Math.max(0, 5 - review.rating))}</span>
            </span>
          </div>
          <p className="review__comment">{review.comment || 'No comment provided.'}</p>
          {review.createdAt && (
            <time className="review__date" dateTime={review.createdAt}>
              {new Date(review.createdAt).toLocaleDateString()}
            </time>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function BookDetail() {
  const { id } = useParams();
  const { addBook, isInReadingList } = useReadingList();
  const [book, setBook] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [retryToken, setRetryToken] = useState(0);
  const saved = book ? isInReadingList(book.id) : false;

  useEffect(() => {
    const controller = new AbortController();

    async function loadBook() {
      setStatus('loading');
      setError('');

      try {
        const response = await fetch(`${API_URL}/books/${id}`, { signal: controller.signal });

        if (!response.ok) {
          throw new Error(
            await readErrorMessage(
              response,
              response.status === 404 ? 'That book could not be found.' : 'Could not load this book.',
            ),
          );
        }

        setBook(await response.json());
        setStatus('success');
      } catch (requestError) {
        if (requestError.name === 'AbortError') {
          return;
        }

        setError(requestError.message || 'Could not load this book.');
        setStatus('error');
      }
    }

    loadBook();

    return () => controller.abort();
  }, [id, retryToken]);

  return (
    <main className="page detail">
      <div className="detail__topbar">
        <Link to="/" className="back-link">
          ← Back to catalog
        </Link>
      </div>

      {status === 'loading' && <DetailSkeleton />}

      {status === 'error' && (
        <div className="state state--error" role="alert">
          <span className="state__eyebrow">Book unavailable</span>
          <h1>We could not open this book</h1>
          <p>{error}</p>
          <div className="state__actions">
            <button type="button" className="button" onClick={() => setRetryToken((token) => token + 1)}>
              Try again
            </button>
            <Link className="button button--ghost" to="/">
              Back to catalog
            </Link>
          </div>
        </div>
      )}

      {status === 'success' && book && (
        <>
          <article className="detail__layout">
            <div
              className="detail__cover"
              style={{ '--cover-hue': ((book.genre?.id ?? book.id ?? 1) * 47) % 360 }}
              aria-hidden="true"
            >
              <span>{book.title?.charAt(0) ?? '?'}</span>
            </div>

            <div className="detail__info">
              <div className="detail__badges">
                <span className="badge">{book.genre?.name ?? 'Uncategorized'}</span>
                <span className="badge badge--muted">{book.totalCopies > 0 ? 'In stock' : 'Unavailable'}</span>
              </div>

              <h1>{book.title}</h1>
              <p className="detail__author">by {book.author}</p>

              <dl className="detail__facts">
                <div>
                  <dt>ISBN</dt>
                  <dd>{book.isbn}</dd>
                </div>
                <div>
                  <dt>Published</dt>
                  <dd>{book.publishedYear ?? 'Unknown'}</dd>
                </div>
                <div>
                  <dt>Total copies</dt>
                  <dd>{book.totalCopies}</dd>
                </div>
                <div>
                  <dt>Genre</dt>
                  <dd>{book.genre?.name ?? 'Uncategorized'}</dd>
                </div>
              </dl>

              <p className="detail__stock">
                {book.totalCopies > 0
                  ? `${book.totalCopies} ${book.totalCopies === 1 ? 'copy' : 'copies'} available in the library.`
                  : 'All copies are currently checked out.'}
              </p>

              <div className="detail__actions">
                <button
                  type="button"
                  className="button"
                  onClick={() => addBook(book)}
                  disabled={saved}
                  aria-pressed={saved}
                >
                  {saved ? 'Saved to reading list ✓' : '+ Add to reading list'}
                </button>
                <Link className="button button--ghost" to="/reading-list">
                  Open reading list
                </Link>
              </div>
            </div>
          </article>

          <section className="reviews" aria-labelledby="reviews-heading">
            <div className="reviews__heading">
              <h2 id="reviews-heading">Reviews</h2>
              <span className="reviews__count">{book.reviews?.length ?? 0}</span>
            </div>
            <Reviews reviews={book.reviews ?? []} />
          </section>
        </>
      )}
    </main>
  );
}
