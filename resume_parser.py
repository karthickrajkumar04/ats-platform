"""
NLP Module for Resume Parsing and Skill Matching
Uses spaCy for NLP + scikit-learn for TF-IDF matching
"""
import re
import json
from typing import List, Tuple

# Common tech skills database
SKILLS_DB = [
    # Programming Languages
    "python", "java", "javascript", "typescript", "c", "c++", "c#", "go", "rust",
    "ruby", "php", "swift", "kotlin", "r", "scala", "perl", "matlab",
    # Web
    "react", "angular", "vue", "node.js", "express", "django", "flask", "fastapi",
    "next.js", "html", "css", "bootstrap", "tailwind", "jquery", "rest api", "graphql",
    # Database
    "mysql", "postgresql", "mongodb", "redis", "sqlite", "oracle", "sql server",
    "elasticsearch", "cassandra", "dynamodb",
    # Cloud & DevOps
    "aws", "azure", "gcp", "docker", "kubernetes", "jenkins", "git", "github",
    "gitlab", "ci/cd", "terraform", "ansible", "linux", "nginx",
    # Data & AI
    "machine learning", "deep learning", "nlp", "tensorflow", "pytorch", "keras",
    "scikit-learn", "pandas", "numpy", "matplotlib", "data analysis", "power bi",
    "tableau", "excel", "spark", "hadoop",
    # Mobile
    "android", "ios", "react native", "flutter", "xamarin",
    # Other
    "agile", "scrum", "jira", "figma", "photoshop", "testing", "selenium",
    "unit testing", "microservices", "blockchain", "cybersecurity"
]

def extract_text_from_string(text: str) -> str:
    """Clean and normalize text."""
    text = re.sub(r'\s+', ' ', text)
    text = text.strip()
    return text

def extract_skills_from_text(text: str) -> List[str]:
    """Extract skills from resume text using keyword matching."""
    text_lower = text.lower()
    found_skills = []
    for skill in SKILLS_DB:
        # Use word boundary matching
        pattern = r'\b' + re.escape(skill) + r'\b'
        if re.search(pattern, text_lower):
            found_skills.append(skill)
    return list(set(found_skills))

def extract_email(text: str) -> str:
    """Extract email from text."""
    pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
    match = re.search(pattern, text)
    return match.group() if match else ""

def extract_phone(text: str) -> str:
    """Extract phone number from text."""
    pattern = r'(\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}'
    match = re.search(pattern, text)
    return match.group() if match else ""

def extract_experience_years(text: str) -> float:
    """Extract years of experience from text."""
    patterns = [
        r'(\d+\.?\d*)\+?\s*years?\s*of\s*experience',
        r'experience\s*of\s*(\d+\.?\d*)\+?\s*years?',
        r'(\d+\.?\d*)\+?\s*yrs?\s*of\s*experience',
        r'(\d+\.?\d*)\+?\s*years?\s*experience',
    ]
    for pattern in patterns:
        match = re.search(pattern, text.lower())
        if match:
            return float(match.group(1))
    return 0.0

def extract_name_from_text(text: str) -> str:
    """Extract candidate name (first non-empty line heuristic)."""
    lines = [l.strip() for l in text.split('\n') if l.strip()]
    for line in lines[:5]:
        # Name: typically 2-4 words, no special characters
        if re.match(r'^[A-Za-z]+([\s][A-Za-z]+){1,3}$', line):
            return line
    return lines[0] if lines else "Unknown"

def parse_resume(text: str) -> dict:
    """
    Full resume parser — returns structured candidate info.
    """
    cleaned = extract_text_from_string(text)
    skills = extract_skills_from_text(cleaned)
    email = extract_email(cleaned)
    phone = extract_phone(cleaned)
    exp = extract_experience_years(cleaned)
    name = extract_name_from_text(cleaned)

    return {
        "name": name,
        "email": email,
        "phone": phone,
        "experience_years": exp,
        "skills": skills,
        "resume_text": cleaned
    }

def calculate_match_score(candidate_skills: List[str], job_skills: str, job_description: str, resume_text: str) -> Tuple[float, List[str]]:
    """
    Calculate AI match score between candidate and job.
    Returns (score 0-100, list of matched skills)
    """
    required_skills = [s.strip().lower() for s in job_skills.split(',') if s.strip()]
    cand_skills_lower = [s.lower() for s in candidate_skills]

    # Skill match (60% weight)
    if required_skills:
        matched = [s for s in required_skills if s in cand_skills_lower]
        skill_score = (len(matched) / len(required_skills)) * 60
    else:
        matched = []
        skill_score = 30  # neutral if no required skills specified

    # Keyword overlap in resume vs job description (40% weight)
    job_words = set(re.findall(r'\b\w{4,}\b', job_description.lower()))
    resume_words = set(re.findall(r'\b\w{4,}\b', resume_text.lower()))
    if job_words:
        overlap = len(job_words & resume_words) / len(job_words)
        keyword_score = min(overlap * 40, 40)
    else:
        keyword_score = 20

    total = round(min(skill_score + keyword_score, 100), 2)
    return total, matched

def rank_candidates(candidates: list, job_skills: str, job_description: str) -> list:
    """
    Rank a list of candidates by match score for a job.
    Each candidate dict must have 'skills' and 'resume_text'.
    Returns sorted list with match_score added.
    """
    ranked = []
    for c in candidates:
        skills = c.get('skills', '').split(',') if isinstance(c.get('skills'), str) else c.get('skills', [])
        score, matched = calculate_match_score(skills, job_skills, job_description, c.get('resume_text', ''))
        c['match_score'] = score
        c['matched_skills'] = matched
        ranked.append(c)
    ranked.sort(key=lambda x: x['match_score'], reverse=True)
    return ranked
