
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Project, ProjectMember, Task, User
from app.schemas import (
    ProjectCreate,
    ProjectUpdate,
    ProjectOut,
    ProjectMemberCreate,
    ProjectMemberOut
)
from app.auth import get_current_user

router = APIRouter(prefix="/api/projects", tags=["Proyectos e Integrantes"])


# Función auxiliar sencilla para armar los datos de un proyecto con sus contadores
def build_project_response(project: Project, db: Session) -> dict:
    members_count = db.query(ProjectMember).filter(ProjectMember.project_id == project.id).count()
    tasks = db.query(Task).filter(Task.project_id == project.id).all()

    tasks_count = len(tasks)
    completed_tasks_count = 0
    total_progress = 0

    for task in tasks:
        total_progress += task.progress
        if task.status == "Finalizada":
            completed_tasks_count += 1

    average_progress = 0.0
    if tasks_count > 0:
        average_progress = round(total_progress / tasks_count, 2)

    return {
        "id": project.id,
        "name": project.name,
        "description": project.description,
        "start_date": project.start_date,
        "end_date": project.end_date,
        "status": project.status,
        "created_at": project.created_at,
        "members_count": members_count,
        "tasks_count": tasks_count,
        "completed_tasks_count": completed_tasks_count,
        "average_progress": average_progress
    }


# Listar todos los proyectos
@router.get("", response_model=List[ProjectOut])
def list_projects(
    search: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Project)

    if search:
        text = f"%{search}%"
        query = query.filter(
            (Project.name.ilike(text)) |
            (Project.description.ilike(text))
        )

    if status:
        query = query.filter(Project.status == status)

    projects = query.order_by(Project.id.desc()).all()

    result = []
    for project in projects:
        result.append(build_project_response(project, db))

    return result


# Consultar un proyecto por su ID
@router.get("/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    return build_project_response(project, db)


# Crear un nuevo proyecto
@router.post("", response_model=ProjectOut, status_code=201)
def create_project(
    data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if data.end_date < data.start_date:
        raise HTTPException(
            status_code=400,
            detail="La fecha de finalización no puede ser menor que la fecha de inicio"
        )

    new_project = Project(
        name=data.name,
        description=data.description,
        start_date=data.start_date,
        end_date=data.end_date,
        status="Activo"
    )

    db.add(new_project)
    db.commit()
    db.refresh(new_project)
    return build_project_response(new_project, db)


# Modificar un proyecto existente
@router.put("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: int,
    data: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    # Validar fechas si se modifican
    new_start = data.start_date if data.start_date is not None else project.start_date
    new_end = data.end_date if data.end_date is not None else project.end_date
    if new_end < new_start:
        raise HTTPException(
            status_code=400,
            detail="La fecha de finalización no puede ser menor que la fecha de inicio"
        )

    if data.status == "Finalizado":
        pending_tasks = db.query(Task).filter(
            Task.project_id == project_id,
            Task.status != "Finalizada"
        ).count()

        if pending_tasks > 0:
            raise HTTPException(
                status_code=400,
                detail=f"No se puede finalizar el proyecto porque tiene {pending_tasks} tarea(s) pendientes, en proceso o en revisión"
            )

    if data.status is not None and data.status not in ["Activo", "Finalizado"]:
        raise HTTPException(status_code=400, detail="El estado del proyecto debe ser 'Activo' o 'Finalizado'")

    if data.name is not None:
        project.name = data.name
    if data.description is not None:
        project.description = data.description
    if data.start_date is not None:
        project.start_date = data.start_date
    if data.end_date is not None:
        project.end_date = data.end_date
    if data.status is not None:
        project.status = data.status

    db.commit()
    db.refresh(project)
    return build_project_response(project, db)


# Endpoint directo para intentar finalizar un proyecto
@router.patch("/{project_id}/finalize", response_model=ProjectOut)
def finalize_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    # Contar las tareas que NO están en estado 'Finalizada'
    pending_tasks = db.query(Task).filter(
        Task.project_id == project_id,
        Task.status != "Finalizada"
    ).count()

    if pending_tasks > 0:
        raise HTTPException(
            status_code=400,
            detail=f"No se puede finalizar el proyecto porque aún mantiene {pending_tasks} tarea(s) sin completar"
        )

    project.status = "Finalizado"
    db.commit()
    db.refresh(project)
    return build_project_response(project, db)


# --- INTEGRANTES DEL PROYECTO  ---

# Consultar integrantes asignados a un proyecto
@router.get("/{project_id}/members", response_model=List[ProjectMemberOut])
def list_project_members(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    members = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id
    ).order_by(ProjectMember.id.asc()).all()

    return members


# Agregar un integrante a un proyecto
@router.post("/{project_id}/members", response_model=ProjectMemberOut, status_code=201)
def add_project_member(
    project_id: int,
    data: ProjectMemberCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")

    user = db.query(User).filter(User.id == data.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    # Evitar agregar al mismo usuario dos veces en el mismo proyecto
    already_member = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == data.user_id
    ).first()
    if already_member:
        raise HTTPException(status_code=400, detail="Este usuario ya es integrante del proyecto")

    new_member = ProjectMember(
        project_id=project_id,
        user_id=data.user_id,
        member_role=data.member_role
    )

    db.add(new_member)
    db.commit()
    db.refresh(new_member)
    return new_member


# Quitar un integrante de un proyecto
@router.delete("/{project_id}/members/{user_id}")
def remove_project_member(
    project_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    member = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == user_id
    ).first()

    if not member:
        raise HTTPException(status_code=404, detail="Integrante no encontrado en este proyecto")

    db.delete(member)
    db.commit()
    return {"message": "Integrante eliminado del proyecto"}
