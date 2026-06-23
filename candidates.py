from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from typing import Optional
from db.database import execute_query
from middleware.auth import get_current_user
from nlp.resume_parser import parse_resume, calculate_match_score
import io

router = APIRouter()

@router.get("/")
def get_candidates(current_user=Depends(get_current_user)):
    candidates = execute_query("SELECT * FROM candidates ORDER BY created_at DESC", fetch='all')
    return [dict(c) for c in (candidates or [])]

@router.get("/{candidate_id}")
def get_candidate(candidate_id: int, current_user=Depends(get_current_user)):
    candidate = execute_query("SELECT * FROM candidates WHERE id=%s", (candidate_id,), fetch='one')
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return dict(candidate)

@router.post("/upload-resume")
async def upload_resume(
    file: UploadFile = File(...),
    job_id: Optional[int] = Form(None),
    current_user=Depends(get_current_user)
):
    """Upload resume PDF/DOCX, parse it with NLP, and optionally apply to a job."""
    content = await file.read()
    filename = file.filename
    text = ""

    # Extract text based on file type
    if filename.endswith('.pdf'):
        try:
            import PyPDF2
            reader = PyPDF2.PdfReader(io.BytesIO(content))
            for page in reader.pages:
                text += page.extract_text() or ""
        except Exception:
            text = content.decode('utf-8', errors='ignore')
    elif filename.endswith('.docx'):
        try:
            from docx import Document
            doc = Document(io.BytesIO(content))
            text = "\n".join([p.text for p in doc.paragraphs])
        except Exception:
            text = content.decode('utf-8', errors='ignore')
    else:
        text = content.decode('utf-8', errors='ignore')

    if not text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from resume")

    # Parse resume with NLP
    parsed = parse_resume(text)
    skills_str = ",".join(parsed['skills'])

    # Check if candidate exists by email
    existing = None
    if parsed['email']:
        existing = execute_query("SELECT * FROM candidates WHERE email=%s", (parsed['email'],), fetch='one')

    if existing:
        candidate = dict(existing)
        # Update skills and resume text
        execute_query(
            "UPDATE candidates SET skills=%s, resume_text=%s, resume_filename=%s WHERE id=%s",
            (skills_str, parsed['resume_text'], filename, candidate['id'])
        )
        candidate_id = candidate['id']
    else:
        new_candidate = execute_query(
            """INSERT INTO candidates (name, email, phone, experience_years, skills, resume_text, resume_filename)
               VALUES (%s,%s,%s,%s,%s,%s,%s) RETURNING *""",
            (parsed['name'], parsed['email'] or "unknown@resume.com",
             parsed['phone'], parsed['experience_years'],
             skills_str, parsed['resume_text'], filename),
            fetch='one'
        )
        candidate_id = new_candidate['id']

    result = {"message": "Resume parsed successfully", "candidate_id": candidate_id, "parsed": parsed}

    # Auto-apply to job if job_id provided
    if job_id:
        job = execute_query("SELECT * FROM jobs WHERE id=%s", (job_id,), fetch='one')
        if job:
            score, matched = calculate_match_score(
                parsed['skills'], job['required_skills'],
                job['description'], parsed['resume_text']
            )
            import json
            try:
                execute_query(
                    """INSERT INTO applications (job_id, candidate_id, match_score, matched_skills)
                       VALUES (%s,%s,%s,%s) ON CONFLICT (job_id, candidate_id) DO UPDATE
                       SET match_score=%s, matched_skills=%s""",
                    (job_id, candidate_id, score, json.dumps(matched), score, json.dumps(matched))
                )
            except Exception:
                pass
            result['match_score'] = score
            result['matched_skills'] = matched

    return result

@router.post("/manual")
def add_candidate_manual(
    name: str = Form(...),
    email: str = Form(...),
    phone: str = Form(""),
    location: str = Form(""),
    current_role: str = Form(""),
    experience_years: float = Form(0),
    skills: str = Form(""),
    current_user=Depends(get_current_user)
):
    existing = execute_query("SELECT id FROM candidates WHERE email=%s", (email,), fetch='one')
    if existing:
        raise HTTPException(status_code=400, detail="Candidate with this email already exists")
    result = execute_query(
        """INSERT INTO candidates (name, email, phone, location, current_role, experience_years, skills)
           VALUES (%s,%s,%s,%s,%s,%s,%s) RETURNING *""",
        (name, email, phone, location, current_role, experience_years, skills),
        fetch='one'
    )
    return dict(result)

@router.delete("/{candidate_id}")
def delete_candidate(candidate_id: int, current_user=Depends(get_current_user)):
    execute_query("DELETE FROM candidates WHERE id=%s", (candidate_id,))
    return {"message": "Candidate deleted"}
