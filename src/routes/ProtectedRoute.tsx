import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppSelector } from '../app/hooks';
import { useGetMeQuery } from '../features/auth/authApi';
import LoadingSpinner from '../components/LoadingSpinner';
import type { UserRole } from '../types';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

export default function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const location = useLocation();
  const { user, access } = useAppSelector((state) => state.auth);

  // Refresh/validate current user profile when access token exists
  const { isLoading } = useGetMeQuery(undefined, {
    skip: !access || Boolean(user),
  });

  if (!access) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (isLoading && !user) {
    return <LoadingSpinner fullScreen message="Loading your session..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
