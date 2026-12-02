import { useCallback, useEffect, useState } from 'react';
import { API_URL } from '../api.js';
import BookGrid from '../components/BookGrid.jsx';
import SearchBar from '../components/SearchBar.jsx';

export default function HomePage() {
  const [genreId, setGenreId] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('title');
  const [genres, setGenres] = useState([]);
  const [genreStatus, setGenreStatus] = useState('loading');

  const handleSearch = useCallback((term) => {
    setSearch(term);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadGenres() {
      try {
        const response = await fetch(`${API_URL}/genres`, { signal: controller.signal });

        if (!response.ok) {
          throw new Error('Could not load genres.');
        }

        const payload = await response.json();
        setGenres(Array.isArray(payload) ? payload : (payload.data ?? []));
        setGenreStatus('success');
      } catch (error) {
        if (error.name === 'AbortError') {
          return;
        }

        setGenreStatus('error');
      }
    }

    loadGenres();

    return () => controller.abort();
  }, []);

  return (
    <>
      <header className="hero">
        <div className="page hero__inner">
          <p className="hero__eyebrow">Library Management System</p>
          <h1>Find your next read.</h1>
          <p className="hero__lead">
            Browse the catalog, filter by genre, and search by title or author.
          </p>

          <div className="toolbar">
            <SearchBar onSearch={handleSearch} />

            <div className="toolbar__row">
              <div className="genre-filter" role="group" aria-label="Filter by genre">
                <button
                  type="button"
                  className={`chip ${genreId === '' ? 'chip--active' : ''}`}
                  aria-pressed={genreId === ''}
                  onClick={() => setGenreId('')}
                >
                  All genres
                </button>

                {genreStatus === 'loading' &&
                  Array.from({ length: 4 }, (_, index) => (
                    <span className="skeleton skeleton--chip" key={index} aria-hidden="true" />
                  ))}

                {genres.map((genre) => (
                  <button
                    type="button"
                    key={genre.id}
                    className={`chip ${genreId === String(genre.id) ? 'chip--active' : ''}`}
                    aria-pressed={genreId === String(genre.id)}
                    onClick={() => setGenreId(String(genre.id))}
                  >
                    {genre.name}
                    {genre._count?.books != null && (
                      <span className="chip__count">{genre._count.books}</span>
                    )}
                  </button>
                ))}
              </div>

              <label className="sort-control" htmlFor="sort-by">
                <span>Sort by</span>
                <select id="sort-by" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                  <option value="title">Title</option>
                  <option value="author">Author</option>
                </select>
              </label>
            </div>

            {genreStatus === 'error' && (
              <p className="inline-note" role="status">
                Genres are unavailable right now. Showing all books.
              </p>
            )}
          </div>
        </div>
      </header>

      <main className="page catalog">
        <BookGrid genreId={genreId} search={search} sortBy={sortBy} />
      </main>
    </>
  );
}
