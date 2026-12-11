/**
 * Navbar.jsx (Topbar)
 *
 * Displays the page title and the current user's avatar + name + role.
 * The title is passed as a prop from each page.
 */

import { useAuth } from '../context/AuthContext';

export default function Navbar({ title, subtitle }) {
  const { user } = useAuth();

  // Get first letter of username for avatar
  const initial = user?.username?.[0]?.toUpperCase() || 'U';

  return (
    <header className="topbar">
      <div className="topbar__title">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>

      <div className="topbar__user">
        <div className="topbar__avatar">{initial}</div>
        <div>
          <div className="topbar__user-name">{user?.username}</div>
          <div className="topbar__user-role">{user?.role}</div>
        </div>
      </div>
    </header>
  );
}
