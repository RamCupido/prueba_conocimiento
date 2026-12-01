
from datetime import date, datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field

# Lista de estados permitidos para las tareas
ALLOWED_TASK_STATUSES = ["Pendiente", "En proceso", "En revisión", "Finalizada"]


# --- ESQUEMAS DE LOGIN Y USUARIOS ---

class LoginRequest(BaseModel):
    username: str
    password: str


class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    full_name: str = Field(min_length=3, max_length=120)
    email: EmailStr
    password: str = Field(min_length=4, max_length=100)
    role: str = "member"
    is_active: bool = True


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None


class UserOut(BaseModel):
    id: int
    username: str
    full_name: str
    email: str
    role: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- ESQUEMAS DE PROYECTOS E INTEGRANTES ---

class ProjectCreate(BaseModel):
    name: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=3)
    start_date: date
    end_date: date


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[str] = None


class ProjectMemberCreate(BaseModel):
    user_id: int
    member_role: str = "Integrante"


class ProjectMemberOut(BaseModel):
    id: int
    project_id: int
    user_id: int
    member_role: str
    assigned_at: datetime
    user: UserOut

    class Config:
        from_attributes = True


class ProjectOut(BaseModel):
    id: int
    name: str
    description: str
    start_date: date
    end_date: date
    status: str
    created_at: datetime
    members_count: int = 0
    tasks_count: int = 0
    completed_tasks_count: int = 0
    average_progress: float = 0.0

    class Config:
        from_attributes = True


# --- ESQUEMAS DE TAREAS Y SEGUIMIENTO ---

class TaskCreate(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    description: Optional[str] = ""
    project_id: int
    responsible_id: int
    status: str = "Pendiente"
    progress: int = Field(default=0, ge=0, le=100)


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    responsible_id: Optional[int] = None
    status: Optional[str] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)


class TaskTrackingUpdate(BaseModel):
    status: str
    progress: int = Field(ge=0, le=100)


class TaskOut(BaseModel):
    id: int
    title: str
    description: Optional[str]
    project_id: int
    project_name: Optional[str] = None
    responsible_id: int
    responsible_name: Optional[str] = None
    status: str
    progress: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
