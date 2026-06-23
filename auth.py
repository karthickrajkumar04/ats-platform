from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from db.database import execute_query
from middleware.auth import hash_password, verify_password, create_access_token

router = APIRouter()

class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = "hr"

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

@router.post("/register")
def register(req: RegisterRequest):
    existing = execute_query("SELECT id FROM users WHERE email=%s", (req.email,), fetch='one')
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed = hash_password(req.password)
    user = execute_query(
        "INSERT INTO users (name, email, password, role) VALUES (%s,%s,%s,%s) RETURNING id, name, email, role",
        (req.name, req.email, hashed, req.role), fetch='one'
    )
    return {"message": "User registered successfully", "user": dict(user)}

@router.post("/login")
def login(req: LoginRequest):
    user = execute_query("SELECT * FROM users WHERE email=%s", (req.email,), fetch='one')
    if not user or not verify_password(req.password, user['password']):
        raise HTTPException(status_code=400, detail="Invalid credentials")
    token = create_access_token({
        "id": user['id'], "name": user['name'],
        "email": user['email'], "role": user['role']
    })
    return {"token": token, "user": {"id": user['id'], "name": user['name'], "email": user['email'], "role": user['role']}}
