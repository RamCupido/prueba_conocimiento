
import os
from dotenv import load_dotenv

# Carga el archivo .env automáticamente
load_dotenv()

# Variables de la base de datos
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://sae_user:sae_local_dev_2026@localhost:5432/sae_proyectos_db"
)

# Ajuste para que SQLAlchemy use el driver psycopg
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)

# Variables para el token JWT
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "clave_secreta_desarrollo_sae")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "480"))
