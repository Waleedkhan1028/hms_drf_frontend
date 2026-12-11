/**
 * Appointments.jsx
 *
 * Lists all appointments for the current user.
 * PATIENT can book a new one; DOCTOR/ADMIN can change status.
 * Status filter dropdown.
 */

import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import Navbar  from '../components/Navbar';
import api     from '../api';
import { useAuth } from '../context/AuthContext';

function Badge({ status }) {
  return <span className={`badge badge--${status?.toLowerCase()}`}>{status}</span>;
}

// ── Book Appointment Modal ─────────────────────────────────────────────────────
function BookModal({ onClose, onSaved }) {
  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState({ doctor: '', date: '', problem: '' });
  const [error, setError]   = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/doctors/').then(d => setDoctors(Array.isArray(d) ? d : d.results || []));
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/appointments/', form);
      onSaved();
    } catch (err) {
      const d = err.data;
      setError(d ? Object.values(d).flat().join(' | ') : 'Could not book appointment.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={overlay}>
      <div className="form-card" style={{ maxWidth: 500, width: '100%', position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <h3 style={{ fontSize: '1rem' }}>Book Appointment</h3>
          <button className="btn btn--ghost btn--sm" onClick={onClose}>✕</button>
        </div>

        {error && <div className="alert alert--error" style={{ marginBottom: '1rem' }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Select Doctor</label>
            <select name="doctor" value={form.doctor} onChange={handleChange} required>
              <option value="">— choose —</option>
              {doctors.map(d => (
                <option key={d.id} value={d.id}>
                  Dr. {d.user?.username} — {d.specialization || 'General'}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Date &amp; Time</label>
            <input
              type="datetime-local"
              name="date"
              value={form.date}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Problem / Reason</label>
            <textarea
              name="problem"
              value={form.problem}
              onChange={handleChange}
              placeholder="Describe your symptoms or reason for visit…"
              required
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? 'Booking…' : 'Book Appointment'}
            </button>
            <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Status Update inline ───────────────────────────────────────────────────────
function StatusSelect({ apptId, current, onUpdated }) {
  const [saving, setSaving] = useState(false);

  async function handleChange(e) {
    setSaving(true);
    try {
      await api.patch(`/appointments/${apptId}/`, { status: e.target.value });
      onUpdated();
    } catch {
      alert('Failed to update status.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <select
      value={current}
      onChange={handleChange}
      disabled={saving}
      style={{ fontSize: '0.8rem', padding: '0.3rem 0.5rem', borderRadius: 6, border: '1.5px solid var(--border)' }}
    >
      <option value="PENDING">Pending</option>
      <option value="APPROVED">Approved</option>
      <option value="COMPLETED">Completed</option>
      <option value="CANCELLED">Cancelled</option>
    </select>
  );
}

// ── Inline Lab Report Row ───────────────────────────────────────────────────
function LabReportRow({ report }) {
  const isCompleted = report.status === 'COMPLETED';
  const statusColor = isCompleted ? '#10b981' : '#8b5cf6';

  return (
    <div style={{
      background: '#ffffff',
      borderRadius: 10,
      border: '1px solid var(--border)',
      borderLeft: `4px solid ${statusColor}`,
      fontSize: '0.875rem',
      overflow: 'hidden',
      boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
    }}>
      {/* ── Row header ── */}
      <div style={{ padding: '0.85rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <strong style={{ color: 'var(--text)', fontSize: '0.9rem' }}>
            {report.test_info?.name || `Test #${report.test}`}
          </strong>
          {report.test_info?.price && (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginLeft: '0.5rem' }}>
              · Rs {parseFloat(report.test_info.price).toFixed(2)}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Badge status={report.status} />
          {report.report_file_url && (
            <a
              href={report.report_file_url}
              target="_blank"
              rel="noreferrer"
              className="btn btn--success btn--sm"
              download
              style={{ fontSize: '0.75rem', padding: '0.2rem 0.55rem', borderRadius: 6, display: 'flex', alignItems: 'center', gap: '0.25rem' }}
            >
              <span>↓</span> Download
            </a>
          )}
        </div>
      </div>

      {/* Result notes if any */}
      {report.result && (
        <div style={{ padding: '0.75rem 1rem', color: 'var(--text)', fontSize: '0.825rem', background: '#f8fafc', borderTop: '1px solid var(--border)' }}>
          <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Findings: </span>{report.result}
        </div>
      )}
      {!report.result && !report.report_file_url && (
        <div style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontSize: '0.8rem', background: '#f8fafc', borderTop: '1px solid var(--border)', fontStyle: 'italic' }}>
          ⏳ Awaiting sample collection or lab results…
        </div>
      )}
    </div>
  );
}

// ── Appointment Details / Consultation Modal ───────────────────────────────────
function AppointmentDetailsModal({ appointment, onClose, user }) {
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'notes', 'rx', 'lab'
  const [note, setNote] = useState({ diagnosis: '', notes: '' });
  const [prescription, setPrescription] = useState({ medications: '', instructions: '' });
  const [noteExists, setNoteExists] = useState(false);
  const [prescriptionExists, setPrescriptionExists] = useState(false);

  // Full appointment detail (ensures doctor_info is always populated)
  const [apptDetail, setApptDetail] = useState(appointment);

  // Lab Orders state
  const [labReports, setLabReports] = useState([]);
  const [labTests, setLabTests] = useState([]);
  const [selectedTest, setSelectedTest] = useState('');
  const [testNotes, setTestNotes] = useState('');
  const [orderingTest, setOrderingTest] = useState(false);

  const [loading, setLoading] = useState(true);
  const [savingNote, setSavingNote] = useState(false);
  const [savingPrescription, setSavingPrescription] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDetails() {
      setLoading(true);
      setError('');
      try {
        // Fetch fresh appointment detail to guarantee doctor_info is populated
        try {
          const appt = await api.get(`/appointments/${appointment.id}/`);
          if (active && appt) setApptDetail(appt);
        } catch (e) {
          console.error('Error fetching appointment detail', e);
        }

        let noteData = { diagnosis: '', notes: '' };
        let nExists = false;
        try {
          const res = await api.get(`/medical/notes/${appointment.id}/`);
          if (res) { noteData = res; nExists = true; }
        } catch (e) {
          if (e.status !== 404) console.error("Error fetching notes", e);
        }

        let prescData = { medications: '', instructions: '' };
        let pExists = false;
        try {
          const res = await api.get(`/medical/prescriptions/${appointment.id}/`);
          if (res) { prescData = res; pExists = true; }
        } catch (e) {
          if (e.status !== 404) console.error("Error fetching prescription", e);
        }

        // Fetch lab reports for THIS appointment only
        let reportsData = [];
        try {
          const res = await api.get(`/lab/reports/?appointment=${appointment.id}`);
          reportsData = Array.isArray(res) ? res : res.results || [];
        } catch (e) {
          console.error("Error fetching lab reports", e);
        }

        let testsData = [];
        try {
          const res = await api.get('/lab/tests/');
          testsData = Array.isArray(res) ? res : res.results || [];
        } catch (e) {
          console.error("Error fetching lab tests catalog", e);
        }

        if (active) {
          setNote(noteData);
          setNoteExists(nExists);
          setPrescription(prescData);
          setPrescriptionExists(pExists);
          setLabReports(reportsData);
          setLabTests(testsData);
        }
      } catch (err) {
        if (active) setError('Failed to load consultation details.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDetails();
    return () => { active = false; };
  }, [appointment.id]);

  async function handleSaveNote(e) {
    e.preventDefault();
    setSavingNote(true);
    setError('');
    setSuccessMsg('');
    try {
      let res;
      if (noteExists) {
        res = await api.put(`/medical/notes/${appointment.id}/`, { diagnosis: note.diagnosis, notes: note.notes });
      } else {
        res = await api.post(`/medical/notes/${appointment.id}/`, { diagnosis: note.diagnosis, notes: note.notes });
        setNoteExists(true);
      }
      setNote(res);
      setSuccessMsg('Clinical notes saved successfully!');
    } catch (err) {
      setError(err.data?.error || 'Failed to save clinical notes.');
    } finally {
      setSavingNote(false);
    }
  }

  async function handleSavePrescription(e) {
    e.preventDefault();
    setSavingPrescription(true);
    setError('');
    setSuccessMsg('');
    try {
      let res;
      if (prescriptionExists) {
        res = await api.put(`/medical/prescriptions/${appointment.id}/`, { medications: prescription.medications, instructions: prescription.instructions });
      } else {
        res = await api.post(`/medical/prescriptions/${appointment.id}/`, { medications: prescription.medications, instructions: prescription.instructions });
        setPrescriptionExists(true);
      }
      setPrescription(res);
      setSuccessMsg('Prescription saved successfully!');
    } catch (err) {
      setError(err.data?.error || 'Failed to save prescription.');
    } finally {
      setSavingPrescription(false);
    }
  }

  async function handleOrderLabTest(e) {
    e.preventDefault();
    if (!selectedTest) return;
    setOrderingTest(true);
    setError('');
    setSuccessMsg('');
    try {
      await api.post('/lab/reports/', {
        appointment: appointment.id,
        test: selectedTest,
        result: testNotes,
        status: 'PENDING'
      });
      const res = await api.get(`/lab/reports/?appointment=${appointment.id}`);
      setLabReports(Array.isArray(res) ? res : res.results || []);
      setSelectedTest('');
      setTestNotes('');
      setSuccessMsg('Lab test ordered successfully!');
    } catch (err) {
      setError(err.data ? Object.values(err.data).flat().join(' | ') : 'Failed to order lab test.');
    } finally {
      setOrderingTest(false);
    }
  }

  const isDoctorOrAdmin = user?.role === 'DOCTOR' || user?.role === 'ADMIN';


  return (
    <div style={overlay}>
      <div className="form-card" style={{ 
        maxWidth: 1020, 
        width: '100%', 
        position: 'relative', 
        maxHeight: '92vh', 
        overflowY: 'auto',
        borderRadius: 16,
        padding: 0,
        boxShadow: '0 20px 50px rgba(0,0,0,0.22)',
        border: 'none',
        background: 'var(--surface)'
      }}>

        {/* ── Gradient Professional Header ── */}
        <div style={{
          background: 'linear-gradient(135deg, #0f2a5e 0%, #1e429f 100%)',
          padding: '1.25rem 1.75rem',
          color: '#ffffff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          zIndex: 10
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>
                Consultation Record
              </h3>
              <span style={{ 
                background: 'rgba(255,255,255,0.18)', 
                fontSize: '0.75rem', 
                padding: '0.2rem 0.65rem', 
                borderRadius: 20, 
                fontWeight: 600,
                letterSpacing: '0.03em'
              }}>
                #APT-{appointment.id}
              </span>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.8)', marginTop: '0.25rem' }}>
              {new Date(appointment.date).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <button 
            onClick={onClose}
            style={{ 
              background: 'rgba(255,255,255,0.15)', 
              border: 'none', 
              color: '#ffffff', 
              width: 34, 
              height: 34, 
              borderRadius: '50%', 
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.1rem',
              transition: 'background 0.2s ease'
            }}
            title="Close modal"
          >
            ✕
          </button>
        </div>

        <div style={{ padding: '1.5rem 1.75rem' }}>

          {/* ── Patient & Consultation Overview Banner ── */}
          <div style={{ 
            background: 'var(--bg)', 
            borderRadius: 12, 
            padding: '1.1rem 1.25rem', 
            marginBottom: '1.5rem',
            border: '1px solid var(--border)'
          }}>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
              gap: '1rem',
              fontSize: '0.875rem'
            }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Patient</span>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', marginTop: '0.15rem', color: 'var(--text)' }}>
                  👤 {apptDetail.patient_info?.user?.username || 'Patient'}
                </div>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Attending Physician</span>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', marginTop: '0.15rem', color: 'var(--text)' }}>
                  🩺 Dr. {apptDetail.doctor_info?.user?.username || 'Doctor'}
                </div>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Appointment Status</span>
                <div style={{ marginTop: '0.2rem' }}>
                  <Badge status={appointment.status} />
                </div>
              </div>
            </div>

            {/* Chief Complaint / Symptoms */}
            <div style={{ 
              marginTop: '0.85rem', 
              paddingTop: '0.85rem', 
              borderTop: '1px dashed var(--border)',
              borderLeft: '4px solid #1a56db',
              paddingLeft: '0.85rem'
            }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Chief Complaint / Symptoms</span>
              <p style={{ fontSize: '0.9rem', color: 'var(--text)', marginTop: '0.2rem', fontWeight: 500 }}>
                {apptDetail.problem || 'No chief complaint entered.'}
              </p>
            </div>
          </div>

          {/* ── Navigation Tabs ── */}
          <div style={{ 
            display: 'flex', 
            gap: '0.5rem', 
            borderBottom: '2px solid var(--border)', 
            marginBottom: '1.5rem',
            overflowX: 'auto',
            paddingBottom: '0.25rem'
          }}>
            {[
              { id: 'all',   label: '🌐 Full Overview' },
              { id: 'notes', label: '📋 Clinical Notes' },
              { id: 'rx',    label: '💊 Prescription' },
              { id: 'lab',   label: `🧪 Lab Diagnostics (${labReports.length})` },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '0.55rem 1.1rem',
                  fontSize: '0.875rem',
                  fontWeight: activeTab === tab.id ? 700 : 500,
                  color: activeTab === tab.id ? '#1a56db' : 'var(--text-muted)',
                  border: 'none',
                  borderBottom: activeTab === tab.id ? '3px solid #1a56db' : '3px solid transparent',
                  background: 'transparent',
                  cursor: 'pointer',
                  borderRadius: '6px 6px 0 0',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {error && <div className="alert alert--error" style={{ marginBottom: '1.25rem' }}>{error}</div>}
          {successMsg && <div className="alert alert--success" style={{ marginBottom: '1.25rem' }}>{successMsg}</div>}

          {loading ? (
            <div className="spinner-wrap"><div className="spinner" /></div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: activeTab === 'all' ? 'repeat(auto-fit, minmax(300px, 1fr))' : '1fr', gap: '1.5rem', alignItems: 'start' }}>
              
              {/* ── CARD 1: Clinical Notes ── */}
              {(activeTab === 'all' || activeTab === 'notes') && (
                <div className="card" style={{ 
                  border: '1px solid var(--border)', 
                  borderRadius: 12, 
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                  overflow: 'hidden'
                }}>
                  <div style={{ background: '#f8fafc', padding: '0.85rem 1.1rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '1.1rem' }}>📋</span>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#1e293b', margin: 0 }}>Clinical Notes & Diagnosis</h4>
                  </div>
                  <div className="card__body" style={{ padding: '1.25rem' }}>
                    {isDoctorOrAdmin ? (
                      <form onSubmit={handleSaveNote}>
                        <div className="form-group" style={{ marginBottom: '1.1rem' }}>
                          <label style={{ fontSize: '0.825rem', fontWeight: 600 }}>Diagnosis</label>
                          <input
                            type="text"
                            value={note.diagnosis}
                            onChange={e => setNote({ ...note, diagnosis: e.target.value })}
                            placeholder="e.g. Acute Bronchitis"
                            style={{ borderRadius: 8 }}
                          />
                         </div>

                        <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                          <label style={{ fontSize: '0.825rem', fontWeight: 600 }}>Detailed Clinical Examination Notes</label>
                          <textarea
                            value={note.notes}
                            onChange={e => setNote({ ...note, notes: e.target.value })}
                            placeholder="Record clinical observations, vitals, exam details, advice..."
                            style={{ minHeight: 110, borderRadius: 8 }}
                          />
                        </div>

                        <button type="submit" className="btn btn--primary btn--sm" disabled={savingNote} style={{ borderRadius: 8 }}>
                          {savingNote ? 'Saving...' : '💾 Save Clinical Notes'}
                        </button>
                      </form>
                    ) : noteExists ? (
                      <div>
                        <div style={{ marginBottom: '1.1rem' }}>
                          <span style={{ fontSize: '0.725rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Diagnosis</span>
                          <div style={{ fontWeight: 700, fontSize: '1rem', color: '#1e293b', marginTop: '0.2rem', padding: '0.5rem 0.75rem', background: '#eff6ff', borderRadius: 8, borderLeft: '4px solid #1a56db' }}>
                            {note.diagnosis || 'No diagnosis recorded'}
                          </div>
                        </div>
                        <div>
                          <span style={{ fontSize: '0.725rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Clinical Examination Notes</span>
                          <div style={{ whiteSpace: 'pre-wrap', color: '#334155', background: '#f8fafc', padding: '0.85rem', borderRadius: 8, border: '1px solid var(--border)', marginTop: '0.25rem', fontSize: '0.875rem', minHeight: 80 }}>
                            {note.notes || 'No clinical examination notes recorded.'}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No clinical notes recorded for this appointment.</p>
                    )}
                  </div>
                </div>
              )}

              {/* ── CARD 2: Prescription ── */}
              {(activeTab === 'all' || activeTab === 'rx') && (
                <div className="card" style={{ 
                  border: '1px solid var(--border)', 
                  borderRadius: 12, 
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                  overflow: 'hidden'
                }}>
                  <div style={{ background: '#f0fdf4', padding: '0.85rem 1.1rem', borderBottom: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '1.1rem' }}>💊</span>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#166534', margin: 0 }}>Prescription & Instructions</h4>
                  </div>
                  <div className="card__body" style={{ padding: '1.25rem' }}>
                    {isDoctorOrAdmin ? (
                      <form onSubmit={handleSavePrescription}>
                        <div className="form-group" style={{ marginBottom: '1.1rem' }}>
                          <label style={{ fontSize: '0.825rem', fontWeight: 600 }}>Medications & Dosage</label>
                          <textarea
                            value={prescription.medications}
                            onChange={e => setPrescription({ ...prescription, medications: e.target.value })}
                            placeholder="e.g. Amoxicillin 500mg - 1 cap TDS x 5 days"
                            required
                            style={{ minHeight: 90, borderRadius: 8 }}
                          />
                         </div>

                        <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                          <label style={{ fontSize: '0.825rem', fontWeight: 600 }}>Usage Instructions & Diet Advice</label>
                          <textarea
                            value={prescription.instructions}
                            onChange={e => setPrescription({ ...prescription, instructions: e.target.value })}
                            placeholder="e.g. Take after meals. Drink plenty of warm fluids."
                            style={{ minHeight: 70, borderRadius: 8 }}
                          />
                        </div>

                        <button type="submit" className="btn btn--success btn--sm" disabled={savingPrescription} style={{ borderRadius: 8 }}>
                          {savingPrescription ? 'Saving...' : '💾 Save Prescription'}
                        </button>
                      </form>
                    ) : prescriptionExists ? (
                      <div>
                        <div style={{ marginBottom: '1.1rem' }}>
                          <span style={{ fontSize: '0.725rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Prescribed Medications</span>
                          <div style={{ whiteSpace: 'pre-wrap', color: '#166534', background: '#f0fdf4', padding: '0.85rem', borderRadius: 8, borderLeft: '4px solid #16a34a', marginTop: '0.25rem', fontWeight: 600, fontSize: '0.9rem' }}>
                            {prescription.medications}
                          </div>
                        </div>
                        <div>
                          <span style={{ fontSize: '0.725rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Instructions & Patient Advice</span>
                          <div style={{ whiteSpace: 'pre-wrap', color: '#334155', background: '#f8fafc', padding: '0.85rem', borderRadius: 8, border: '1px solid var(--border)', marginTop: '0.25rem', fontSize: '0.875rem' }}>
                            {prescription.instructions || 'No specific instructions.'}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No prescription recorded for this appointment.</p>
                    )}
                  </div>
                </div>
              )}

              {/* ── CARD 3: Lab Diagnostics ── */}
              {(activeTab === 'all' || activeTab === 'lab') && (
                <div className="card" style={{ 
                  border: '1px solid var(--border)', 
                  borderRadius: 12, 
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                  overflow: 'hidden'
                }}>
                  <div style={{ background: '#f5f3ff', padding: '0.85rem 1.1rem', borderBottom: '1px solid #ddd6fe', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '1.1rem' }}>🧪</span>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#5b21b6', margin: 0 }}>Lab Diagnostics & Reports</h4>
                  </div>
                  <div className="card__body" style={{ padding: '1.25rem' }}>
                    
                    {/* Ordered tests list */}
                    <div style={{ marginBottom: '1.25rem' }}>
                      {labReports.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No lab tests ordered for this appointment.</p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                          {labReports.map(lr => (
                            <LabReportRow
                              key={lr.id}
                              report={lr}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Order Lab Test Sub-form (Doctor / Admin) */}
                    {isDoctorOrAdmin && (
                      <div style={{
                        background: '#f8fafc',
                        border: '1px solid var(--border)',
                        borderRadius: 10,
                        padding: '1.1rem',
                        marginTop: '1.25rem'
                      }}>
                        <h5 style={{ fontSize: '0.875rem', fontWeight: 700, marginBottom: '0.85rem', color: '#5b21b6', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span>➕</span> Order New Lab Test
                        </h5>
                        <form onSubmit={handleOrderLabTest}>
                          <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text)' }}>Select Test</label>
                            <select
                              value={selectedTest}
                              onChange={e => setSelectedTest(e.target.value)}
                              required
                              style={{ fontSize: '0.85rem', borderRadius: 8, background: '#ffffff' }}
                            >
                              <option value="">— choose from catalog —</option>
                              {labTests.map(t => (
                                <option key={t.id} value={t.id}>
                                  {t.name} (Rs {parseFloat(t.price).toFixed(2)})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="form-group" style={{ marginBottom: '1.1rem' }}>
                            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text)' }}>Instructions / Clinical Reason</label>
                            <textarea
                              value={testNotes}
                              onChange={e => setTestNotes(e.target.value)}
                              placeholder="e.g. Fasting 12 hours required before collection"
                              style={{ fontSize: '0.85rem', minHeight: 65, borderRadius: 8, background: '#ffffff' }}
                            />
                          </div>
                          <button
                            type="submit"
                            className="btn"
                            disabled={orderingTest}
                            style={{
                              borderRadius: 8,
                              background: '#7c3aed',
                              color: '#ffffff',
                              fontWeight: 600,
                              fontSize: '0.8rem',
                              padding: '0.45rem 1rem',
                              border: 'none',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.35rem'
                            }}
                          >
                            {orderingTest ? 'Ordering...' : '🧪 Confirm Lab Order'}
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              )}

            </div>
          )}

          {/* ── Footer Actions ── */}
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginTop: '2rem',
            paddingTop: '1.25rem',
            borderTop: '1px solid var(--border)'
          }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Hospital Management System • Clinical Consultation View
            </span>
            <button className="btn btn--ghost" onClick={onClose} style={{ borderRadius: 8 }}>
              Close Consultation Window
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
const overlay = {
  position: 'fixed', inset: 0,
  background: 'rgba(0,0,0,0.45)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  zIndex: 999, padding: '1rem',
};

export default function Appointments() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal,    setShowModal]    = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  function fetchData() {
    setLoading(true);
    const query = statusFilter ? `?status=${statusFilter}` : '';
    api.get(`/appointments/${query}`)
      .then(setAppointments)
      .catch(console.error)
      .finally(() => setLoading(false));
  }

  useEffect(fetchData, [statusFilter]);

  return (
    <div className="layout">
      <Sidebar />
      <div className="content">
        <Navbar title="Appointments" subtitle="View and manage appointments" />
        <main className="page-body">

          {/* Header row */}
          <div className="page-header">
            <h2>All Appointments</h2>
            <div className="btn-group">
              {/* Status filter */}
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                style={{ fontSize: '0.875rem', padding: '0.45rem 0.85rem', borderRadius: 8, border: '1.5px solid var(--border)' }}
              >
                <option value="">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>

              {/* Book button: only for PATIENT */}
              {user?.role === 'PATIENT' && (
                <button
                  id="book-appointment-btn"
                  className="btn btn--primary"
                  onClick={() => setShowModal(true)}
                >
                  + Book Appointment
                </button>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Date</th>
                  <th>Problem</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="table__empty"><div className="spinner" style={{ margin: 'auto' }} /></td></tr>
                ) : appointments.length === 0 ? (
                  <tr><td colSpan={7} className="table__empty">No appointments found.</td></tr>
                ) : appointments.map(appt => (
                  <tr key={appt.id}>
                    <td>{appt.id}</td>
                    <td><strong>{appt.patient_info?.user?.username || '—'}</strong></td>
                    <td>Dr. {appt.doctor_info?.user?.username || '—'}</td>
                    <td>{new Date(appt.date).toLocaleString()}</td>
                    <td>{appt.problem}</td>
                    <td>
                      {(user?.role === 'DOCTOR' || user?.role === 'ADMIN') ? (
                        <StatusSelect apptId={appt.id} current={appt.status} onUpdated={fetchData} />
                      ) : (
                        <Badge status={appt.status} />
                      )}
                    </td>
                    <td>
                      <button
                        className="btn btn--sm btn--outline"
                        onClick={() => setSelectedAppointment(appt)}
                      >
                        {user?.role === 'DOCTOR' ? 'Consult' : 'Details'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </main>
      </div>

      {/* Booking modal */}
      {showModal && (
        <BookModal
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); fetchData(); }}
        />
      )}

      {/* Appointment details / consultation modal */}
      {selectedAppointment && (
        <AppointmentDetailsModal
          appointment={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          user={user}
        />
      )}
    </div>
  );
}
