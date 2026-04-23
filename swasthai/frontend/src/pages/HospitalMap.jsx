import React, { useState, useEffect } from 'react';
import API from '../api';
import { MapPin, Phone, AlertTriangle } from 'lucide-react';

export default function HospitalMap() {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get('/health/hospitals').then(({ data }) => {
      setHospitals(data.hospitals);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div style={{ padding: '28px 32px' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 className="page-title">Nearby Hospitals</h1>
        <p className="page-subtitle">Emergency-ready facilities near you</p>
      </div>

      <div className="alert alert-warning" style={{ marginBottom: 20 }}>
        <AlertTriangle size={16} /> Mock data shown. In production, connect Google Maps API with GPS location.
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Finding hospitals...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {hospitals.map((h, i) => (
            <div key={i} className="hospital-card">
              <div style={{
                width: 48, height: 48, borderRadius: 14, flexShrink: 0,
                background: h.emergency ? 'rgba(255,107,107,0.15)' : 'rgba(84,160,255,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1.4rem'
              }}>
                {h.emergency ? '🏥' : '🏨'}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{h.name}</div>
                <div style={{ display: 'flex', gap: 16, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <span><MapPin size={12} style={{ display: 'inline', marginRight: 3 }} />{h.distance}</span>
                  <span><Phone size={12} style={{ display: 'inline', marginRight: 3 }} />{h.phone}</span>
                  {h.emergency && <span style={{ color: 'var(--emergency)', fontWeight: 600 }}>24/7 Emergency</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <a href={`tel:${h.phone}`} className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '0.8rem', textDecoration: 'none' }}>
                  <Phone size={14} /> Call
                </a>
                {h.emergency && (
                  <a href={`https://maps.google.com/?q=${h.lat},${h.lng}`} target="_blank" rel="noreferrer" className="btn btn-danger" style={{ padding: '8px 14px', fontSize: '0.8rem', textDecoration: 'none' }}>
                    Navigate
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
