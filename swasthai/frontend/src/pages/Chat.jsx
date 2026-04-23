import React, { useState, useEffect, useRef } from 'react';
import API from '../api';
import { Mic, MicOff, Send, AlertTriangle, CheckCircle, Zap, Home, Languages } from 'lucide-react';
import EmergencyButton from '../components/EmergencyButton';

const WELCOME = {
  role: 'assistant',
  content: '🙏 Namaste! I am SwasthAI, your personal health assistant.\n\nYou can ask me about your symptoms in Hindi or English. I will analyze your medical history and provide safe, personalized guidance.\n\n**How can I help you today?**',
  severity: 'normal',
  isWelcome: true,
};

const SeverityBadge = ({ severity }) => {
  const config = {
    normal: { icon: CheckCircle, color: 'var(--normal)', label: 'Normal', bg: 'rgba(0,200,150,0.12)' },
    critical: { icon: AlertTriangle, color: 'var(--critical)', label: 'Critical', bg: 'rgba(255,159,67,0.12)' },
    emergency: { icon: Zap, color: 'var(--emergency)', label: 'Emergency', bg: 'rgba(255,107,107,0.12)' },
  }[severity] || { icon: CheckCircle, color: 'var(--normal)', label: 'Normal', bg: 'rgba(0,200,150,0.12)' };

  const Icon = config.icon;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 100, background: config.bg, color: config.color, fontSize: '0.75rem', fontWeight: 600, border: `1px solid ${config.color}44` }}>
      <Icon size={11} /> {config.label}
    </span>
  );
};

