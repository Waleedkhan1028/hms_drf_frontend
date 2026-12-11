/**
 * Chat.jsx
 *
 * Two-panel chat UI:
 *  Left  — list of ChatRooms the user belongs to
 *  Right — messages in the selected room + message input
 *
 * Uses HTTP polling every 3 seconds to fetch new messages.
 * DOCTOR: can create a chat room with a patient.
 */

import { useState, useEffect, useRef } from 'react';
import Sidebar from '../components/Sidebar';
import Navbar  from '../components/Navbar';
import api     from '../api';
import { useAuth } from '../context/AuthContext';

const overlay = {
  position: 'fixed', inset: 0,
  background: 'rgba(0,0,0,0.45)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  zIndex: 999, padding: '1rem',
};

// ── New Room Modal (DOCTOR only) ───────────────────────────────────────────────
function NewRoomModal({ onClose, onCreated }) {
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState('');
  const [error, setError]   = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/patients/').then(d => setPatients(Array.isArray(d) ? d : d.results || []));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const room = await api.post('/chat/rooms/', { doctor: user.id, patient: patientId });
      onCreated(room);
    } catch (err) {
      setError('Could not create chat room.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={overlay}>
      <div className="form-card" style={{ maxWidth: 420, width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <h3 style={{ fontSize: '1rem' }}>Start Chat with Patient</h3>
          <button className="btn btn--ghost btn--sm" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert--error" style={{ marginBottom: '1rem' }}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Select Patient</label>
            <select value={patientId} onChange={e => setPatientId(e.target.value)} required>
              <option value="">— choose —</option>
              {patients.map(p => (
                <option key={p.id} value={p.user?.id}>{p.user?.username}</option>
              ))}
            </select>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Creating…' : 'Start Chat'}</button>
            <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function Chat() {
  const { user } = useAuth();

  const [rooms,      setRooms]      = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [messages,   setMessages]   = useState([]);
  const [input,      setInput]      = useState('');
  const [showModal,  setShowModal]  = useState(false);
  const [sending,    setSending]    = useState(false);
  const messagesEndRef = useRef(null);
  const wsRef = useRef(null);

  // Fetch room list on mount
  useEffect(() => {
    api.get('/chat/rooms/').then(d => setRooms(Array.isArray(d) ? d : d.results || []));
  }, []);

  // Fetch historical messages and manage real-time WebSocket connection
  useEffect(() => {
    if (!activeRoom) return;

    // 1. Fetch initial message history
    api.get(`/chat/messages/?room=${activeRoom.id}`)
      .then(d => setMessages(Array.isArray(d) ? d : d.results || []));

    // 2. Open WebSocket connection
    const token = localStorage.getItem('access');
    const wsUrl = `ws://127.0.0.1:8000/ws/chat/${activeRoom.id}/?token=${token || ''}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setMessages(prev => {
          // Prevent duplicates
          if (prev.some(m => m.id === data.id)) return prev;
          return [...prev, data];
        });
      } catch (err) {
        console.error('Error parsing WebSocket message:', err);
      }
    };

    ws.onerror = (err) => {
      console.error('WebSocket error:', err);
    };

    ws.onclose = () => {
      console.log('WebSocket connection closed');
    };

    // Cleanup connection when switching rooms or unmounting
    return () => {
      if (ws) {
        ws.close();
      }
    };
  }, [activeRoom]);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(e) {
    e.preventDefault();
    if (!input.trim() || !activeRoom) return;

    const messageContent = input.trim();
    setInput('');

    // Try sending via WebSocket first for real-time delivery
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ message: messageContent }));
    } else {
      // Fallback to traditional HTTP POST if WebSocket isn't ready/connected
      setSending(true);
      try {
        await api.post('/chat/messages/', { room: activeRoom.id, text: messageContent });
        // Fetch to ensure sync
        const d = await api.get(`/chat/messages/?room=${activeRoom.id}`);
        setMessages(Array.isArray(d) ? d : d.results || []);
      } catch (err) {
        console.error('WebSocket fallback failed:', err);
      } finally {
        setSending(false);
      }
    }
  }

  function handleRoomCreated(room) {
    setRooms(prev => [room, ...prev.filter(r => r.id !== room.id)]);
    setActiveRoom(room);
    setShowModal(false);
  }

  // Room display name from the other person's perspective
  function roomLabel(room) {
    if (user?.role === 'PATIENT') return `Dr. ${room.doctor_name || '?'}`;
    return room.patient_name || '?';
  }

  return (
    <div className="layout">
      <Sidebar />
      <div className="content">
        <Navbar title="Chat" subtitle="Real-time messaging" />
        <main className="page-body">
          <div className="chat-layout">

            {/* Left panel — room list */}
            <div className="card chat-sidebar" style={{ padding: 0 }}>
              <div style={{ padding: '0.85rem 1rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Conversations</span>
                {user?.role === 'DOCTOR' && (
                  <button className="btn btn--primary btn--sm" onClick={() => setShowModal(true)}>+ New</button>
                )}
              </div>

              {rooms.length === 0 ? (
                <p style={{ padding: '1.5rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>No chats yet.</p>
              ) : rooms.map(room => (
                <div
                  key={room.id}
                  className={`chat-room-item${activeRoom?.id === room.id ? ' active' : ''}`}
                  onClick={() => setActiveRoom(room)}
                >
                  <div className="avatar avatar--green" style={{ width: 34, height: 34, fontSize: '0.85rem' }}>
                    {roomLabel(room)[0]?.toUpperCase()}
                  </div>
                  <div>
                    <div className="chat-room-name">{roomLabel(room)}</div>
                    <div className="chat-room-sub">
                      {user?.role === 'PATIENT' ? 'Doctor' : 'Patient'}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Right panel — messages */}
            <div className="chat-window">
              {!activeRoom ? (
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Select a conversation to start chatting
                </div>
              ) : (
                <>
                  <div className="chat-header">
                    💬 {roomLabel(activeRoom)}
                  </div>

                  <div className="chat-messages">
                    {messages.length === 0 && (
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', marginTop: '2rem' }}>
                        No messages yet. Say hello!
                      </p>
                    )}
                    {messages.map(msg => {
                      const isMine = msg.sender === user?.username;
                      return (
                        <div key={msg.id} className={`chat-msg ${isMine ? 'chat-msg--mine' : 'chat-msg--theirs'}`}>
                          <div className="chat-bubble">{msg.text}</div>
                          <div className="chat-meta">{msg.sender} · {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  <form className="chat-input-row" onSubmit={sendMessage}>
                    <input
                      type="text"
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      placeholder="Type a message…"
                      disabled={sending}
                    />
                    <button type="submit" className="btn btn--primary btn--sm" disabled={sending || !input.trim()}>
                      Send
                    </button>
                  </form>
                </>
              )}
            </div>

          </div>
        </main>
      </div>

      {showModal && (
        <NewRoomModal onClose={() => setShowModal(false)} onCreated={handleRoomCreated} />
      )}
    </div>
  );
}
