
import os
import sys

# Asegurar que Python encuentre el paquete "app" dentro de backend/
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

# Usar SQLite en archivo temporal ANTES de importar app.main para no depender de Docker en pytest
TEST_DB_PATH = os.path.join(os.path.dirname(__file__), "test_sae.db")
if os.path.exists(TEST_DB_PATH):
    os.remove(TEST_DB_PATH)

os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH}"

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


# Función auxiliar para iniciar sesión como admin y devolver las cabeceras con el token JWT
def get_admin_headers():
    response = client.post(
        "/api/auth/login",
        json={"username": "admin", "password": "admin123"}
    )
    assert response.status_code == 200
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


# Prueba 1: Autenticación y protección de rutas
def test_login_and_protected_route():
    # Sin token debe devolver 403 o 401
    no_auth = client.get("/api/projects")
    assert no_auth.status_code in [401, 403]

    # Login con contraseña incorrecta debe devolver 401
    bad_login = client.post(
        "/api/auth/login",
        json={"username": "admin", "password": "clave_incorrecta"}
    )
    assert bad_login.status_code == 401

    # Login correcto
    headers = get_admin_headers()
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["username"] == "admin"


# Prueba 2 (Punto 8 del PDF): Crear un proyecto y agregar al menos dos integrantes
def test_create_project_and_add_two_members():
    headers = get_admin_headers()

    # Crear proyecto
    project_res = client.post(
        "/api/projects",
        headers=headers,
        json={
            "name": "Acreditación ISO/IEC 17025",
            "description": "Proyecto de evaluación de laboratorios de ensayo.",
            "start_date": "2026-01-10",
            "end_date": "2026-06-30"
        }
    )
    assert project_res.status_code == 201
    project_id = project_res.json()["id"]

    # Obtener los usuarios disponibles (los 3 usuarios iniciales: admin, cmorales, agomez)
    users_res = client.get("/api/users", headers=headers)
    assert users_res.status_code == 200
    users = users_res.json()
    assert len(users) >= 3

    # Agregar 2 integrantes al proyecto
    member1 = client.post(
        f"/api/projects/{project_id}/members",
        headers=headers,
        json={"user_id": users[1]["id"], "member_role": "Líder Técnico"}
    )
    assert member1.status_code == 201

    member2 = client.post(
        f"/api/projects/{project_id}/members",
        headers=headers,
        json={"user_id": users[2]["id"], "member_role": "Evaluador"}
    )
    assert member2.status_code == 201

    # Verificar que el proyecto ahora tiene 2 integrantes
    members_res = client.get(f"/api/projects/{project_id}/members", headers=headers)
    assert members_res.status_code == 200
    assert len(members_res.json()) == 2


