import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getToken } from '../auth/session.js';

export default function ProtectedRoute({ children }) {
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

  return children ?? <Outlet />;
}
