import React, { useState, useEffect } from 'react';
import API from '../api';
import { Bell, Plus, Trash2, Pill, Droplets, FlaskConical, Moon } from 'lucide-react';

const REMINDER_TYPES = [
  { value: 'medication', label: 'Medication', icon: '💊', color: '#54A0FF' },
  { value: 'water', label: 'Water', icon: '💧', color: '#00C896' },
  { value: 'test', label: 'Test / Check-up', icon: '🔬', color: '#A29BFE' },
  { value: 'sleep', label: 'Sleep', icon: '🌙', color: '#FF9F43' },
];

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Reminders() {
  const [reminders, setReminders] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '', time: '08:00', type: 'medication', days: [...DAYS]
  });

  useEffect(() => { fetchReminders(); }, []);

  const fetchReminders = async () => {
    try {
      const { data } = await API.get('/health/reminders');
      setReminders(data.reminders);
    } catch (e) { }
  };

  const save = async () => {
    if (!form.title || !form.time) return;
    setLoading(true);
    try {
      await API.post('/health/reminders', form);
      setShowForm(false);
      setForm({ title: '', time: '08:00', type: 'medication', days: [...DAYS] });
      fetchReminders();
    } catch (e) { } finally { setLoading(false); }
  };

  const del = async (id) => {
    await API.delete(`/health/reminders/${id}`);
    setReminders(prev => prev.filter(r => r.id !== id));
  };

  const toggleDay = (day) => {
    setForm(f => ({
      ...f,
      days: f.days.includes(day) ? f.days.filter(d => d !== day) : [...f.days, day]
    }));
  };

  const groupedByType = REMINDER_TYPES.reduce((acc, t) => {
    acc[t.value] = reminders.filter(r => r.type === t.value);
    return acc;
  }, {});

  return (
    <div style={{ padding: '28px 32px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Reminders</h1>
          <p className="page-subtitle">Never miss medications, water, or check-ups</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          <Plus size={18} /> Add Reminder
        </button>
      </div>

      {/* Add Form */}
      {showForm && (
        <div className="card" style={{ marginBottom: 24, animation: 'fadeInUp 0.3s ease', borderColor: 'rgba(0,200,150,0.3)' }}>
          <h3 style={{ marginBottom: 20, fontSize: '1rem', fontWeight: 600 }}>New Reminder</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div className="form-group">
              <label className="form-label">Title</label>
              <input className="form-input" placeholder="e.g. Metformin Morning Dose" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Time</label>
              <input className="form-input" type="time" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 16 }}>
            <label className="form-label">Type</label>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
              {REMINDER_TYPES.map(rt => (
                <button key={rt.value} onClick={() => setForm(f => ({ ...f, type: rt.value }))} style={{
                  padding: '8px 16px', borderRadius: 20, border: `1px solid ${form.type === rt.value ? rt.color : 'var(--border)'}`,
                  background: form.type === rt.value ? `${rt.color}22` : 'var(--bg-card2)',
                  color: form.type === rt.value ? rt.color : 'var(--text-muted)',
                  cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500, transition: 'all 0.2s'
                }}>{rt.icon} {rt.label}</button>
              ))}
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 20 }}>
            <label className="form-label">Repeat on Days</label>
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              {DAYS.map(d => (
                <button key={d} onClick={() => toggleDay(d)} style={{
                  width: 40, height: 40, borderRadius: '50%', border: `1px solid ${form.days.includes(d) ? 'var(--primary)' : 'var(--border)'}`,
                  background: form.days.includes(d) ? 'rgba(0,200,150,0.2)' : 'var(--bg-card2)',
                  color: form.days.includes(d) ? 'var(--primary)' : 'var(--text-muted)',
                  cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, transition: 'all 0.2s'
                }}>{d[0]}</button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn btn-primary" onClick={save} disabled={loading}>
              {loading ? 'Saving...' : 'Save Reminder'}
            </button>
            <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Reminders grouped by type */}
      {reminders.length === 0 && !showForm ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <Bell size={40} color="var(--text-dim)" style={{ margin: '0 auto 16px' }} />
          <p style={{ color: 'var(--text-muted)' }}>No reminders set yet</p>
          <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={() => setShowForm(true)}>
            <Plus size={16} /> Add First Reminder
          </button>
        </div>
      ) : (
        REMINDER_TYPES.map(rt => {
          const items = groupedByType[rt.value];
          if (!items?.length) return null;
          return (
            <div key={rt.value} style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 12, letterSpacing: '0.5px' }}>
                {rt.icon} {rt.label.toUpperCase()}
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {items.map(r => (
                  <div key={r.id} className="reminder-card">
                    <div className="reminder-icon" style={{ background: `${rt.color}22` }}>
                      {rt.icon}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{r.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 3 }}>
                        ⏰ {r.time} &nbsp;·&nbsp; {r.days?.join(', ')}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: '0.75rem', color: r.active ? 'var(--primary)' : 'var(--text-dim)', fontWeight: 600 }}>
                        {r.active ? 'Active' : 'Off'}
                      </span>
                      <button onClick={() => del(r.id)} style={{ background: 'rgba(255,107,107,0.1)', border: '1px solid rgba(255,107,107,0.2)', color: 'var(--emergency)', borderRadius: 8, padding: '6px', cursor: 'pointer' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })
      )}

      <style>{`@keyframes fadeInUp { from { opacity:0; transform:translateY(12px);} to { opacity:1; transform:none;} }`}</style>
    </div>
  );
}
