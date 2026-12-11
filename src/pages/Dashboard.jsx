/**
 * Dashboard.jsx
 *
 * Mobile-first responsive dashboard with role-specific stats and appointments list.
 * - PATIENT : their own appointments stats
 * - DOCTOR  : their assigned appointments stats
 * - ADMIN   : all appointments stats
 */

import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import Navbar  from '../components/Navbar';
import api     from '../api';
import { useAuth } from '../context/AuthContext';

/* ── Responsive styles injected once ─────────────────────────── */
const responsiveCSS = `
  .dash-banner {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 1rem;
  }
  .dash-banner__total {
    background: rgba(255,255,255,0.12);
    border-radius: 14px;
    padding: 0.9rem 1.4rem;
    border: 1px solid rgba(255,255,255,0.2);
    text-align: center;
    min-width: 120px;
    flex-shrink: 0;
  }
  .dash-stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1rem;
    margin-bottom: 1.5rem;
  }
  .dash-stat-card {
    background: #ffffff;
    border-radius: 14px;
    padding: 1.25rem 1rem;
    border: 1px solid var(--border);
    box-shadow: 0 2px 10px rgba(0,0,0,0.04);
    position: relative;
    overflow: hidden;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
    cursor: default;
  }
  .dash-stat-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(0,0,0,0.09);
  }
  .dash-appt-row {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    padding: 0.85rem 1.25rem;
    transition: background 0.15s ease;
    cursor: default;
  }
  .dash-appt-row:hover {
    background: #f8fafc;
  }
  .dash-appt-date {
    text-align: right;
    flex-shrink: 0;
  }

  /* ── Tablet: 2-col stats ── */
  @media (max-width: 900px) {
    .dash-stats {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  /* ── Mobile: stack banner, 2-col stats, hide date on small ── */
  @media (max-width: 600px) {
    .dash-banner {
      flex-direction: column;
      align-items: flex-start;
    }
    .dash-banner__total {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.75rem 1rem;
    }
    .dash-stats {
      grid-template-columns: repeat(2, 1fr);
      gap: 0.75rem;
    }
    .dash-stat-card {
      padding: 1rem 0.85rem;
    }
    .dash-appt-row {
      padding: 0.75rem 1rem;
      gap: 0.65rem;
    }
    .dash-appt-date {
      display: none;
    }
  }
`;

/* ── Animated Number ─────────────────────────────────────────── */
function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (value === 0) { setDisplay(0); return; }
    let current = 0;
    const step = Math.max(1, Math.ceil(value / 20));
    const timer = setInterval(() => {
      current += step;
      if (current >= value) { setDisplay(value); clearInterval(timer); }
      else setDisplay(current);
    }, 28);
    return () => clearInterval(timer);
  }, [value]);
  return <>{display}</>;
}

/* ── Stat Card ───────────────────────────────────────────────── */
function StatCard({ value, label, icon, gradient, accent, trend }) {
  return (
    <div className="dash-stat-card">
      {/* Top accent bar */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: gradient, borderRadius: '14px 14px 0 0' }} />
      {/* Glow bg */}
      <div style={{ position: 'absolute', top: -24, right: -24, width: 90, height: 90, borderRadius: '50%', background: gradient, opacity: 0.07, filter: 'blur(18px)' }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
        <div style={{ marginTop: '0.15rem' }}>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: accent, lineHeight: 1, letterSpacing: '-1px', fontVariantNumeric: 'tabular-nums' }}>
            <AnimatedNumber value={value} />
          </div>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '0.35rem' }}>
            {label}
          </div>
        </div>
        <div style={{
          width: 40, height: 40, borderRadius: 10,
          background: gradient,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.15rem',
          boxShadow: `0 3px 10px ${accent}44`,
          flexShrink: 0,
        }}>
          {icon}
        </div>
      </div>

      {trend && (
        <div style={{ marginTop: '0.85rem', paddingTop: '0.65rem', borderTop: '1px solid var(--border)', fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 500, position: 'relative', zIndex: 1 }}>
          {trend}
        </div>
      )}
    </div>
  );
}

