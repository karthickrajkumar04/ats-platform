# 🎯 RecruitAI — AI-Powered Recruitment & ATS Platform

A full-stack Applicant Tracking System with AI-based resume parsing, skill matching, hiring pipeline visualization, and interview scheduling.

---

## 🚀 Features

### Core Features
- **AI Resume Parsing** — Upload PDF/DOCX resumes; NLP extracts name, email, phone, experience, and skills automatically
- **Skill Matching & Ranking** — Candidates ranked by AI match score (0–100%) against job requirements
- **Hiring Pipeline** — Visual Kanban board: Applied → Screening → Interview → Offer → Hired / Rejected
- **Interview Scheduling** — Schedule interviews with type, mode, meeting link, and feedback/ratings
- **Job Postings** — Create, manage, and close job postings with required skills
- **Analytics Dashboard** — Overview of open jobs, candidates, applications, hire rate, avg AI match

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React.js, React Router, Axios |
| Backend | Python, FastAPI |
| NLP/AI | spaCy, scikit-learn, PyPDF2, python-docx |
| Database | PostgreSQL |
| Auth | JWT (python-jose) + bcrypt |

---

## 📁 Project Structure

```
ats-platform/
├── backend/
│   ├── db/
│   │   ├── database.py      # PostgreSQL connection
│   │   └── schema.sql       # Full database schema
│   ├── middleware/
│   │   └── auth.py          # JWT auth
│   ├── nlp/
│   │   └── resume_parser.py # AI resume parsing + skill matching
│   ├── routes/
│   │   ├── auth.py          # Login/Register
│   │   ├── jobs.py          # Job CRUD
│   │   ├── candidates.py    # Resume upload + NLP parsing
│   │   ├── applications.py  # Pipeline management + scoring
│   │   └── interviews.py    # Interview scheduling + feedback
│   ├── main.py              # FastAPI entry point
│   ├── requirements.txt
│   └── .env.example
│
└── frontend/
    ├── public/index.html
    ├── src/
    │   ├── context/AuthContext.js
    │   ├── components/Sidebar.js
    │   ├── pages/
    │   │   ├── Login.js
    │   │   ├── Register.js
    │   │   ├── Dashboard.js
    │   │   ├── Jobs.js
    │   │   ├── Candidates.js
    │   │   ├── Pipeline.js
    │   │   └── Interviews.js
    │   ├── styles/global.css
    │   ├── api.js
    │   └── App.js
    └── package.json
```

---

## ⚙️ Setup Instructions

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/ats-platform.git
cd ats-platform
```

### 2. Setup Database
```bash
psql -U postgres
CREATE DATABASE ats_platform;
\c ats_platform
\i backend/db/schema.sql
```

### 3. Backend Setup
```bash
cd backend
pip install -r requirements.txt
python -m spacy download en_core_web_sm

cp .env.example .env
# Edit .env with your DB credentials

uvicorn main:app --reload --port 8000
```

### 4. Frontend Setup
```bash
cd frontend
npm install
npm start
```

### 5. Access
- Frontend: http://localhost:3000
- API Docs (Swagger): http://localhost:8000/docs

---

## 🔐 Default Login
```
Email: admin@ats.com
Password: admin123
```

---

## 🤖 How AI Matching Works

1. Resume uploaded as PDF/DOCX
2. Text extracted using PyPDF2 / python-docx
3. Skills extracted via keyword matching against a database of 80+ tech skills
4. Match score = **60% skill overlap** + **40% keyword similarity** with job description
5. Candidates auto-ranked by score on each job posting

---

## 👨‍💻 Developer

**Karthick** — B.Tech Information Technology, Mepco Schlenk Engineering College (2024–2028)

---

## 📄 License
MIT License
