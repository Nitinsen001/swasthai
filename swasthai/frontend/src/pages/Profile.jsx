import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import API from '../api';
import { User, Users, Plus, Heart, Pill, Edit2, Save, X } from 'lucide-react';

const CONDITIONS_LIST = ['Diabetes', 'Hypertension', 'Asthma', 'Heart Disease', 'Thyroid', 'Anemia', 'PCOS', 'Arthritis', 'Kidney Disease', 'Cancer'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

export default function Profile() {
  const { user, logout } = useAuth();
  const [record, setRecord] = useState(null);
  const [editRecord, setEditRecord] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showAddFamily, setShowAddFamily] = useState(false);
  const [familyForm, setFamilyForm] = useState({ name: '', relation: '', age: '', conditions: [] });
  const [recordForm, setRecordForm] = useState({
    conditions: [], allergies: [], current_medications: [], past_surgeries: [], family_history: []
  });
  const [textInputs, setTextInputs] = useState({ allergy: '', surgery: '', familyHistory: '', condition: '' });
  const [medForm, setMedForm] = useState({ name: '', dose: '', frequency: '' });

  useEffect(() => { fetchRecord(); }, []);

  const fetchRecord = async () => {
    try {
      const { data } = await API.get('/health/record');
      if (data.record) {
        setRecord(data.record);
        setRecordForm({
          conditions: data.record.conditions || [],
          allergies: data.record.allergies || [],
          current_medications: data.record.current_medications || [],
          past_surgeries: data.record.past_surgeries || [],
          family_history: data.record.family_history || [],
        });
      }
    } catch (e) { }
  };

  const saveRecord = async () => {
    setLoading(true);
    try {
      await API.post('/health/record', { ...recordForm, user_id: user.id });
      setEditRecord(false);
      fetchRecord();
    } catch (e) { } finally { setLoading(false); }
  };

  const addFamilyMember = async () => {
    if (!familyForm.name || !familyForm.relation) return;
    await API.post('/health/family', { ...familyForm, age: Number(familyForm.age) });
    setShowAddFamily(false);
    setFamilyForm({ name: '', relation: '', age: '', conditions: [] });
  };

  const toggleCondition = (c) => {
    setRecordForm(f => ({
      ...f,
      conditions: f.conditions.includes(c) ? f.conditions.filter(x => x !== c) : [...f.conditions, c]
    }));
  };

  const addMedication = () => {
    if (!medForm.name) return;
    setRecordForm(f => ({ ...f, current_medications: [...f.current_medications, { ...medForm }] }));
    setMedForm({ name: '', dose: '', frequency: '' });
  };

  return (
    <div style={{ padding: '28px 32px' }}>
      {/* User card */}
      <div className="card" style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 20, background: 'linear-gradient(135deg, rgba(0,200,150,0.06), rgba(84,160,255,0.04))' }}>
        <div className="profile-avatar">{user?.name?.[0]}</div>
        <div style={{ flex: 1 }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: 4 }}>{user?.name}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{user?.email} · {user?.phone}</p>
          <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
            {[user?.age + ' yrs', user?.gender, user?.blood_group].filter(Boolean).map(tag => (
              <span key={tag} style={{ background: 'var(--bg-card2)', border: '1px solid var(--border)', borderRadius: 20, padding: '4px 12px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>{tag}</span>
            ))}
          </div>
        </div>
        <button onClick={logout} className="btn btn-secondary" style={{ padding: '8px 16px', fontSize: '0.82rem' }}>Logout</button>
      </div>

      {/* Health Record */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Heart size={18} color="var(--primary)" />
            <h3 style={{ fontWeight: 600 }}>Health Record</h3>
          </div>
          <button className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '0.82rem' }} onClick={() => setEditRecord(!editRecord)}>
            {editRecord ? <><X size={14} /> Cancel</> : <><Edit2 size={14} /> Edit</>}
          </button>
        </div>

        {editRecord ? (
          <div>
            {/* Conditions */}
            <div className="form-group">
              <label className="form-label">Known Conditions</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                {CONDITIONS_LIST.map(c => (
                  <button key={c} onClick={() => toggleCondition(c)} style={{
                    padding: '6px 14px', borderRadius: 20,
                    border: `1px solid ${recordForm.conditions.includes(c) ? 'var(--critical)' : 'var(--border)'}`,
                    background: recordForm.conditions.includes(c) ? 'rgba(255,159,67,0.15)' : 'var(--bg-card2)',
                    color: recordForm.conditions.includes(c) ? 'var(--critical)' : 'var(--text-muted)',
                    cursor: 'pointer', fontSize: '0.82rem', transition: 'all 0.2s'
                  }}>{c}</button>
                ))}
              </div>
            </div>

            {/* Allergies */}
            <div className="form-group">
              <label className="form-label">Allergies</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="form-input" placeholder="Add allergy (e.g. Penicillin)" value={textInputs.allergy} onChange={e => setTextInputs(t => ({ ...t, allergy: e.target.value }))} onKeyDown={e => { if (e.key === 'Enter' && textInputs.allergy) { setRecordForm(f => ({ ...f, allergies: [...f.allergies, textInputs.allergy] })); setTextInputs(t => ({ ...t, allergy: '' })); } }} />
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                {recordForm.allergies.map(a => (
                  <span key={a} style={{ background: 'rgba(255,107,107,0.12)', color: 'var(--emergency)', border: '1px solid rgba(255,107,107,0.25)', borderRadius: 100, padding: '3px 10px', fontSize: '0.78rem', cursor: 'pointer' }} onClick={() => setRecordForm(f => ({ ...f, allergies: f.allergies.filter(x => x !== a) }))}>
                    {a} ✕
                  </span>
                ))}
              </div>
            </div>

            {/* Medications */}
            <div className="form-group">
              <label className="form-label">Current Medications</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 100px 1fr auto', gap: 8 }}>
                <input className="form-input" placeholder="Medicine name" value={medForm.name} onChange={e => setMedForm(m => ({ ...m, name: e.target.value }))} />
                <input className="form-input" placeholder="Dose" value={medForm.dose} onChange={e => setMedForm(m => ({ ...m, dose: e.target.value }))} />
                <input className="form-input" placeholder="Frequency" value={medForm.frequency} onChange={e => setMedForm(m => ({ ...m, frequency: e.target.value }))} />
                <button className="btn btn-primary" style={{ padding: '0 16px' }} onClick={addMedication}><Plus size={16} /></button>
              </div>
              {recordForm.current_medications.map((m, i) => (
                <div key={i} style={{ marginTop: 8, padding: '8px 12px', background: 'var(--bg-card2)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                  <span><strong>{m.name}</strong> {m.dose} – {m.frequency}</span>
                  <button onClick={() => setRecordForm(f => ({ ...f, current_medications: f.current_medications.filter((_, j) => j !== i) }))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--emergency)' }}><X size={14} /></button>
                </div>
              ))}
            </div>

            <button className="btn btn-primary" onClick={saveRecord} disabled={loading}>
              <Save size={16} /> {loading ? 'Saving...' : 'Save Health Record'}
            </button>
          </div>
        ) : record ? (
          <div style={{ display: 'grid', gap: 16 }}>
            {record.conditions?.length > 0 && (
              <div>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>CONDITIONS</p>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {record.conditions.map(c => <span key={c} style={{ background: 'rgba(255,159,67,0.12)', color: 'var(--critical)', border: '1px solid rgba(255,159,67,0.3)', borderRadius: 100, padding: '4px 12px', fontSize: '0.8rem' }}>{c}</span>)}
                </div>
              </div>
            )}
            {record.current_medications?.length > 0 && (
              <div>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>MEDICATIONS</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {record.current_medications.map(m => (
                    <div key={m.name} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: 'var(--bg-card2)', borderRadius: 8 }}>
                      <Pill size={14} color="var(--accent-blue)" />
                      <span style={{ fontSize: '0.85rem' }}><strong>{m.name}</strong> {m.dose} – {m.frequency}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {record.allergies?.length > 0 && (
              <div>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>ALLERGIES</p>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {record.allergies.map(a => <span key={a} style={{ background: 'rgba(255,107,107,0.1)', color: 'var(--emergency)', border: '1px solid rgba(255,107,107,0.25)', borderRadius: 100, padding: '4px 12px', fontSize: '0.8rem' }}>{a}</span>)}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 32 }}>
            <p style={{ color: 'var(--text-muted)' }}>No health record yet</p>
            <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={() => setEditRecord(true)}>Add Health Record</button>
          </div>
        )}
      </div>

      {/* Family Profiles */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Users size={18} color="var(--accent-blue)" />
            <h3 style={{ fontWeight: 600 }}>Family Profiles</h3>
          </div>
          <button className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '0.82rem' }} onClick={() => setShowAddFamily(!showAddFamily)}>
            <Plus size={14} /> Add Member
          </button>
        </div>

        {showAddFamily && (
          <div style={{ padding: 16, background: 'var(--bg-card2)', borderRadius: 12, marginBottom: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 80px', gap: 12, marginBottom: 12 }}>
              <input className="form-input" placeholder="Name" value={familyForm.name} onChange={e => setFamilyForm(f => ({ ...f, name: e.target.value }))} />
              <input className="form-input" placeholder="Relation (Wife, Son...)" value={familyForm.relation} onChange={e => setFamilyForm(f => ({ ...f, relation: e.target.value }))} />
              <input className="form-input" type="number" placeholder="Age" value={familyForm.age} onChange={e => setFamilyForm(f => ({ ...f, age: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-primary" style={{ padding: '10px 20px' }} onClick={addFamilyMember}>Add</button>
              <button className="btn btn-secondary" style={{ padding: '10px 20px' }} onClick={() => setShowAddFamily(false)}>Cancel</button>
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14 }}>
          {(user?.family_members || []).map((m, i) => (
            <div key={i} style={{ padding: 16, background: 'var(--bg-card2)', borderRadius: 12, border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'linear-gradient(135deg, #54A0FF, #A29BFE)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700 }}>{m.name[0]}</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{m.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.relation} · {m.age} yrs</div>
                </div>
              </div>
              {m.conditions?.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {m.conditions.map(c => <span key={c} style={{ background: 'rgba(255,159,67,0.1)', color: 'var(--critical)', borderRadius: 100, padding: '2px 8px', fontSize: '0.72rem' }}>{c}</span>)}
                </div>
              )}
            </div>
          ))}
          {(!user?.family_members || user.family_members.length === 0) && !showAddFamily && (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', gridColumn: '1/-1', fontSize: '0.88rem' }}>
              No family members added yet
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
