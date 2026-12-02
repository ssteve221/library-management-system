import { Link, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { ReadingListProvider } from './context/ReadingListContext.jsx';
import BookDetail from './pages/BookDetail.jsx';
import AdminBookingsPage from './pages/AdminBookingsPage.jsx';
import AdminBorrowRequestsPage from './pages/AdminBorrowRequestsPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ReadingListPage from './pages/ReadingListPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import SpaceBookingPage from './pages/SpaceBookingPage.jsx';

function NotFound() {
  return (
    <main className="page state state--page">
      <p className="state__eyebrow">404</p>
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist.</p>
      <Link className="button" to="/">
        Back to the catalog
      </Link>
    </main>
  );
}

export default function App() {
  return (
    <ReadingListProvider>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/books/:id" element={<BookDetail />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/reading-list"
          element={
            <ProtectedRoute>
              <ReadingListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/space-booking"
          element={
            <ProtectedRoute>
              <SpaceBookingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/borrow-requests"
          element={
            <ProtectedRoute roles={['LIBRARIAN']}>
              <AdminBorrowRequestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/bookings"
          element={
            <ProtectedRoute roles={['LIBRARIAN']}>
              <AdminBookingsPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </ReadingListProvider>
  );
}
