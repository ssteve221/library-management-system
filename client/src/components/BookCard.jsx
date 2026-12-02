import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

function coverHue(book) {
  const seed = book.genre?.id ?? book.id ?? 1;
  return (seed * 47) % 360;
}

export default function BookCard({ book }) {
  const { addBook, isInReadingList } = useReadingList();
  const saved = isInReadingList(book.id);
  const genreName = book.genre?.name ?? 'Uncategorized';

  return (
    <article className="book-card">
      <Link
        to={`/books/${book.id}`}
        className="book-card__link"
        aria-label={`View details for ${book.title} by ${book.author}`}
      >
        <div
          className="book-card__cover"
          style={{ '--cover-hue': coverHue(book) }}
          aria-hidden="true"
        >
          <span>{book.title?.charAt(0) ?? '?'}</span>
        </div>

        <div className="book-card__body">
          <span className="badge">{genreName}</span>
          <h2 className="book-card__title">{book.title}</h2>
          <p className="book-card__author">{book.author}</p>

          <dl className="book-card__meta">
            <div>
              <dt>ISBN</dt>
              <dd>{book.isbn}</dd>
            </div>
            <div>
              <dt>Copies</dt>
              <dd>{book.totalCopies}</dd>
            </div>
          </dl>

          <span className="book-card__cta">View details →</span>
        </div>
      </Link>

      <div className="book-card__footer">
        <button
          type="button"
          className={`book-card__add${saved ? ' book-card__add--saved' : ''}`}
          onClick={() => addBook(book)}
          disabled={saved}
          aria-pressed={saved}
        >
          {saved ? 'Saved to reading list ✓' : '+ Add to reading list'}
        </button>
      </div>
    </article>
  );
}
