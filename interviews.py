from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from db.database import execute_query
from middleware.auth import get_current_user

router = APIRouter()

class InterviewCreate(BaseModel):
    application_id: int
    interviewer_id: int
    scheduled_at: datetime
    duration_minutes: Optional[int] = 60
    interview_type: Optional[str] = "Technical"
    mode: Optional[str] = "Video Call"
    meeting_link: Optional[str] = ""

class InterviewFeedback(BaseModel):
    feedback: str
    rating: int
    status: str = "completed"

@router.get("/")
def get_interviews(current_user=Depends(get_current_user)):
    rows = execute_query(
        """SELECT i.*, u.name as interviewer_name,
           c.name as candidate_name, c.email as candidate_email,
           j.title as job_title,
           a.stage as application_stage
           FROM interviews i
           JOIN users u ON i.interviewer_id = u.id
           JOIN applications a ON i.application_id = a.id
           JOIN candidates c ON a.candidate_id = c.id
           JOIN jobs j ON a.job_id = j.id
           ORDER BY i.scheduled_at ASC""",
        fetch='all'
    )
    return [dict(r) for r in (rows or [])]

@router.get("/upcoming")
def get_upcoming(current_user=Depends(get_current_user)):
    rows = execute_query(
        """SELECT i.*, u.name as interviewer_name,
           c.name as candidate_name, j.title as job_title
           FROM interviews i
           JOIN users u ON i.interviewer_id = u.id
           JOIN applications a ON i.application_id = a.id
           JOIN candidates c ON a.candidate_id = c.id
           JOIN jobs j ON a.job_id = j.id
           WHERE i.scheduled_at >= NOW() AND i.status='scheduled'
           ORDER BY i.scheduled_at ASC LIMIT 10""",
        fetch='all'
    )
    return [dict(r) for r in (rows or [])]

@router.post("/")
def schedule_interview(req: InterviewCreate, current_user=Depends(get_current_user)):
    result = execute_query(
        """INSERT INTO interviews
           (application_id, interviewer_id, scheduled_at, duration_minutes, interview_type, mode, meeting_link)
           VALUES (%s,%s,%s,%s,%s,%s,%s) RETURNING *""",
        (req.application_id, req.interviewer_id, req.scheduled_at,
         req.duration_minutes, req.interview_type, req.mode, req.meeting_link),
        fetch='one'
    )
    # Auto-move application to interview stage
    execute_query(
        "UPDATE applications SET stage='interview', updated_at=NOW() WHERE id=%s",
        (req.application_id,)
    )
    execute_query(
        "INSERT INTO activity_logs (user_id, action, entity_type, entity_id) VALUES (%s,%s,%s,%s)",
        (current_user['id'], "Interview scheduled", 'interview', result['id'])
    )
    return dict(result)

@router.put("/{interview_id}/feedback")
def submit_feedback(interview_id: int, req: InterviewFeedback, current_user=Depends(get_current_user)):
    if req.rating < 1 or req.rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")
    execute_query(
        "UPDATE interviews SET feedback=%s, rating=%s, status=%s WHERE id=%s",
        (req.feedback, req.rating, req.status, interview_id)
    )
    return {"message": "Feedback submitted successfully"}

@router.delete("/{interview_id}")
def cancel_interview(interview_id: int, current_user=Depends(get_current_user)):
    execute_query("UPDATE interviews SET status='cancelled' WHERE id=%s", (interview_id,))
    return {"message": "Interview cancelled"}
