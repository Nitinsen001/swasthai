# SwasthAI 🏥 – Personalized Agentic Healthcare Assistant

> *"Aapka Swasth, Hamari Zimmedari"* – Your Health, Our Responsibility

A **production-ready, full-stack AI healthcare project** built for hackathons and real-world deployment.

---

## 🎯 What is SwasthAI?

SwasthAI is a **multi-agent AI healthcare assistant** that:
- Accepts symptoms via **voice (Hindi + English)** or text
- Analyzes your **personal medical history** (stored reports, conditions, medications)
- Classifies your situation: **Normal → Critical → Emergency**
- Provides **safe, personalized guidance** (never prescribes medicines)
- Escalates emergencies to **108** immediately

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                  USER INTERACTION                       │
│  Voice Input (Hindi/English)  →  Text / PWA            │
└─────────────────┬───────────────────────────────────────┘
                  │
┌─────────────────▼───────────────────────────────────────┐
│              REACT FRONTEND (Vite)                      │
│  Dashboard │ Chat │ Reports │ Reminders │ Profile       │
└─────────────────┬───────────────────────────────────────┘
                  │ REST API (JWT Auth)
┌─────────────────▼───────────────────────────────────────┐
│           FASTAPI BACKEND                               │
│  /auth  │  /chat  │  /health  │  /reports              │
└─────────────────┬───────────────────────────────────────┘
                  │
      ┌───────────┼───────────┐
      │           │           │
┌─────▼──┐ ┌─────▼──┐ ┌─────▼──────┐
│ Diag.  │ │ Triage │ │ Response   │ ← Multi-Agent System
│ Agent  │ │ Agent  │ │ Agent      │
└─────┬──┘ └─────┬──┘ └─────┬──────┘
      └──────────┼───────────┘
                 │ Context Engine
      ┌──────────▼────────────┐
      │   MongoDB Database    │
      │  users │ health_records│
      │  reports │ chat_logs  │
      └───────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- MongoDB (local or Atlas)

### 1. Backend Setup

```bash
cd swasthai/backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env
# Edit .env and add your OpenAI API key (optional – works without it!)

# Start the server
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The backend will:
- Auto-seed demo data (3 patients with diseases, medications, reminders)
- Be available at http://localhost:8000
- Swagger docs at http://localhost:8000/docs

### 2. Frontend Setup

```bash
cd swasthai/frontend

npm install
npm run dev
```

Frontend runs at http://localhost:5173

---

## 🔑 Demo Credentials

| User | Email | Password | Conditions |
|------|-------|----------|------------|
| Ramesh Kumar | ramesh@demo.com | demo123 | Diabetes + Hypertension |
| Priya Sharma | priya@demo.com | demo123 | Anemia + PCOS |
| Admin | admin@swasthai.com | admin123 | Healthy |

---

## 🤖 Multi-Agent System

### Agent 1: Diagnosis Agent
- **Input**: Raw text (Hindi/English/Hinglish)
- **Output**: JSON with extracted symptoms
- **Prompt**: *"Extract symptoms from input. Translate Hindi. Output JSON."*
- **Fallback**: Rule-based keyword matcher (works offline)

### Agent 2: Triage Agent
- **Input**: Symptoms + Patient medical context
- **Output**: `normal | critical | emergency` with reasoning
- **Prompt**: *"Classify severity considering patient history. Escalate when in doubt."*
- **Rules**: Diabetic patient + fever → always Critical

### Agent 3: Response Agent
- **Input**: Severity + Symptoms + Context
- **Output**: Reply, advice, home remedies, warnings, emergency action
- **Safety**: Never prescribes medicines. Always includes disclaimer.
- **Emergency**: Always includes "Call 108"

### Context Engine
- Fetches patient's MongoDB records before every AI call
- Injects conditions, medications, allergies, recent reports
- Personalizes every response

---

## 📁 Project Structure

```
swasthai/
├── backend/
│   ├── main.py              # FastAPI app entrypoint
│   ├── config.py            # Settings
│   ├── auth.py              # JWT utilities
│   ├── database.py          # MongoDB + seed data
│   ├── models/
│   │   ├── user.py          # User Pydantic models
│   │   └── health.py        # Health/Chat models
│   ├── agents/
│   │   ├── diagnosis_agent.py
│   │   ├── triage_agent.py
│   │   ├── response_agent.py
│   │   └── context_engine.py
│   ├── routers/
│   │   ├── auth.py          # /auth endpoints
│   │   ├── chat.py          # /chat endpoints
│   │   ├── health.py        # /health endpoints
│   │   └── reports.py       # /reports endpoints
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Router + auth guard
│   │   ├── main.jsx
│   │   ├── index.css        # Full design system
│   │   ├── api.js           # Axios client
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Chat.jsx
│   │   │   ├── Reports.jsx
│   │   │   ├── Reminders.jsx
│   │   │   ├── Profile.jsx
│   │   │   └── HospitalMap.jsx
│   │   └── components/
│   │       ├── Layout.jsx
│   │       └── EmergencyButton.jsx
│   ├── public/
│   │   └── manifest.json    # PWA manifest
│   └── .env
│
└── README.md
```

---

## 🔌 API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/signup` | Create account |
| POST | `/auth/login` | Login, get JWT |
| GET | `/auth/me` | Current user |

