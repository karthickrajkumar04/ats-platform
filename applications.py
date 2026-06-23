from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from db.database import execute_query
from middleware.auth import get_current_user
from nlp.resume_parser import calculate_match_score, rank_candidates
import json

router = APIRouter()

PIPELINE_STAGES = ['applied', 'screening', 'interview', 'offer', 'hired', 'rejected']

class ApplicationCreate(BaseModel):
    job_id: int
    candidate_id: int

class StageUpdate(BaseModel):
    stage: str
    notes: Optional[str] = None

@router.get("/")
def get_all_applications(current_user=Depends(get_current_user)):
    apps = execute_query(
        """SELECT a.*, j.title as job_title, j.department, j.required_skills,
           c.name as candidate_name, c.email as candidate_email,
           c.skills as candidate_skills, c.experience_years
           FROM applications a
           JOIN jobs j ON a.job_id = j.id
           JOIN candidates c ON a.candidate_id = c.id
           ORDER BY a.match_score DESC, a.applied_at DESC""",
        fetch='all'
    )
    return [dict(a) for a in (apps or [])]

@router.get("/job/{job_id}")
def get_applications_for_job(job_id: int, current_user=Depends(get_current_user)):
    """Get all applications for a job, ranked by AI match score."""
    apps = execute_query(
        """SELECT a.*, c.name as candidate_name, c.email as candidate_email,
           c.phone as candidate_phone, c.skills as candidate_skills,
           c.experience_years, c.current_role, c.resume_text
           FROM applications a JOIN candidates c ON a.candidate_id = c.id
           WHERE a.job_id=%s
           ORDER BY a.match_score DESC, a.applied_at DESC""",
        (job_id,), fetch='all'
    )
    return [dict(a) for a in (apps or [])]

@router.get("/candidate/{candidate_id}")
def get_applications_for_candidate(candidate_id: int, current_user=Depends(get_current_user)):
    apps = execute_query(
        """SELECT a.*, j.title as job_title, j.department, j.location, j.job_type
           FROM applications a JOIN jobs j ON a.job_id = j.id
           WHERE a.candidate_id=%s ORDER BY a.applied_at DESC""",
        (candidate_id,), fetch='all'
    )
    return [dict(a) for a in (apps or [])]

@router.post("/")
def create_application(req: ApplicationCreate, current_user=Depends(get_current_user)):
    existing = execute_query(
        "SELECT id FROM applications WHERE job_id=%s AND candidate_id=%s",
        (req.job_id, req.candidate_id), fetch='one'
    )
    if existing:
        raise HTTPException(status_code=400, detail="Application already exists")

    job = execute_query("SELECT * FROM jobs WHERE id=%s", (req.job_id,), fetch='one')
    candidate = execute_query("SELECT * FROM candidates WHERE id=%s", (req.candidate_id,), fetch='one')
    if not job or not candidate:
        raise HTTPException(status_code=404, detail="Job or candidate not found")

    skills = candidate['skills'].split(',') if candidate['skills'] else []
    score, matched = calculate_match_score(
        skills, job['required_skills'], job['description'],
        candidate['resume_text'] or ""
    )
    result = execute_query(
        """INSERT INTO applications (job_id, candidate_id, match_score, matched_skills)
           VALUES (%s,%s,%s,%s) RETURNING *""",
        (req.job_id, req.candidate_id, score, json.dumps(matched)),
        fetch='one'
    )
    return dict(result)

@router.put("/{app_id}/stage")
def update_stage(app_id: int, req: StageUpdate, current_user=Depends(get_current_user)):
    if req.stage not in PIPELINE_STAGES:
        raise HTTPException(status_code=400, detail=f"Invalid stage. Must be one of: {PIPELINE_STAGES}")
    execute_query(
        "UPDATE applications SET stage=%s, notes=%s, updated_at=NOW() WHERE id=%s",
        (req.stage, req.notes, app_id)
    )
    # Log activity
    execute_query(
        "INSERT INTO activity_logs (user_id, action, entity_type, entity_id) VALUES (%s,%s,%s,%s)",
        (current_user['id'], f"Moved application to '{req.stage}'", 'application', app_id)
    )
    return {"message": f"Stage updated to '{req.stage}'"}

@router.get("/pipeline/summary")
def get_pipeline_summary(current_user=Depends(get_current_user)):
    """Get count of applications per stage for dashboard."""
    rows = execute_query(
        "SELECT stage, COUNT(*) as count FROM applications GROUP BY stage",
        fetch='all'
    )
    summary = {stage: 0 for stage in PIPELINE_STAGES}
    for r in (rows or []):
        summary[r['stage']] = r['count']
    return summary

@router.get("/stats/overview")
def get_stats(current_user=Depends(get_current_user)):
    total_jobs = execute_query("SELECT COUNT(*) as c FROM jobs WHERE status='open'", fetch='one')['c']
    total_candidates = execute_query("SELECT COUNT(*) as c FROM candidates", fetch='one')['c']
    total_apps = execute_query("SELECT COUNT(*) as c FROM applications", fetch='one')['c']
    hired = execute_query("SELECT COUNT(*) as c FROM applications WHERE stage='hired'", fetch='one')['c']
    avg_score = execute_query("SELECT ROUND(AVG(match_score),1) as s FROM applications", fetch='one')['s']
    return {
        "open_jobs": total_jobs,
        "total_candidates": total_candidates,
        "total_applications": total_apps,
        "hired": hired,
        "avg_match_score": float(avg_score or 0)
    }
