import { useState, useEffect } from 'react';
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

// ── Add Medicine Modal ─────────────────────────────────────────────────────────
function AddMedicineModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', manufacturer: '', price: '', stock: '', expiry_date: '' });
  const [error, setError]   = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/pharmacy/medicines/', form);
      onSaved();
    } catch (err) {
      const d = err.data;
      setError(d ? Object.values(d).flat().join(' | ') : 'Could not add medicine.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={overlay}>
      <div className="form-card" style={{ maxWidth: 480, width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <h3 style={{ fontSize: '1rem' }}>Add Medicine</h3>
          <button className="btn btn--ghost btn--sm" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert--error" style={{ marginBottom: '1rem' }}>{error}</div>}
        <form onSubmit={handleSubmit}>
          {[
            ['name',          'Name',            'text'],
            ['manufacturer',  'Manufacturer',    'text'],
            ['price',         'Price (PKR)',      'number'],
            ['stock',         'Stock (units)',    'number'],
            ['expiry_date',   'Expiry Date',      'date'],
          ].map(([field, label, type]) => (
            <div className="form-group" key={field}>
              <label>{label}</label>
              <input type={type} value={form[field]} onChange={e => setForm({ ...form, [field]: e.target.value })} required />
            </div>
          ))}
          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Saving…' : 'Add Medicine'}</button>
            <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Record Sale Modal ──────────────────────────────────────────────────────────
function SaleModal({ medicines, onClose, onSaved }) {
  const [prescriptions, setPrescriptions] = useState([]);
  const [form, setForm]   = useState({ prescription: '', medicine: '', quantity: 1 });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/medical/prescriptions/').then(d => setPrescriptions(Array.isArray(d) ? d : d.results || []));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.prescription) {
      setError('Please select a valid prescription.');
      return;
    }
    setSaving(true);
    try {
      await api.post('/pharmacy/sales/', form);
      onSaved();
    } catch (err) {
      const d = err.data;
      setError(d ? Object.values(d).flat().join(' | ') : 'Could not record sale.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={overlay}>
      <div className="form-card" style={{ maxWidth: 460, width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <h3 style={{ fontSize: '1rem' }}>Record Sale</h3>
          <button className="btn btn--ghost btn--sm" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert--error" style={{ marginBottom: '1rem' }}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Prescription</label>
            <Autocomplete
              options={prescriptions}
              placeholder="Search by ID, Appt ID, Patient, Medications..."
              value={form.prescription}
              onChange={val => setForm({ ...form, prescription: val })}
              getDisplayValue={p => `Prescription #${p.id} (Appt #${p.appointment_info?.id || p.appointment}) — Patient: ${p.appointment_info?.patient_info?.user?.username || '—'}`}
              getSearchStrings={p => [
                String(p.id),
                String(p.appointment_info?.id || p.appointment),
                p.appointment_info?.patient_info?.user?.username,
                p.medications
              ]}
            />
          </div>
          <div className="form-group">
            <label>Medicine</label>
            <select value={form.medicine} onChange={e => setForm({ ...form, medicine: e.target.value })} required>
              <option value="">— choose —</option>
              {medicines.map(m => (
                <option key={m.id} value={m.id}>{m.name} — Stock: {m.stock}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Quantity</label>
            <input type="number" min="1" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} required />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Recording…' : 'Record Sale'}</button>
            <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function Pharmacy() {
  const { user }    = useAuth();
  const [medicines, setMedicines] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [modal,     setModal]     = useState(null); // 'add' | 'sale' | null

  function fetchMedicines() {
    setLoading(true);
    api.get('/pharmacy/medicines/')
      .then(data => setMedicines(Array.isArray(data) ? data : data.results || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }

  useEffect(fetchMedicines, []);

  const canManage = user?.role === 'ADMIN' || user?.role === 'DOCTOR';

  return (
    <div className="layout">
      <Sidebar />
      <div className="content">
        <Navbar title="Pharmacy" subtitle="Medicine inventory & sales" />
        <main className="page-body">

          <div className="page-header">
            <h2>Medicine Inventory</h2>
            <div className="btn-group">
              {canManage && (
                <button id="add-medicine-btn" className="btn btn--primary" onClick={() => setModal('add')}>+ Add Medicine</button>
              )}
              <button id="record-sale-btn" className="btn btn--outline" onClick={() => setModal('sale')}>Record Sale</button>
            </div>
          </div>

          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Manufacturer</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Expiry</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="table__empty"><div className="spinner" style={{ margin: 'auto' }} /></td></tr>
                ) : medicines.length === 0 ? (
                  <tr><td colSpan={7} className="table__empty">No medicines found.</td></tr>
                ) : medicines.map(m => (
                  <tr key={m.id}>
                    <td>{m.id}</td>
                    <td><strong>{m.name}</strong></td>
                    <td>{m.manufacturer}</td>
                    <td>PKR {Number(m.price).toLocaleString()}</td>
                    <td>{m.stock}</td>
                    <td>{m.expiry_date}</td>
                    <td>
                      {m.is_expired
                        ? <span className="badge badge--cancelled">Expired</span>
                        : m.is_low_stock
                          ? <span className="badge badge--low">Low Stock</span>
                          : <span className="badge badge--completed">OK</span>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </main>
      </div>

      {modal === 'add' && (
        <AddMedicineModal onClose={() => setModal(null)} onSaved={() => { setModal(null); fetchMedicines(); }} />
      )}
      {modal === 'sale' && (
        <SaleModal medicines={medicines} onClose={() => setModal(null)} onSaved={() => { setModal(null); fetchMedicines(); }} />
      )}
    </div>
  );
}
