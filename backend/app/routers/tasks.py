
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Task, Project, ProjectMember, User
from app.schemas import (
    ALLOWED_TASK_STATUSES,
    TaskCreate,
    TaskUpdate,
    TaskTrackingUpdate,
    TaskOut
)
from app.auth import get_current_user

router = APIRouter(prefix="/api/tasks", tags=["Tareas y Seguimiento"])


# Función auxiliar sencilla para devolver la tarea junto con el nombre del proyecto y responsable
def build_task_response(task: Task) -> dict:
    return {
        "id": task.id,
        "title": task.title,
        "description": task.description,
        "project_id": task.project_id,
        "project_name": task.project.name if task.project else None,
        "responsible_id": task.responsible_id,
        "responsible_name": task.responsible.full_name if task.responsible else None,
        "status": task.status,
        "progress": task.progress,
        "created_at": task.created_at,
        "updated_at": task.updated_at
    }


# Listar tareas con búsqueda y filtros
@router.get("", response_model=List[TaskOut])
def list_tasks(
    project_id: Optional[int] = None,
    status: Optional[str] = None,
    responsible_id: Optional[int] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Task)

    if project_id is not None:
        query = query.filter(Task.project_id == project_id)

    if status:
        query = query.filter(Task.status == status)

    if responsible_id is not None:
        query = query.filter(Task.responsible_id == responsible_id)

    if search:
        text = f"%{search}%"
        query = query.filter(
            (Task.title.ilike(text)) |
            (Task.description.ilike(text))
        )

    tasks = query.order_by(Task.id.desc()).all()

    result = []
    for task in tasks:
        result.append(build_task_response(task))

    return result


# Consultar una tarea por ID
@router.get("/{task_id}", response_model=TaskOut)
def get_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Tarea no encontrada")

    return build_task_response(task)


# Crear una tarea y asignar un responsable
@router.post("", response_model=TaskOut, status_code=201)
def create_task(
    data: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Validar que el proyecto exista
    project = db.query(Project).filter(Project.id == data.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="El proyecto seleccionado no existe")

    # Validar que el responsable exista
    responsible = db.query(User).filter(User.id == data.responsible_id).first()
    if not responsible:
        raise HTTPException(status_code=404, detail="El usuario responsable no existe")

    # Validar que el responsable pertenezca como integrante al proyecto
    is_member = db.query(ProjectMember).filter(
        ProjectMember.project_id == data.project_id,
        ProjectMember.user_id == data.responsible_id
    ).first()
    if not is_member:
        raise HTTPException(
            status_code=400,
            detail="El usuario seleccionado no es integrante de este proyecto. Agréguelo al proyecto primero."
        )

    # Validar que el estado sea uno de los 4 permitidos
    if data.status not in ALLOWED_TASK_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Estado no válido. Estados permitidos: {', '.join(ALLOWED_TASK_STATUSES)}"
        )

    # Validar avance entre 0 y 100
    if data.progress < 0 or data.progress > 100:
        raise HTTPException(status_code=400, detail="El porcentaje de avance debe estar entre 0 y 100")

    now = datetime.now()
    new_task = Task(
        title=data.title,
        description=data.description,
        project_id=data.project_id,
        responsible_id=data.responsible_id,
        status=data.status,
        progress=data.progress,
        created_at=now,
        updated_at=now
    )

    db.add(new_task)
    db.commit()
    db.refresh(new_task)
    return build_task_response(new_task)


# Actualizar información completa de una tarea
@router.put("/{task_id}", response_model=TaskOut)
def update_task(
    task_id: int,
    data: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Tarea no encontrada")

    if data.responsible_id is not None:
        responsible = db.query(User).filter(User.id == data.responsible_id).first()
        if not responsible:
            raise HTTPException(status_code=404, detail="El usuario responsable no existe")

        # Validar que el nuevo responsable también sea integrante del proyecto
        is_member = db.query(ProjectMember).filter(
            ProjectMember.project_id == task.project_id,
            ProjectMember.user_id == data.responsible_id
        ).first()
        if not is_member:
            raise HTTPException(
                status_code=400,
                detail="El usuario seleccionado no es integrante de este proyecto. Agréguelo al proyecto primero."
            )

        task.responsible_id = data.responsible_id

    if data.status is not None:
        if data.status not in ALLOWED_TASK_STATUSES:
            raise HTTPException(
                status_code=400,
                detail=f"Estado no válido. Estados permitidos: {', '.join(ALLOWED_TASK_STATUSES)}"
            )
        task.status = data.status

    if data.progress is not None:
        if data.progress < 0 or data.progress > 100:
            raise HTTPException(status_code=400, detail="El porcentaje de avance debe estar entre 0 y 100")
        task.progress = data.progress

    if data.title is not None:
        task.title = data.title

    if data.description is not None:
        task.description = data.description

    # Registrar fecha de modificación
    task.updated_at = datetime.now()

    db.commit()
    db.refresh(task)
    return build_task_response(task)


# Cambiar estado y registrar porcentaje de avance de una tarea
@router.patch("/{task_id}/tracking", response_model=TaskOut)
def update_task_tracking(
    task_id: int,
    data: TaskTrackingUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Tarea no encontrada")

    if data.status not in ALLOWED_TASK_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Estado no válido. Estados permitidos: {', '.join(ALLOWED_TASK_STATUSES)}"
        )

    if data.progress < 0 or data.progress > 100:
        raise HTTPException(status_code=400, detail="El porcentaje de avance debe estar entre 0 y 100")

    task.status = data.status
    task.progress = data.progress
    task.updated_at = datetime.now()

    db.commit()
    db.refresh(task)
    return build_task_response(task)
