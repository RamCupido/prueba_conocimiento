
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Project, Task, User
from app.auth import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    projects = db.query(Project).all()
    tasks = db.query(Task).all()
    total_users = db.query(User).count()

    # Contadores generales de proyectos
    total_projects = len(projects)
    active_projects = 0
    finished_projects = 0
    for p in projects:
        if p.status == "Finalizado":
            finished_projects += 1
        else:
            active_projects += 1

    # Contadores de tareas por estado
    tasks_by_status = {
        "Pendiente": 0,
        "En proceso": 0,
        "En revisión": 0,
        "Finalizada": 0
    }

    total_progress = 0
    for t in tasks:
        total_progress += t.progress
        if t.status in tasks_by_status:
            tasks_by_status[t.status] += 1

    total_tasks = len(tasks)
    overall_progress = 0.0
    if total_tasks > 0:
        overall_progress = round(total_progress / total_tasks, 2)

    # Lista de avance por cada proyecto (para el gráfico de barras en React)
    projects_progress = []
    for p in projects:
        project_tasks = [t for t in tasks if t.project_id == p.id]
        count = len(project_tasks)
        avg = 0.0
        completed = 0
        if count > 0:
            avg = round(sum(t.progress for t in project_tasks) / count, 2)
            completed = sum(1 for t in project_tasks if t.status == "Finalizada")

        projects_progress.append({
            "id": p.id,
            "name": p.name,
            "status": p.status,
            "tasks_count": count,
            "completed_tasks": completed,
            "progress": avg
        })

    # Formato cómodo para los gráficos del frontend
    status_chart = [
        {"name": "Pendiente", "value": tasks_by_status["Pendiente"]},
        {"name": "En proceso", "value": tasks_by_status["En proceso"]},
        {"name": "En revisión", "value": tasks_by_status["En revisión"]},
        {"name": "Finalizada", "value": tasks_by_status["Finalizada"]}
    ]

    return {
        "total_users": total_users,
        "total_projects": total_projects,
        "active_projects": active_projects,
        "finished_projects": finished_projects,
        "total_tasks": total_tasks,
        "overall_progress": overall_progress,
        "tasks_by_status": tasks_by_status,
        "status_chart": status_chart,
        "projects_progress": projects_progress
    }
