import React, { useState, useRef } from 'react';
import API from '../api';
import { Upload, FileText, Trash2, Eye, CheckCircle, Loader2 } from 'lucide-react';

const reportTypes = [
  { value: 'lab_report', label: '🔬 Lab Report' },
  { value: 'prescription', label: '💊 Prescription' },
  { value: 'scan', label: '🩻 Scan / X-Ray' },
];

function ReportCard({ report, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const ext = report.extracted_data || {};

  return (
    <div className="card" style={{ marginBottom: 14, animation: 'fadeInUp 0.3s ease' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(84,160,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <FileText size={22} color="var(--accent-blue)" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{report.filename}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
            {report.report_type?.replace('_', ' ').toUpperCase()} · {new Date(report.uploaded_at).toLocaleDateString()}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => setExpanded(!expanded)} className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '0.8rem' }}>
            <Eye size={14} /> View
          </button>
          <button onClick={() => onDelete(report.id)} className="btn" style={{ padding: '8px', background: 'rgba(255,107,107,0.1)', color: 'var(--emergency)', border: '1px solid rgba(255,107,107,0.25)' }}>
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {expanded && (
        <div style={{ marginTop: 16, padding: 16, background: 'var(--bg-card2)', borderRadius: 10 }}>
          {ext.diseases?.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 6, fontWeight: 600 }}>DETECTED CONDITIONS</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {ext.diseases.map(d => <span key={d} style={{ background: 'rgba(255,159,67,0.15)', color: 'var(--critical)', border: '1px solid rgba(255,159,67,0.3)', borderRadius: 100, padding: '3px 10px', fontSize: '0.78rem' }}>{d}</span>)}
              </div>
            </div>
          )}
          {ext.medicines?.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 6, fontWeight: 600 }}>MEDICINES FOUND</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {ext.medicines.map(m => <span key={m} style={{ background: 'rgba(84,160,255,0.12)', color: 'var(--accent-blue)', border: '1px solid rgba(84,160,255,0.25)', borderRadius: 100, padding: '3px 10px', fontSize: '0.78rem' }}>{m}</span>)}
              </div>
            </div>
          )}
          {ext.test_values && Object.keys(ext.test_values).length > 0 && (
            <div>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 6, fontWeight: 600 }}>TEST VALUES</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8 }}>
                {Object.entries(ext.test_values).map(([k, v]) => (
                  <div key={k} style={{ background: 'var(--bg-card)', borderRadius: 8, padding: '8px 12px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{k}</div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--primary)' }}>{v}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {ext.note && <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 8 }}>ℹ️ {ext.note}</p>}
        </div>
      )}
    </div>
  );
}

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [reportType, setReportType] = useState('lab_report');
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef();

  React.useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/reports/');
      setReports(data.reports);
    } catch (e) { } finally { setLoading(false); }
  };

  const uploadFile = async (file) => {
    if (!file) return;
    setUploadLoading(true);
    setError('');
    setSuccess('');

    const form = new FormData();
    form.append('file', file);
    form.append('report_type', reportType);

    try {
      const { data } = await API.post('/reports/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setSuccess(`✅ Report uploaded! Extracted ${Object.keys(data.extracted_data || {}).length} data fields.`);
      fetchReports();
    } catch (e) {
      setError(e.response?.data?.detail || 'Upload failed. Try PDF, JPG, or PNG files.');
    } finally {
      setUploadLoading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    uploadFile(e.dataTransfer.files[0]);
  };

  const deleteReport = async (id) => {
    if (!confirm('Delete this report?')) return;
    await API.delete(`/reports/${id}`);
    setReports(prev => prev.filter(r => r.id !== id));
  };

  return (
    <div style={{ padding: '28px 32px' }}>
      <div className="page-header" style={{ padding: 0, marginBottom: 24 }}>
        <h1 className="page-title">My Reports</h1>
        <p className="page-subtitle">Upload prescriptions, lab reports, and scans for AI analysis</p>
      </div>

      {/* Upload Zone */}
      <div className="card" style={{ marginBottom: 28 }}>
        <div style={{ marginBottom: 16 }}>
          <label className="form-label">Report Type</label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
            {reportTypes.map(rt => (
              <button key={rt.value} onClick={() => setReportType(rt.value)} style={{
                padding: '8px 16px', borderRadius: 20, border: `1px solid ${reportType === rt.value ? 'var(--primary)' : 'var(--border)'}`,
                background: reportType === rt.value ? 'rgba(0,200,150,0.12)' : 'var(--bg-card2)',
                color: reportType === rt.value ? 'var(--primary)' : 'var(--text-muted)',
                cursor: 'pointer', fontWeight: 500, fontSize: '0.85rem', transition: 'all 0.2s'
              }}>{rt.label}</button>
            ))}
          </div>
        </div>

        <div
          className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
        >
          <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" style={{ display: 'none' }} onChange={e => uploadFile(e.target.files[0])} />
          {uploadLoading ? (
            <div>
              <Loader2 size={36} color="var(--primary)" style={{ margin: '0 auto 12px', animation: 'spin 1s linear infinite' }} />
              <p style={{ color: 'var(--text-muted)' }}>Processing & extracting data...</p>
            </div>
          ) : (
            <div>
              <Upload size={36} color="var(--text-dim)" style={{ margin: '0 auto 12px' }} />
              <p style={{ fontWeight: 600, marginBottom: 6 }}>Drag & drop or click to upload</p>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Supports PDF, JPG, PNG · Max 10MB</p>
            </div>
          )}
        </div>

        {success && <div className="alert alert-success" style={{ marginTop: 14 }}><CheckCircle size={16} /> {success}</div>}
        {error && <div className="alert alert-error" style={{ marginTop: 14 }}>{error}</div>}
      </div>

      {/* Reports List */}
      <h2 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 14 }}>UPLOADED REPORTS ({reports.length})</h2>
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Loading reports...</div>
      ) : reports.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <FileText size={40} color="var(--text-dim)" style={{ margin: '0 auto 16px' }} />
          <p style={{ color: 'var(--text-muted)' }}>No reports uploaded yet</p>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-dim)', marginTop: 6 }}>Upload your prescriptions and reports to help SwasthAI give better personalized advice</p>
        </div>
      ) : (
        reports.map(r => <ReportCard key={r.id} report={r} onDelete={deleteReport} />)
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } } @keyframes fadeInUp { from { opacity:0; transform:translateY(12px);} to { opacity:1; transform:none;} }`}</style>
    </div>
  );
}
