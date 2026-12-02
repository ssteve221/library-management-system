import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getToken, getUser } from '../auth/session.js';

export default function ProtectedRoute({ children, roles }) {
  const location = useLocation();

  if (!getToken()) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (roles?.length) {
    const user = getUser();

    if (!user || !roles.includes(user.role)) {
      return <Navigate to="/" replace />;
    }
  }

  return children ?? <Outlet />;
}
