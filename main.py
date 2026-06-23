from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import auth, jobs, candidates, applications, interviews

app = FastAPI(
    title="AI-Powered Recruitment & ATS Platform",
    description="Applicant Tracking System with NLP-based resume parsing and candidate ranking",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["Auth"])
app.include_router(jobs.router, prefix="/api/jobs", tags=["Jobs"])
app.include_router(candidates.router, prefix="/api/candidates", tags=["Candidates"])
app.include_router(applications.router, prefix="/api/applications", tags=["Applications"])
app.include_router(interviews.router, prefix="/api/interviews", tags=["Interviews"])

@app.get("/")
def root():
    return {"message": "ATS Platform API is running", "docs": "/docs"}