/* ── Status Badge ────────────────────────────────────────────── */
function Badge({ status }) {
  const map = {
    PENDING:   { bg: '#fef9c3', color: '#854d0e', border: '#fde68a' },
    APPROVED:  { bg: '#dbeafe', color: '#1e40af', border: '#bfdbfe' },
    COMPLETED: { bg: '#dcfce7', color: '#166534', border: '#bbf7d0' },
    CANCELLED: { bg: '#fee2e2', color: '#991b1b', border: '#fecaca' },
  };
  const s = map[status] || { bg: '#f1f5f9', color: '#475569', border: '#e2e8f0' };
  return (
    <span style={{
      background: s.bg, color: s.color,
      border: `1px solid ${s.border}`,
      borderRadius: 20, padding: '0.18rem 0.55rem',
      fontSize: '0.68rem', fontWeight: 700,
      letterSpacing: '0.04em', textTransform: 'uppercase',
      whiteSpace: 'nowrap', flexShrink: 0,
    }}>
      {status}
    </span>
  );
}

/* ── Main Dashboard ──────────────────────────────────────────── */
export default function Dashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/appointments/')
      .then(data => setAppointments(Array.isArray(data) ? data : data.results || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const total     = appointments.length;
  const pending   = appointments.filter(a => a.status === 'PENDING').length;
  const approved  = appointments.filter(a => a.status === 'APPROVED').length;
  const completed = appointments.filter(a => a.status === 'COMPLETED').length;
  const cancelled = appointments.filter(a => a.status === 'CANCELLED').length;

  // Prioritise upcoming (pending/approved), fallback to recent
  const upcoming    = appointments.filter(a => a.status === 'PENDING' || a.status === 'APPROVED');
  const displayList = (upcoming.length > 0 ? upcoming : appointments).slice(0, 6);

  const isPatient = user?.role === 'PATIENT';
  const isDoctor  = user?.role === 'DOCTOR';

  const hour     = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const subtitle = isPatient
    ? "Here's a summary of your health activity"
    : "Here's an overview of your HMS dashboard";

  const avatarColors = ['#1a56db', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0891b2'];

  return (
    <div className="layout">
      {/* Inject responsive CSS once */}
      <style>{responsiveCSS}</style>

      <Sidebar />
      <div className="content">
        <Navbar title="Dashboard" subtitle={subtitle} />
        <main className="page-body">

          {/* ── Welcome Banner ── */}
          <div style={{
            background: 'linear-gradient(135deg, #0f2a5e 0%, #1a56db 65%, #2563eb 100%)',
            borderRadius: 16,
            padding: '1.5rem 1.75rem',
            marginBottom: '1.5rem',
            boxShadow: '0 8px 32px rgba(26,86,219,0.22)',
            position: 'relative',
            overflow: 'hidden',
          }}>
            {/* Decorative circles */}
            <div style={{ position: 'absolute', right: -50, top: -50, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
            <div style={{ position: 'absolute', right: 80, bottom: -60, width: 140, height: 140, borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />

            <div className="dash-banner" style={{ position: 'relative', zIndex: 1 }}>
              <div>
                <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.65)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.3rem' }}>
                  {greeting} 👋
                </div>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#ffffff', margin: 0, lineHeight: 1.2 }}>
                  {user?.username || 'Welcome back'}
                </h2>
                <p style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.72)', marginTop: '0.4rem', lineHeight: 1.4 }}>
                  {isPatient
                    ? 'Track your appointments and health records.'
                    : isDoctor
                    ? `You have ${pending} pending appointment${pending !== 1 ? 's' : ''}.`
                    : 'Full system overview — all patients & doctors.'}
                </p>
              </div>

              <div className="dash-banner__total">
                <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#ffffff', lineHeight: 1 }}>
                  <AnimatedNumber value={total} />
                </div>
                <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.78)', fontWeight: 600, marginTop: '0.2rem' }}>
                  Total Appointments
                </div>
              </div>
            </div>
          </div>

          {/* ── Stats Grid ── */}
          <div className="dash-stats">
            <StatCard
              value={pending}
              label="Pending"
              icon="⏳"
              gradient="linear-gradient(135deg, #f59e0b, #d97706)"
              accent="#d97706"
              trend={pending > 0 ? `${pending} awaiting confirmation` : 'All clear!'}
            />
            <StatCard
              value={approved}
              label="Approved"
              icon="✅"
              gradient="linear-gradient(135deg, #3b82f6, #1d4ed8)"
              accent="#1d4ed8"
              trend={approved > 0 ? `${approved} confirmed & upcoming` : 'None scheduled yet'}
            />
            <StatCard
              value={completed}
              label="Completed"
              icon="🏥"
              gradient="linear-gradient(135deg, #10b981, #059669)"
              accent="#059669"
              trend={`${completed} successful ${completed === 1 ? 'visit' : 'visits'}`}
            />
            <StatCard
              value={cancelled}
              label="Cancelled"
              icon="❌"
              gradient="linear-gradient(135deg, #ef4444, #dc2626)"
              accent="#dc2626"
              trend={cancelled > 0 ? `${cancelled} cancelled` : 'None cancelled'}
            />
          </div>

          {/* ── Appointments List ── */}
          <div style={{
            background: '#ffffff',
            borderRadius: 16,
            border: '1px solid var(--border)',
            boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
            overflow: 'hidden',
          }}>
            {/* Card header */}
            <div style={{
              padding: '1rem 1.25rem',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}>
              <div>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, margin: 0, color: 'var(--text)' }}>
                  {upcoming.length > 0 ? '🗓️ Upcoming Appointments' : '🕐 Recent Appointments'}
                </h3>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
                  {upcoming.length > 0 ? 'Pending & approved visits' : 'Your latest activity'}
                </p>
              </div>
              <span style={{
                background: 'var(--primary-light)',
                color: 'var(--primary)',
                borderRadius: 20,
                padding: '0.18rem 0.6rem',
                fontSize: '0.72rem',
                fontWeight: 700,
              }}>
                {displayList.length} shown
              </span>
            </div>

            {/* List body */}
            {loading ? (
              <div style={{ padding: '3rem', display: 'flex', justifyContent: 'center' }}>
                <div className="spinner" />
              </div>
            ) : displayList.length === 0 ? (
              <div style={{ padding: '3rem 1.25rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.6rem' }}>📋</div>
                <p style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text)' }}>No appointments yet</p>
                <p style={{ fontSize: '0.78rem', marginTop: '0.2rem' }}>Your scheduled visits will appear here.</p>
              </div>
            ) : (
              displayList.map((appt, idx) => {
                const other = isPatient
                  ? `Dr. ${appt.doctor_info?.user?.username || '—'}`
                  : (appt.patient_info?.user?.username || '—');
                const initial = (other[0] || '?').toUpperCase();
                const date    = new Date(appt.date);
                const bg      = avatarColors[idx % avatarColors.length];

                return (
                  <div
                    key={appt.id}
                    className="dash-appt-row"
                    style={{ borderBottom: idx < displayList.length - 1 ? '1px solid var(--border)' : 'none' }}
                  >
                    {/* Avatar */}
                    <div style={{
                      width: 40, height: 40, borderRadius: '50%',
                      background: bg, color: '#fff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 700, fontSize: '0.95rem', flexShrink: 0,
                      boxShadow: `0 2px 8px ${bg}55`,
                    }}>
                      {initial}
                    </div>

                    {/* Info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {other}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {appt.problem || 'No description'}
                      </div>
                    </div>

                    {/* Date — hidden on mobile via CSS */}
                    <div className="dash-appt-date">
                      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap' }}>
                        {date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
                        {date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>

                    {/* Badge */}
                    <Badge status={appt.status} />
                  </div>
                );
              })
            )}
          </div>

        </main>
      </div>
    </div>
  );
}
