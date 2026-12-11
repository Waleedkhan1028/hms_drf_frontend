/**
 * LabReports.jsx
 *
 * Lists lab reports filtered by role.
 * DOCTOR / ADMIN : can create a new lab report, manage available Lab Tests catalog, download & upload report files.
 * PATIENT        : can view reports, download completed report files, and upload report files.
 */

import { useState, useEffect, useRef } from 'react';
import Sidebar from '../components/Sidebar';
import Navbar  from '../components/Navbar';
import api     from '../api';
import { useAuth } from '../context/AuthContext';
import Autocomplete from '../components/Autocomplete';

const overlay = {
  position: 'fixed', inset: 0,
  background: 'rgba(0,0,0,0.45)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  zIndex: 999, padding: '1rem',
};

function Badge({ status }) {
  return <span className={`badge badge--${status?.toLowerCase()}`}>{status}</span>;
}

// ── Add Lab Test Catalog Modal (DOCTOR / ADMIN only) ─────────────────────────
function AddTestModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', description: '', price: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim() || form.price === '') {
      setError('Please fill in the test name and price.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await api.post('/lab/tests/', {
        ...form,
        name: form.name.trim(),
      });
      onSaved();
    } catch (err) {
      const d = err.data;
      setError(
        d
          ? (typeof d === 'string' ? d : Object.values(d).flat().join(' | '))
          : 'Could not add lab test.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ ...overlay, zIndex: 1100 }}>
      <div className="form-card" style={{ maxWidth: 460, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <h3 style={{ fontSize: '1rem' }}>Add New Available Lab Test</h3>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert--error" style={{ marginBottom: '1rem' }}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Test Name</label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Complete Blood Count (CBC), MRI Brain"
              required
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              placeholder="Details about what the test measures..."
            />
          </div>
          <div className="form-group">
            <label>Price (Rs)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.price}
              onChange={e => setForm({ ...form, price: e.target.value })}
              placeholder="e.g. 50.00"
              required
            />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? 'Saving…' : 'Add Test'}
            </button>
            <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Manage Lab Tests Catalog Drawer/Modal ──────────────────────────────────────
function ManageTestsModal({ onClose }) {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  function fetchTests() {
    setLoading(true);
    api.get('/lab/tests/')
      .then(d => setTests(Array.isArray(d) ? d : d.results || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }

  useEffect(fetchTests, []);

  return (
    <>
      <div style={overlay}>
        <div
          className="form-card"
          style={{
            maxWidth: 700,
            width: '100%',
            maxHeight: '85vh',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
              marginBottom: '1.25rem',
            }}
          >
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Lab Test Catalog</h3>
            <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
              <button type="button" className="btn btn--primary btn--sm" onClick={() => setShowAdd(true)}>
                + Add New Test
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>✕</button>
            </div>
          </div>

          {loading ? (
            <div className="spinner-wrap"><div className="spinner" /></div>
          ) : (
            <div style={{ overflowX: 'auto', overflowY: 'auto' }}>
              <table className="table" style={{ fontSize: '0.875rem' }}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Test Name</th>
                    <th>Description</th>
                    <th>Price (Rs)</th>
                  </tr>
                </thead>
                <tbody>
                  {tests.length === 0 ? (
                    <tr><td colSpan={4} className="table__empty">No lab tests in catalog yet.</td></tr>
                  ) : tests.map(t => (
                    <tr key={t.id}>
                      <td>{t.id}</td>
                      <td style={{ wordBreak: 'break-word' }}><strong>{t.name}</strong></td>
                      <td style={{ wordBreak: 'break-word' }}>{t.description || '—'}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>Rs {parseFloat(t.price).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showAdd && (
        <AddTestModal
          onClose={() => setShowAdd(false)}
          onSaved={() => { setShowAdd(false); fetchTests(); }}
        />
      )}
    </>
  );
}

// ── Create Report Modal (DOCTOR / ADMIN only) ──────────────────────────────────
function CreateReportModal({ onClose, onSaved }) {
  const [tests,        setTests]        = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [form,         setForm]         = useState({ appointment: '', test: '', result: '', status: 'PENDING' });
  const [error,        setError]        = useState('');
  const [saving,       setSaving]       = useState(false);

  useEffect(() => {
    api.get('/appointments/').then(d => setAppointments(Array.isArray(d) ? d : d.results || []));
    api.get('/lab/tests/').then(d => setTests(Array.isArray(d) ? d : d.results || []));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.appointment) { setError('Please select a valid appointment.'); return; }
    if (!form.test) { setError('Please choose a lab test.'); return; }
    setSaving(true);
    try {
      await api.post('/lab/reports/', form);
      onSaved();
    } catch (err) {
      const d = err.data;
      setError(d ? Object.values(d).flat().join(' | ') : 'Could not create report.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={overlay}>
      <div className="form-card" style={{ maxWidth: 500, width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <h3 style={{ fontSize: '1rem' }}>Create Lab Report / Order</h3>
          <button className="btn btn--ghost btn--sm" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert--error" style={{ marginBottom: '1rem' }}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Appointment</label>
            <Autocomplete
              options={appointments}
              placeholder="Search by ID, patient, doctor..."
              value={form.appointment}
              onChange={val => setForm({ ...form, appointment: val })}
              getDisplayValue={appt => `Appointment #${appt.id} — Patient: ${appt.patient_info?.user?.username || '—'} (Dr. ${appt.doctor_info?.user?.username || '—'})`}
              getSearchStrings={appt => [String(appt.id), appt.patient_info?.user?.username, appt.doctor_info?.user?.username, appt.problem]}
            />
          </div>
          <div className="form-group">
            <label>Lab Test</label>
            <select value={form.test} onChange={e => setForm({ ...form, test: e.target.value })} required>
              <option value="">— choose —</option>
              {tests.map(t => <option key={t.id} value={t.id}>{t.name} (Rs {parseFloat(t.price).toFixed(2)})</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Result Notes</label>
            <textarea value={form.result} onChange={e => setForm({ ...form, result: e.target.value })} placeholder="Enter result details…" />
          </div>
          <div className="form-group">
            <label>Status</label>
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              <option value="PENDING">Pending</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Creating…' : 'Create Report'}</button>
            <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Edit/Complete Report Modal (DOCTOR / ADMIN / PATIENT) ────────────────────
function EditReportModal({ report, user, onClose, onSaved }) {
  const [result, setResult] = useState(report.result || '');
  const [status, setStatus] = useState(report.status || 'PENDING');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef();

  const isDoctorOrAdmin = user?.role === 'DOCTOR' || user?.role === 'ADMIN';

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const formData = new FormData();
      if (isDoctorOrAdmin) {
        formData.append('result', result);
        formData.append('status', status);
      }
      if (file) {
        formData.append('report_file', file);
      }
      
      // If patient, make sure they at least uploaded a file
      if (!isDoctorOrAdmin && !file) {
        setError('Please select a file to upload.');
        setSaving(false);
        return;
      }

      await api.patchForm(`/lab/reports/${report.id}/`, formData);
      onSaved();
    } catch (err) {
      setError(err.data ? Object.values(err.data).flat().join(' | ') : 'Update failed. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={overlay}>
      <div className="form-card" style={{ maxWidth: 500, width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>
            {isDoctorOrAdmin ? 'Update Lab Report Details' : 'Upload Lab Report File'}
          </h3>
          <button className="btn btn--ghost btn--sm" onClick={onClose}>✕</button>
        </div>

        <div style={{ background: '#f5f3ff', padding: '0.75rem 1rem', borderRadius: 8, marginBottom: '1rem', border: '1px solid #e9d5ff' }}>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#4c1d95' }}>
            Test: {report.test_info?.name || `#${report.id}`}
          </div>
        </div>

        {error && <div className="alert alert--error" style={{ marginBottom: '1rem' }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          {isDoctorOrAdmin && (
            <>
              <div className="form-group">
                <label>Result Notes / Findings</label>
                <textarea
                  value={result}
                  onChange={e => setResult(e.target.value)}
                  placeholder="Enter detailed report findings, values, observations..."
                  style={{ minHeight: 100 }}
                />
              </div>

              <div className="form-group">
                <label>Status</label>
                <select value={status} onChange={e => setStatus(e.target.value)}>
                  <option value="PENDING">Pending</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>
            </>
          )}

          <div className="form-group">
            <label>
              {isDoctorOrAdmin ? 'Attach/Replace Report File (PDF or Image - Optional)' : 'Choose Report File (PDF or Image)'}
            </label>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={e => setFile(e.target.files[0] || null)}
            />
            {report.report_file_url && (
              <div style={{ marginTop: '0.35rem', fontSize: '0.775rem' }}>
                <a href={report.report_file_url} target="_blank" rel="noreferrer" download style={{ color: '#16a34a', fontWeight: 600 }}>
                  ↓ Current report file exists (click to view/download)
                </a>
              </div>
            )}
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
            <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function LabReports() {
  const { user }    = useAuth();
  const [reports,   setReports]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showCreate, setShowCreate] = useState(false);
  const [showManageTests, setShowManageTests] = useState(false);
  const [uploadTarget, setUploadTarget] = useState(null);

  function fetchReports() {
    setLoading(true);
    api.get('/lab/reports/')
      .then(data => setReports(Array.isArray(data) ? data : data.results || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }

  useEffect(fetchReports, []);

  const isDoctor = user?.role === 'DOCTOR' || user?.role === 'ADMIN';

  // Calculate counts on the full dataset
  const pendingCount = reports.filter(r => r.status === 'PENDING').length;
  const completedCount = reports.filter(r => r.status === 'COMPLETED').length;

  // Filter based on selected tab
  const filteredReports = reports.filter(r => {
    if (statusFilter === 'PENDING') return r.status === 'PENDING';
    if (statusFilter === 'COMPLETED') return r.status === 'COMPLETED';
    return true;
  });

  return (
    <div className="layout">
      <Sidebar />
      <div className="content">
        <Navbar title="Lab Reports" subtitle="View and manage clinical test results" />
        <main className="page-body">

          {/* Page Header */}
          <div className="page-header" style={{ marginBottom: '1.25rem' }}>
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>Lab Diagnostics & Reports</h2>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                Track patient diagnostics, write findings, and complete reports.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              {isDoctor && (
                <>
                  <button className="btn btn--outline" onClick={() => setShowManageTests(true)} style={{ borderRadius: 8 }}>
                    🧪 Manage Test Catalog
                  </button>
                  <button id="create-report-btn" className="btn btn--primary" onClick={() => setShowCreate(true)} style={{ borderRadius: 8 }}>
                    + Create Report
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Clean Status Filter Tabs */}
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
            {[
              { id: 'ALL', label: 'All Reports', count: reports.length },
              { id: 'PENDING', label: '⏳ Pending Results', count: pendingCount },
              { id: 'COMPLETED', label: '✅ Completed Reports', count: completedCount }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '20px',
                  border: statusFilter === tab.id ? 'none' : '1px solid var(--border)',
                  background: statusFilter === tab.id ? 'var(--primary)' : 'transparent',
                  color: statusFilter === tab.id ? 'var(--text-white)' : 'var(--text-muted)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  transition: 'all 0.15s ease'
                }}
              >
                <span>{tab.label}</span>
                <span style={{
                  background: statusFilter === tab.id ? 'rgba(255,255,255,0.25)' : '#e2e8f0',
                  color: statusFilter === tab.id ? 'var(--text-white)' : 'var(--text)',
                  fontSize: '0.75rem',
                  padding: '0.1rem 0.45rem',
                  borderRadius: '10px',
                  fontWeight: 700
                }}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="table-wrapper" style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.03)', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)' }}>
            <table className="table" style={{ margin: 0 }}>
              <thead>
                <tr>
                  <th style={{ background: '#f8fafc', color: 'var(--text-muted)', fontWeight: 700 }}>#</th>
                  <th style={{ background: '#f8fafc', color: 'var(--text-muted)', fontWeight: 700 }}>Test Name</th>
                  <th style={{ background: '#f8fafc', color: 'var(--text-muted)', fontWeight: 700 }}>Patient</th>
                  <th style={{ background: '#f8fafc', color: 'var(--text-muted)', fontWeight: 700 }}>Result Notes</th>
                  <th style={{ background: '#f8fafc', color: 'var(--text-muted)', fontWeight: 700 }}>Order Date</th>
                  <th style={{ background: '#f8fafc', color: 'var(--text-muted)', fontWeight: 700 }}>Status</th>
                  <th style={{ background: '#f8fafc', color: 'var(--text-muted)', fontWeight: 700 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="table__empty"><div className="spinner" style={{ margin: 'auto' }} /></td></tr>
                ) : filteredReports.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="table__empty" style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                      <span style={{ fontSize: '2rem', display: 'block', marginBottom: '0.5rem' }}>📋</span>
                      No {statusFilter !== 'ALL' ? statusFilter.toLowerCase() : ''} reports found.
                    </td>
                  </tr>
                ) : filteredReports.map(r => (
                  <tr key={r.id} style={{ transition: 'background-color 0.15s ease' }}>
                    <td><span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>#{r.id}</span></td>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text)' }}>{r.test_info?.name || r.test}</div>
                      {r.test_info?.price && (
                        <div style={{ fontSize: '0.75rem', color: '#7c3aed', fontWeight: 600 }}>
                          Fee: Rs {parseFloat(r.test_info.price).toFixed(2)}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text)' }}>
                        {r.appointment_info?.patient_info?.user?.username || `Apt #${r.appointment}`}
                      </div>
                      {r.appointment_info?.doctor_info?.user?.username && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Dr. {r.appointment_info.doctor_info.user.username}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ 
                        maxWidth: 240, 
                        overflow: 'hidden', 
                        textOverflow: 'ellipsis', 
                        whiteSpace: 'nowrap',
                        fontSize: '0.825rem',
                        color: r.result ? 'var(--text)' : 'var(--text-muted)'
                      }}>
                        {r.result || <span style={{ fontStyle: 'italic' }}>— no notes recorded —</span>}
                      </div>
                    </td>
                    <td style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                      {new Date(r.report_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td>
                      <Badge status={r.status} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                        {/* Download link for BOTH Patients and Doctors when file exists */}
                        {r.report_file_url && (
                          <a
                            href={r.report_file_url}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn--success btn--sm"
                            download
                            style={{ 
                              fontSize: '0.75rem', 
                              padding: '0.3rem 0.65rem', 
                              borderRadius: 6,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.25rem'
                            }}
                          >
                            <span>↓</span> Download
                          </a>
                        )}

                        {/* Edit/Upload action button */}
                        <button
                          className="btn btn--outline btn--sm"
                          onClick={() => setUploadTarget(r)}
                          style={{ 
                            fontSize: '0.75rem', 
                            padding: '0.3rem 0.65rem', 
                            borderRadius: 6,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            cursor: 'pointer'
                          }}
                        >
                          {isDoctor ? (
                            <>
                              <span>✏️</span> Edit Report
                            </>
                          ) : (
                            <>
                              <span>↑</span> {r.report_file_url ? 'Re-upload' : 'Upload'}
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </main>
      </div>

      {showCreate && (
        <CreateReportModal
          onClose={() => setShowCreate(false)}
          onSaved={() => { setShowCreate(false); fetchReports(); }}
        />
      )}

      {showManageTests && (
        <ManageTestsModal
          onClose={() => setShowManageTests(false)}
        />
      )}

      {uploadTarget && (
        <EditReportModal
          report={uploadTarget}
          user={user}
          onClose={() => setUploadTarget(null)}
          onSaved={() => { setUploadTarget(null); fetchReports(); }}
        />
      )}
    </div>
  );
}

