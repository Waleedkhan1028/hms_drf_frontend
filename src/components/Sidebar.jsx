/**
 * Sidebar.jsx
 *
 * The fixed left navigation panel. Shows different links based on user role:
 *   - ADMIN  : Dashboard, Appointments, Patients, Pharmacy, Lab Reports
 *   - DOCTOR : Dashboard, Appointments, Patients, Pharmacy, Lab Reports, Chat
 *   - PATIENT: Dashboard, Appointments, Pharmacy, Lab Reports, Chat
 */

import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// SVG icons kept inline — simple and beginner-friendly
const Icons = {
  dashboard: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
      <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
    </svg>
  ),
  appointments: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  patients: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  pharmacy: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M10 21h4M12 17v4M12 3v4M10 3h4"/>
      <path d="M19 12h2M3 12h2"/>
      <circle cx="12" cy="12" r="4"/>
    </svg>
  ),
  lab: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M16 3H4v18h16V7l-4-4z"/>
      <polyline points="14 3 14 7 18 7"/>
      <line x1="9" y1="15" x2="15" y2="15"/>
      <line x1="9" y1="11" x2="15" y2="11"/>
    </svg>
  ),
  chat: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  logout: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
      <polyline points="16 17 21 12 16 7"/>
      <line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  ),
};

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  // NavLink automatically adds "active" class when route matches
  const linkClass = ({ isActive }) =>
    'sidebar__link' + (isActive ? ' active' : '');

  return (
    <aside className="sidebar">
      {/* Brand */}
      <NavLink to="/dashboard" className="sidebar__brand">
        <div className="sidebar__brand-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5">
            <path d="M12 2v20M2 12h20"/>
          </svg>
        </div>
        HMS Pro
      </NavLink>

      {/* Navigation links */}
      <ul className="sidebar__nav">
        <li>
          <NavLink to="/dashboard" className={linkClass}>
            {Icons.dashboard} Dashboard
          </NavLink>
        </li>

        <li>
          <NavLink to="/appointments" className={linkClass}>
            {Icons.appointments} Appointments
          </NavLink>
        </li>

        {/* Patients list: visible to DOCTOR and ADMIN */}
        {(user?.role === 'DOCTOR' || user?.role === 'ADMIN') && (
          <li>
            <NavLink to="/patients" className={linkClass}>
              {Icons.patients} Patients
            </NavLink>
          </li>
        )}

        <li>
          <NavLink to="/pharmacy" className={linkClass}>
            {Icons.pharmacy} Pharmacy
          </NavLink>
        </li>

        <li>
          <NavLink to="/lab" className={linkClass}>
            {Icons.lab} Lab Reports
          </NavLink>
        </li>

        {/* Chat: visible to DOCTOR and PATIENT */}
        {(user?.role === 'DOCTOR' || user?.role === 'PATIENT') && (
          <li>
            <NavLink to="/chat" className={linkClass}>
              {Icons.chat} Chat
            </NavLink>
          </li>
        )}
      </ul>

      {/* Logout button */}
      <div className="sidebar__footer">
        <button className="sidebar__logout" onClick={handleLogout}>
          {Icons.logout} Logout
        </button>
      </div>
    </aside>
  );
}
