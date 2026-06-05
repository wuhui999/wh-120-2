import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAppStore } from './store';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import SubmitPage from './pages/SubmitPage';
import MaterialsPage from './pages/MaterialsPage';
import CompilerPage from './pages/CompilerPage';
import ReviewPage from './pages/ReviewPage';
import VersionsPage from './pages/VersionsPage';
import AuthorizationsPage from './pages/AuthorizationsPage';
import { hasPermission } from './utils';
import type { UserRole } from '../shared/types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { isAuthenticated, user } = useAppStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !hasPermission(user?.role, allowedRoles)) {
    return <Navigate to="/" replace />;
  }

  return <Layout>{children}</Layout>;
};

function App() {
  const { checkAuth } = useAppStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/submit"
          element={
            <ProtectedRoute allowedRoles={['contributor', 'compiler', 'admin']}>
              <SubmitPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/materials"
          element={
            <ProtectedRoute>
              <MaterialsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/compiler"
          element={
            <ProtectedRoute allowedRoles={['compiler', 'admin']}>
              <CompilerPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/review"
          element={
            <ProtectedRoute allowedRoles={['expert', 'admin']}>
              <ReviewPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/versions"
          element={
            <ProtectedRoute allowedRoles={['compiler', 'expert', 'admin']}>
              <VersionsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/authorizations"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AuthorizationsPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
