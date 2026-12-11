/**
 * App.jsx — Root router
 *
 * Wraps the entire app in AuthProvider (so every page can access user state).
 * Public routes: /login, /signup
 * Protected routes: everything else
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute  from './components/ProtectedRoute';

// Pages
import Login       from './pages/Login';
import Signup      from './pages/Signup';
import Dashboard   from './pages/Dashboard';
import Appointments from './pages/Appointments';
import Patients    from './pages/Patients';
import Pharmacy    from './pages/Pharmacy';
import LabReports  from './pages/LabReports';
import Chat        from './pages/Chat';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login"  element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Protected */}
          <Route path="/dashboard" element={
            <ProtectedRoute><Dashboard /></ProtectedRoute>
          } />
          <Route path="/appointments" element={
            <ProtectedRoute><Appointments /></ProtectedRoute>
          } />
          <Route path="/patients" element={
            <ProtectedRoute><Patients /></ProtectedRoute>
          } />
          <Route path="/pharmacy" element={
            <ProtectedRoute><Pharmacy /></ProtectedRoute>
          } />
          <Route path="/lab" element={
            <ProtectedRoute><LabReports /></ProtectedRoute>
          } />
          <Route path="/chat" element={
            <ProtectedRoute><Chat /></ProtectedRoute>
          } />

          {/* Default redirect */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
