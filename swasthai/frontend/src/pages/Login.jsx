import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Heart, Eye, EyeOff, Loader2 } from 'lucide-react';

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '', email: '', password: '', phone: '',
    age: '', gender: 'Male', blood_group: 'O+'
  });

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (isLogin) {
        await login(form.email, form.password);
      } else {
        await signup({ ...form, age: Number(form.age) });
      }
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card animate-fadeInUp">
        <div className="auth-logo">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 8 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: 'linear-gradient(135deg, #00C896, #54A0FF)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Heart size={22} color="#fff" fill="#fff" />
            </div>
            <h1>SwasthAI</h1>
          </div>
          <p>Personalized Agentic Healthcare Assistant</p>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-dim)', marginTop: 4 }}>
            आपका स्वास्थ्य, हमारी प्राथमिकता
          </p>
        </div>

        {/* Demo credentials */}
        <div className="alert alert-success" style={{ marginBottom: 20, fontSize: '0.8rem' }}>
          🔑 Demo: <strong>ramesh@demo.com</strong> / <strong>demo123</strong>
        </div>

        {/* Tabs */}
        <div className="tabs" style={{ marginBottom: 24, width: '100%' }}>
          <button className={`tab ${isLogin ? 'active' : ''}`} style={{ flex: 1 }} onClick={() => { setIsLogin(true); setError(''); }}>Login</button>
          <button className={`tab ${!isLogin ? 'active' : ''}`} style={{ flex: 1 }} onClick={() => { setIsLogin(false); setError(''); }}>Sign Up</button>
        </div>

        {error && (
          <div className="alert alert-error">{error}</div>
        )}

        <form onSubmit={submit}>
          {!isLogin && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" name="name" placeholder="Ramesh Kumar" value={form.name} onChange={handle} required />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input className="form-input" type="email" name="email" placeholder="you@example.com" value={form.email} onChange={handle} required />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                className="form-input"
                type={showPwd ? 'text' : 'password'}
                name="password"
                placeholder="••••••••"
                value={form.password}
                onChange={handle}
                required
                style={{ paddingRight: 44 }}
              />
              <button type="button" onClick={() => setShowPwd(!showPwd)} style={{
                position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)'
              }}>
                {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {!isLogin && (
            <>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" name="phone" placeholder="+91-9876543210" value={form.phone} onChange={handle} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Age</label>
                  <input className="form-input" type="number" name="age" placeholder="25" min={1} max={120} value={form.age} onChange={handle} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-input" name="gender" value={form.gender} onChange={handle}>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Blood Group</label>
                  <select className="form-input" name="blood_group" value={form.blood_group} onChange={handle}>
                    {['A+','A-','B+','B-','O+','O-','AB+','AB-'].map(bg => <option key={bg}>{bg}</option>)}
                  </select>
                </div>
              </div>
            </>
          )}

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
            {loading ? <Loader2 size={20} className="spin" style={{ animation: 'spin 1s linear infinite' }} /> : null}
            {loading ? 'Please wait...' : (isLogin ? 'Login to SwasthAI' : 'Create Account')}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 20 }}>
          ⚠️ SwasthAI provides guidance only. Always consult a qualified doctor.
        </p>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