# Prueba 3 (Puntos 9, 10 y 11 del PDF): Crear tareas, cambiar estado/avance y aplicar filtros
def test_tasks_tracking_and_filters():
    headers = get_admin_headers()

    # Crear proyecto para las tareas
    project_id = client.post(
        "/api/projects",
        headers=headers,
        json={
            "name": "Auditoría de Calidad 2026",
            "description": "Revisión documental y auditoría interna.",
            "start_date": "2026-02-01",
            "end_date": "2026-08-01"
        }
    ).json()["id"]

    users = client.get("/api/users", headers=headers).json()
    user_id = users[1]["id"]
    non_member_id = users[2]["id"]

    # Agregar solo a user_id como integrante del proyecto
    add_member = client.post(
        f"/api/projects/{project_id}/members",
        headers=headers,
        json={"user_id": user_id, "member_role": "Evaluador"}
    )
    assert add_member.status_code == 201

    # Intentar asignar una tarea a alguien que NO es integrante del proyecto -> DEBE FALLAR (400)
    not_member_task = client.post(
        "/api/tasks",
        headers=headers,
        json={
            "title": "Tarea para no integrante",
            "description": "Debe ser rechazada",
            "project_id": project_id,
            "responsible_id": non_member_id,
            "status": "Pendiente",
            "progress": 0
        }
    )
    assert not_member_task.status_code == 400

    # Crear tarea 1 con un integrante válido del proyecto
    task1 = client.post(
        "/api/tasks",
        headers=headers,
        json={
            "title": "Revisar manual de calidad",
            "description": "Validar capítulos 1 al 5",
            "project_id": project_id,
            "responsible_id": user_id,
            "status": "Pendiente",
            "progress": 0
        }
    )
    assert task1.status_code == 201
    task1_data = task1.json()
    assert task1_data["created_at"] is not None
    assert task1_data["updated_at"] is not None

    # Cambiar estado y porcentaje de avance (Punto 10)
    tracking_res = client.patch(
        f"/api/tasks/{task1_data['id']}/tracking",
        headers=headers,
        json={"status": "En proceso", "progress": 60}
    )
    assert tracking_res.status_code == 200
    assert tracking_res.json()["status"] == "En proceso"
    assert tracking_res.json()["progress"] == 60

    # Validar que no acepte un porcentaje fuera de 0..100 (Regla 5)
    invalid_progress = client.patch(
        f"/api/tasks/{task1_data['id']}/tracking",
        headers=headers,
        json={"status": "En proceso", "progress": 150}
    )
    assert invalid_progress.status_code == 422

    # Validar que no acepte un estado no permitido (Regla 4)
    invalid_status = client.patch(
        f"/api/tasks/{task1_data['id']}/tracking",
        headers=headers,
        json={"status": "Cancelada", "progress": 50}
    )
    assert invalid_status.status_code == 400

    # Aplicar filtros en el listado de tareas (Punto 11)
    filtered = client.get(
        f"/api/tasks?project_id={project_id}&status=En proceso",
        headers=headers
    )
    assert filtered.status_code == 200
    assert len(filtered.json()) == 1
    assert filtered.json()[0]["title"] == "Revisar manual de calidad"


# Prueba 4 (Regla 6 y Punto 12 del PDF): Impedir finalizar proyecto con tareas sin completar
def test_cannot_finalize_project_with_incomplete_tasks():
    headers = get_admin_headers()

    # Crear proyecto
    project_id = client.post(
        "/api/projects",
        headers=headers,
        json={
            "name": "Proyecto con Regla de Cierre",
            "description": "Prueba de bloqueo al intentar finalizar.",
            "start_date": "2026-03-01",
            "end_date": "2026-09-01"
        }
    ).json()["id"]

    users = client.get("/api/users", headers=headers).json()
    user_id = users[1]["id"]

    # Agregar a user_id como integrante del proyecto antes de asignarle la tarea
    client.post(
        f"/api/projects/{project_id}/members",
        headers=headers,
        json={"user_id": user_id, "member_role": "Responsable"}
    )

    # Crear una tarea en estado "En revisión"
    task_id = client.post(
        "/api/tasks",
        headers=headers,
        json={
            "title": "Informe final de acreditación",
            "description": "Pendiente de firma",
            "project_id": project_id,
            "responsible_id": user_id,
            "status": "En revisión",
            "progress": 90
        }
    ).json()["id"]

    # Intentar finalizar el proyecto -> DEBE FALLAR con 400
    blocked_res = client.patch(f"/api/projects/{project_id}/finalize", headers=headers)
    assert blocked_res.status_code == 400
    assert "No se puede finalizar el proyecto" in blocked_res.json()["detail"]

    # Ahora finalizamos la tarea (100% y estado "Finalizada")
    finish_task = client.patch(
        f"/api/tasks/{task_id}/tracking",
        headers=headers,
        json={"status": "Finalizada", "progress": 100}
    )
    assert finish_task.status_code == 200

    # Intentar finalizar el proyecto nuevamente -> AHORA SÍ DEBE PERMITIRLO (200)
    ok_res = client.patch(f"/api/projects/{project_id}/finalize", headers=headers)
    assert ok_res.status_code == 200
    assert ok_res.json()["status"] == "Finalizado"
