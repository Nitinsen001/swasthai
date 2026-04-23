import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import API from '../api';
import {
  MessageCircle, FileText, Bell, Users, Heart, Activity,
  AlertTriangle, ChevronRight, Clock, Pill, Droplets
} from 'lucide-react';

const quickActions = [
  { label: 'Ask SwasthAI', sublabel: 'Voice or text', icon: MessageCircle, color: '#00C896', path: '/chat' },
  { label: 'My Reports', sublabel: 'Upload & view', icon: FileText, color: '#54A0FF', path: '/reports' },
  { label: 'Reminders', sublabel: 'Medications & more', icon: Bell, color: '#FF9F43', path: '/reminders' },
  { label: 'Family', sublabel: 'Manage profiles', icon: Users, color: '#A29BFE', path: '/profile' },
];

const severityConfig = {
  normal: { color: 'var(--normal)', label: 'Normal', icon: '✅' },
  critical: { color: 'var(--critical)', label: 'Critical', icon: '⚠️' },
  emergency: { color: 'var(--emergency)', label: 'Emergency', icon: '🚨' },
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [record, setRecord] = useState(null);
  const [recentChats, setRecentChats] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [recRes, chatRes, remRes] = await Promise.all([
          API.get('/health/record'),
          API.get('/chat/history?limit=5'),
          API.get('/health/reminders')
        ]);
        setRecord(recRes.data.record);
        setRecentChats(chatRes.data.history);
        setReminders(remRes.data.reminders.filter(r => r.active).slice(0, 3));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const firstName = user?.name?.split(' ')[0] || 'User';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  return (
    <div style={{ padding: '28px 32px', animation: 'fadeInUp 0.4s ease' }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
          <div className="profile-avatar" style={{ width: 52, height: 52, fontSize: '1.4rem' }}>
            {firstName[0]}
          </div>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>{greeting}, {firstName} 👋</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              {user?.blood_group} · {user?.age} yrs · {user?.gender}
            </p>
          </div>
        </div>
      </div>

      {/* Health summary */}
      {record && (
        <div className="card" style={{ marginBottom: 24, background: 'linear-gradient(135deg, rgba(0,200,150,0.08), rgba(84,160,255,0.06))', borderColor: 'rgba(0,200,150,0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <Heart size={18} color="var(--primary)" />
            <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Health Overview</h3>
          </div>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            {record.conditions?.length > 0 && (
              <div>
                <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 4 }}>CONDITIONS</p>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {record.conditions.map(c => (
                    <span key={c} style={{ background: 'rgba(255,159,67,0.15)', color: 'var(--critical)', border: '1px solid rgba(255,159,67,0.3)', borderRadius: 100, padding: '3px 10px', fontSize: '0.78rem' }}>{c}</span>
                  ))}
                </div>
              </div>
            )}
            {record.current_medications?.length > 0 && (
              <div>
                <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 4 }}>MEDICATIONS</p>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {record.current_medications.slice(0, 3).map(m => (
                    <span key={m.name} style={{ background: 'rgba(84,160,255,0.12)', color: 'var(--accent-blue)', border: '1px solid rgba(84,160,255,0.25)', borderRadius: 100, padding: '3px 10px', fontSize: '0.78rem' }}>{m.name}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 14, color: 'var(--text-muted)', letterSpacing: '0.5px' }}>QUICK ACTIONS</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 28 }}>
        {quickActions.map(({ label, sublabel, icon: Icon, color, path }) => (
          <button
            key={label}
            onClick={() => navigate(path)}
            className="card"
            style={{ border: 'none', cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: 14 }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.borderColor = color; }}
            onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.borderColor = 'var(--border)'; }}
          >
            <div style={{ width: 48, height: 48, borderRadius: 14, background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Icon size={22} color={color} />
            </div>
            <div>
              <div style={{ fontWeight: 600, marginBottom: 2 }}>{label}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{sublabel}</div>
            </div>
            <ChevronRight size={16} color="var(--text-dim)" style={{ marginLeft: 'auto' }} />
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Recent Conversations */}
        <div>
          <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 14, color: 'var(--text-muted)' }}>RECENT CONSULTATIONS</h2>
          {loading ? (
            <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>Loading...</div>
          ) : recentChats.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 32 }}>
              <MessageCircle size={32} color="var(--text-dim)" style={{ margin: '0 auto 12px' }} />
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No consultations yet</p>
              <button className="btn btn-primary" style={{ marginTop: 14, padding: '10px 20px' }} onClick={() => navigate('/chat')}>Start Chatting</button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recentChats.map((chat, i) => {
                const sev = severityConfig[chat.severity] || severityConfig.normal;
                return (
                  <div key={i} className="card-sm" style={{ cursor: 'pointer' }} onClick={() => navigate('/chat')}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        <Clock size={12} style={{ display: 'inline', marginRight: 4 }} />
                        {new Date(chat.timestamp).toLocaleDateString()}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: sev.color }}>{sev.icon} {sev.label}</span>
                    </div>
                    <p style={{ fontSize: '0.85rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{chat.message}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Today's Reminders */}
        <div>
          <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 14, color: 'var(--text-muted)' }}>TODAY'S REMINDERS</h2>
          {reminders.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 32 }}>
              <Bell size={32} color="var(--text-dim)" style={{ margin: '0 auto 12px' }} />
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No reminders set</p>
              <button className="btn btn-secondary" style={{ marginTop: 14, padding: '10px 20px' }} onClick={() => navigate('/reminders')}>Add Reminder</button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {reminders.map((r, i) => {
                const icons = { medication: '💊', water: '💧', test: '🔬' };
                const colors = { medication: '#54A0FF', water: '#00C896', test: '#A29BFE' };
                return (
                  <div key={i} className="reminder-card">
                    <div className="reminder-icon" style={{ background: `${colors[r.type] || '#54A0FF'}22` }}>
                      {icons[r.type] || '🔔'}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500, fontSize: '0.88rem' }}>{r.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        <Clock size={11} style={{ display: 'inline', marginRight: 4 }} />{r.time}
                      </div>
                    </div>
                  </div>
                );
              })}
              <button className="btn btn-secondary" style={{ marginTop: 4, padding: '10px' }} onClick={() => navigate('/reminders')}>
                View All Reminders
              </button>
            </div>
          )}
        </div>
      </div>

      <style>{`@keyframes fadeInUp { from { opacity:0; transform: translateY(16px); } to { opacity:1; transform: translateY(0); } }`}</style>
    </div>
  );
}