### Chat (Multi-Agent AI)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/chat/ask` | Ask SwasthAI (runs all 3 agents) |
| GET | `/chat/history` | Chat history |
| DELETE | `/chat/history` | Clear history |

### Health
| Method | Path | Description |
|--------|------|-------------|
| GET | `/health/record` | Get health record |
| POST | `/health/record` | Create/update record |
| GET | `/health/reminders` | Get reminders |
| POST | `/health/reminders` | Create reminder |
| DELETE | `/health/reminders/{id}` | Delete reminder |
| GET | `/health/hospitals` | Nearby hospitals (mock) |
| POST | `/health/family` | Add family member |

### Reports
| Method | Path | Description |
|--------|------|-------------|
| POST | `/reports/upload` | Upload + OCR extract |
| GET | `/reports/` | List my reports |
| DELETE | `/reports/{id}` | Delete report |

---

## 🗃️ MongoDB Schema

```javascript
// users
{ name, email, password (hashed), phone, age, gender, blood_group, role, family_members: [...] }

// health_records
{ user_id, conditions: [...], allergies: [...], current_medications: [...], past_surgeries: [...], family_history: [...] }

// reports
{ user_id, filename, report_type, extracted_data: { diseases, medicines, test_values }, raw_text, uploaded_at }

// chat_logs
{ user_id, message, symptoms: [...], severity, response: {...}, timestamp }

// reminders
{ user_id, title, time, type, active, days: [...] }
```

---

## ⚠️ Safety Architecture

1. **No medicine prescription** – Response agent is prompted to never suggest specific medicines/doses
2. **Always disclaimer** – Every AI response includes a medical disclaimer
3. **Emergency escalation** – Emergency severity always shows "Call 108" with tap-to-call
4. **Conservative triage** – "When in doubt, escalate to critical"
5. **Context-aware** – Diabetic patients with any significant symptom auto-escalated

---

## 🌐 Deployment

### Docker (Recommended)
```bash
# Coming: docker-compose.yml
docker-compose up --build
```

### Manual Production
```bash
# Backend
pip install gunicorn
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000

# Frontend
npm run build
# Serve dist/ with nginx or Vercel
```

---

## 🧪 Testing the AI Pipeline

Without OpenAI key, the system uses a **rule-based mock** that demonstrates the full flow:

1. Login as `ramesh@demo.com / demo123`
2. Go to **Chat**
3. Type: *"Mujhe sar dard aur bukhar hai do din se"* (Hindi: Headache and fever for 2 days)
4. Observe: Symptoms extracted → Diabetic patient context loaded → Critical severity → Personalized advice

---

## 🏆 Hackathon Highlights

- ✅ **Multi-Agent AI** with clear separation of concerns
- ✅ **Bilingual** (Hindi + English + Hinglish)
- ✅ **Voice Input** via Web Speech API
- ✅ **OCR** report extraction (PyMuPDF + Tesseract)
- ✅ **PWA** – installable, offline-capable
- ✅ **Emergency 108** integration
- ✅ **Medical Safety** – strict no-prescription policy
- ✅ **Demo Data** with real-world conditions (Diabetes, BP, Anemia)
- ✅ **Rural-friendly** UX with large buttons and simple text
- ✅ **JWT Auth** with family profiles

---

*Built with ❤️ for India's healthcare accessibility*
