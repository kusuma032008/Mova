import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth, UserRole } from '../../contexts/AuthContext';

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ children, allowedRoles }) => {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-950 text-slate-100">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          <span className="text-sm font-medium text-slate-400">Verifying authorization permissions...</span>
        </div>
      </div>
    );
  }

  if (!profile || (!allowedRoles.includes(profile.role) && profile.role !== 'admin')) {
    // If unauthorized, redirect to main app landing route
    return <Navigate to="/app" replace />;
  }

  return <>{children}</>;
};

export default RoleGuard;
