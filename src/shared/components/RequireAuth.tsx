import { Navigate, Outlet } from 'react-router-dom';
import { LoadingSkeleton } from '@/shared/components/LoadingSkeleton';

import { useAuth } from '@/shared/context/AuthContext';

export function RequireAuth() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <LoadingSkeleton />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Outlet />;
}
