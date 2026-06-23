from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from db.database import execute_query
from middleware.auth import get_current_user

router = APIRouter()

class JobCreate(BaseModel):
    title: str
    department: Optional[str] = ""
    location: Optional[str] = ""
    description: str
    requirements: str
    required_skills: str
    experience_years: Optional[int] = 0
    job_type: Optional[str] = "Full-time"

class JobUpdate(BaseModel):
    status: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None

@router.get("/")
def get_jobs(current_user=Depends(get_current_user)):
    jobs = execute_query(
        """SELECT j.*, u.name as created_by_name,
           (SELECT COUNT(*) FROM applications WHERE job_id = j.id) as application_count
           FROM jobs j LEFT JOIN users u ON j.created_by = u.id
           ORDER BY j.created_at DESC""",
        fetch='all'
    )
    return [dict(j) for j in (jobs or [])]

@router.get("/{job_id}")
def get_job(job_id: int, current_user=Depends(get_current_user)):
    job = execute_query("SELECT * FROM jobs WHERE id=%s", (job_id,), fetch='one')
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return dict(job)

@router.post("/")
def create_job(job: JobCreate, current_user=Depends(get_current_user)):
    result = execute_query(
        """INSERT INTO jobs (title, department, location, description, requirements,
           required_skills, experience_years, job_type, created_by)
           VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING *""",
        (job.title, job.department, job.location, job.description,
         job.requirements, job.required_skills, job.experience_years,
         job.job_type, current_user['id']),
        fetch='one'
    )
    return dict(result)

@router.put("/{job_id}")
def update_job(job_id: int, job: JobUpdate, current_user=Depends(get_current_user)):
    existing = execute_query("SELECT id FROM jobs WHERE id=%s", (job_id,), fetch='one')
    if not existing:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.status:
        execute_query("UPDATE jobs SET status=%s WHERE id=%s", (job.status, job_id))
    if job.title:
        execute_query("UPDATE jobs SET title=%s WHERE id=%s", (job.title, job_id))
    if job.description:
        execute_query("UPDATE jobs SET description=%s WHERE id=%s", (job.description, job_id))
    return {"message": "Job updated successfully"}

@router.delete("/{job_id}")
def delete_job(job_id: int, current_user=Depends(get_current_user)):
    execute_query("DELETE FROM jobs WHERE id=%s", (job_id,))
    return {"message": "Job deleted successfully"}
