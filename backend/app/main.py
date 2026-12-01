
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine, SessionLocal
from app.models import User
from app.auth import hash_password
from app.routers import auth, users, projects, tasks, dashboard

# Crear las tablas en la base de datos si no existen
Base.metadata.create_all(bind=engine)


def create_initial_users():
    db = SessionLocal()
    try:
        # Si ya hay usuarios en la tabla, no hacemos nada
        if db.query(User).count() == 0:
            admin_user = User(
                username="admin",
                full_name="Administrador SAE",
                email="admin@sae.gob.ec",
                hashed_password=hash_password("admin123"),
                role="admin",
                is_active=True
            )
            member_1 = User(
                username="cmorales",
                full_name="Carlos Morales",
                email="cmorales@sae.gob.ec",
                hashed_password=hash_password("sae12345"),
                role="member",
                is_active=True
            )
            member_2 = User(
                username="agomez",
                full_name="Ana Gómez",
                email="agomez@sae.gob.ec",
                hashed_password=hash_password("sae12345"),
                role="member",
                is_active=True
            )
            db.add_all([admin_user, member_1, member_2])
            db.commit()
    finally:
        db.close()


# Ejecutar la carga de usuarios iniciales
create_initial_users()

# Inicializar la aplicación FastAPI
app = FastAPI(
    title="Sistema de Gestión de Proyectos y Tareas - SAE",
    description="API REST desarrollada con FastAPI y PostgreSQL para la prueba técnica.",
    version="1.0.0"
)

# Configurar CORS para que el frontend en React (puerto 5173) pueda conectarse
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(projects.router)
app.include_router(tasks.router)
app.include_router(dashboard.router)


@app.get("/api/health", tags=["Salud"])
def health_check():
    return {"status": "ok", "message": "API funcionando correctamente"}
