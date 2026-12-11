/**
 * ProtectedRoute.jsx
 *
 * Wraps any route that requires the user to be logged in.
 * If not logged in → redirects to /login.
 * While auth is loading → shows a spinner.
 */

import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  // Still checking localStorage for stored session
  if (loading) {
    return (
      <div className="spinner-wrap">
        <div className="spinner" />
      </div>
    );
  }

  // Not logged in → redirect to login page
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