const AIMessage = ({ msg }) => {
  const severityClass = msg.severity === 'emergency' ? 'emergency' : msg.severity === 'critical' ? 'critical' : '';

  return (
    <div className={`message-bubble message-ai ${severityClass}`} style={{ animation: 'fadeInUp 0.3s ease' }}>
      {msg.severity && !msg.isWelcome && (
        <div style={{ marginBottom: 10 }}>
          <SeverityBadge severity={msg.severity} />
        </div>
      )}

      <div style={{ lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{msg.content}</div>

      {msg.advice?.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>📋 Advice</p>
          <ul style={{ paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {msg.advice.map((a, i) => <li key={i} style={{ fontSize: '0.88rem' }}>{a}</li>)}
          </ul>
        </div>
      )}

      {msg.home_remedies?.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>🌿 Home Remedies</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {msg.home_remedies.map((r, i) => <span key={i} className="remedy-tag">{r}</span>)}
          </div>
        </div>
      )}

      {msg.warnings?.length > 0 && (
        <div style={{ marginTop: 14, padding: '10px 14px', background: 'rgba(255,159,67,0.1)', borderRadius: 8, border: '1px solid rgba(255,159,67,0.25)' }}>
          {msg.warnings.map((w, i) => (
            <p key={i} style={{ fontSize: '0.85rem', color: 'var(--critical)' }}>⚠️ {w}</p>
          ))}
        </div>
      )}

      {msg.emergency_action && (
        <div style={{ marginTop: 14, padding: '12px 16px', background: 'rgba(255,107,107,0.12)', borderRadius: 8, border: '1px solid rgba(255,107,107,0.3)' }}>
          <p style={{ fontSize: '0.9rem', color: 'var(--emergency)', fontWeight: 700 }}>🚨 {msg.emergency_action}</p>
          <a href="tel:108" style={{ display: 'inline-block', marginTop: 8, padding: '8px 20px', background: 'var(--emergency)', color: '#fff', borderRadius: 8, textDecoration: 'none', fontWeight: 700, fontSize: '0.9rem' }}>
            📞 Call 108 Now
          </a>
        </div>
      )}

      {msg.disclaimer && (
        <p style={{ marginTop: 12, fontSize: '0.74rem', color: 'var(--text-dim)', borderTop: '1px solid var(--border)', paddingTop: 8 }}>{msg.disclaimer}</p>
      )}
    </div>
  );
};

export default function Chat() {
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [language, setLanguage] = useState('en');
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text) => {
    if (!text.trim() || loading) return;

    setMessages(prev => [...prev, { role: 'user', content: text }]);
    setInput('');
    setLoading(true);

    setMessages(prev => [...prev, { role: 'assistant', isLoading: true }]);

    try {
      const { data } = await API.post('/chat/ask', { message: text, language });
      setMessages(prev => [
        ...prev.filter(m => !m.isLoading),
        {
          role: 'assistant',
          content: data.reply,
          severity: data.severity,
          symptoms: data.symptoms,
          advice: data.advice,
          home_remedies: data.home_remedies,
          warnings: data.warnings,
          emergency_action: data.emergency_action,
          disclaimer: data.disclaimer,
        }
      ]);
    } catch (err) {
      setMessages(prev => [
        ...prev.filter(m => !m.isLoading),
        { role: 'assistant', content: '⚠️ Unable to connect. Please check your connection and try again.', severity: 'normal' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const startVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice input not supported in this browser. Please use Chrome.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setRecording(true);
    recognition.onend = () => setRecording(false);
    recognition.onerror = () => setRecording(false);
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setInput(transcript);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopVoice = () => {
    recognitionRef.current?.stop();
    setRecording(false);
  };

  const suggestions = [
    'I have headache and fever since 2 days',
    'Mujhe sar dard aur bukhar hai',
    'My sugar levels are feeling high',
    'Chest me dard ho raha hai',
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {/* Chat Header */}
      <div style={{ padding: '16px 24px', background: 'var(--bg-card)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontWeight: 700, marginBottom: 2 }}>SwasthAI Chat</h2>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Agentic • Personalized • Safe</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Languages size={16} color="var(--text-muted)" />
          <select
            value={language}
            onChange={e => setLanguage(e.target.value)}
            className="form-input"
            style={{ width: 'auto', padding: '6px 12px', fontSize: '0.82rem' }}
          >
            <option value="en">English</option>
            <option value="hi">हिंदी</option>
          </select>
        </div>
      </div>

      {/* Messages */}
      <div className="chat-messages" style={{ flex: 1, overflowY: 'auto' }}>
        {messages.map((msg, i) => (
          <div key={i}>
            {msg.isLoading ? (
              <div className="message-bubble message-ai">
                <div className="loading-dots">
                  <span /><span /><span />
                </div>
              </div>
            ) : msg.role === 'user' ? (
              <div className="message-bubble message-user" style={{ animation: 'fadeInUp 0.2s ease' }}>
                {msg.content}
              </div>
            ) : (
              <AIMessage msg={msg} />
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestions (only when no messages yet) */}
      {messages.length === 1 && (
        <div style={{ padding: '0 24px 12px', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {suggestions.map((s, i) => (
            <button key={i} onClick={() => sendMessage(s)} style={{
              background: 'var(--bg-card2)', border: '1px solid var(--border)', borderRadius: 20,
              padding: '6px 14px', color: 'var(--text-muted)', fontSize: '0.8rem', cursor: 'pointer',
              transition: 'all 0.2s'
            }}
              onMouseEnter={e => e.target.style.borderColor = 'var(--primary)'}
              onMouseLeave={e => e.target.style.borderColor = 'var(--border)'}
            >{s}</button>
          ))}
        </div>
      )}

      {/* Input Area */}
      <div className="chat-input-area">
        <div className="chat-input-row">
          <button
            className={`voice-btn ${recording ? 'voice-btn-recording' : 'voice-btn-idle'}`}
            onClick={recording ? stopVoice : startVoice}
            title={recording ? 'Stop Recording' : 'Start Voice Input'}
          >
            {recording ? <MicOff size={20} /> : <Mic size={20} />}
          </button>

          <textarea
            className="chat-input"
            placeholder={language === 'hi' ? 'अपने लक्षण बताएं...' : 'Describe your symptoms...'}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
            rows={1}
          />

          <button
            className="btn btn-primary"
            style={{ height: 52, width: 52, padding: 0, borderRadius: '50%', flexShrink: 0 }}
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading}
          >
            <Send size={18} />
          </button>
        </div>
        {recording && (
          <p style={{ textAlign: 'center', color: 'var(--emergency)', fontSize: '0.8rem', marginTop: 8, animation: 'pulse-record 1s infinite' }}>
            🔴 Recording... Speak now
          </p>
        )}
      </div>

      <EmergencyButton />
      <style>{`@keyframes fadeInUp { from { opacity:0; transform:translateY(8px);} to {opacity:1;transform:none;} } @keyframes pulse-record { 0%,100%{opacity:1} 50%{opacity:0.4} }`}</style>
    </div>
  );
}
