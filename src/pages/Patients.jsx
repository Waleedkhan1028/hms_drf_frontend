/**
 * Patients.jsx
 *
 * Visible to DOCTOR and ADMIN only.
 * Shows a list of all patients with their profile details.
 */

import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import Navbar  from '../components/Navbar';
import api     from '../api';

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    api.get('/patients/')
      .then(data => setPatients(Array.isArray(data) ? data : data.results || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="layout">
      <Sidebar />
      <div className="content">
        <Navbar title="Patients" subtitle="All registered patients" />
        <main className="page-body">

          <div className="page-header">
            <h2>Patient List</h2>
          </div>

          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Gender</th>
                  <th>Age</th>
                  <th>Contact</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} className="table__empty"><div className="spinner" style={{ margin: 'auto' }} /></td></tr>
                ) : patients.length === 0 ? (
                  <tr><td colSpan={6} className="table__empty">No patients found.</td></tr>
                ) : patients.map(p => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <div className="avatar" style={{ width: 30, height: 30, fontSize: '0.8rem' }}>
                          {p.user?.username?.[0]?.toUpperCase() || 'P'}
                        </div>
                        <strong>{p.user?.username}</strong>
                      </div>
                    </td>
                    <td>{p.user?.email || '—'}</td>
                    <td>{p.gender || '—'}</td>
                    <td>{p.age ?? '—'}</td>
                    <td>{p.contact || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </main>
      </div>
    </div>
  );
}
