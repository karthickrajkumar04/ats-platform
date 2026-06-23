-- Create database
-- Run: CREATE DATABASE ats_platform;

-- Users table (HR / Admin)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'hr',  -- 'admin' or 'hr'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Job postings table
CREATE TABLE jobs (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    department VARCHAR(100),
    location VARCHAR(100),
    description TEXT NOT NULL,
    requirements TEXT NOT NULL,
    required_skills TEXT NOT NULL,  -- comma-separated skills
    experience_years INTEGER DEFAULT 0,
    job_type VARCHAR(50) DEFAULT 'Full-time',  -- Full-time, Part-time, Contract
    status VARCHAR(20) DEFAULT 'open',  -- open, closed, paused
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Candidates table
CREATE TABLE candidates (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20),
    location VARCHAR(100),
    current_role VARCHAR(100),
    experience_years NUMERIC(3,1) DEFAULT 0,
    skills TEXT,              -- comma-separated extracted skills
    resume_text TEXT,         -- full parsed resume text
    resume_filename VARCHAR(255),
    linkedin_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Applications (links candidates to jobs)
CREATE TABLE applications (
    id SERIAL PRIMARY KEY,
    job_id INTEGER REFERENCES jobs(id) ON DELETE CASCADE,
    candidate_id INTEGER REFERENCES candidates(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'applied',
    -- Pipeline stages: applied → screening → interview → offer → hired / rejected
    stage VARCHAR(50) DEFAULT 'applied',
    match_score NUMERIC(5,2) DEFAULT 0,  -- AI match score 0-100
    matched_skills TEXT,      -- JSON array of matched skills
    notes TEXT,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(job_id, candidate_id)
);

-- Interviews table
CREATE TABLE interviews (
    id SERIAL PRIMARY KEY,
    application_id INTEGER REFERENCES applications(id) ON DELETE CASCADE,
    interviewer_id INTEGER REFERENCES users(id),
    scheduled_at TIMESTAMP NOT NULL,
    duration_minutes INTEGER DEFAULT 60,
    interview_type VARCHAR(50) DEFAULT 'Technical',  -- Technical, HR, Final
    mode VARCHAR(30) DEFAULT 'Video Call',           -- Video Call, In-person, Phone
    meeting_link VARCHAR(255),
    status VARCHAR(30) DEFAULT 'scheduled',          -- scheduled, completed, cancelled
    feedback TEXT,
    rating INTEGER CHECK (rating BETWEEN 1 AND 5),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Activity log
CREATE TABLE activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    action VARCHAR(200) NOT NULL,
    entity_type VARCHAR(50),   -- 'application', 'candidate', 'job', 'interview'
    entity_id INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Default admin (password: admin123)
INSERT INTO users (name, email, password, role)
VALUES ('Admin HR', 'admin@ats.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4oM9O6zLSm', 'admin');
