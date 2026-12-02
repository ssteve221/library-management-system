import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';
import { useAuth } from '../hooks/useAuth.js';

function navClass({ isActive }) {
  return `navbar__link${isActive ? ' navbar__link--active' : ''}`;
}

export default function Navbar() {
  const { count } = useReadingList();
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="page navbar__inner">
        <Link to="/" className="brand">
          <span aria-hidden="true">📚</span>
          <span>Library</span>
        </Link>

        <nav className="navbar__links" aria-label="Main navigation">
          <NavLink to="/" end className={navClass}>
            Catalog
          </NavLink>
          <NavLink to="/reading-list" className={navClass}>
            Reading list
            <span className="navbar__count" aria-label={`${count} books in your reading list`}>
              {count}
            </span>
          </NavLink>
          <NavLink to="/space-booking" className={navClass}>
            Book a space
          </NavLink>
          {user?.role === 'LIBRARIAN' && (
            <>
              <NavLink to="/admin/borrow-requests" className={navClass}>
                Requests
              </NavLink>
              <NavLink to="/admin/bookings" className={navClass}>
                Bookings
              </NavLink>
            </>
          )}
        </nav>

        <div className="navbar__auth">
          {isAuthenticated ? (
            <>
              <span className="navbar__user" title={user?.email}>
                {user?.name ?? 'Reader'}
              </span>
              <button type="button" className="navbar__logout" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link className="navbar__link" to="/login">
                Log in
              </Link>
              <Link className="button button--small" to="/register">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
