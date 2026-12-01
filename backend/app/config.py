
import os
from dotenv import load_dotenv

# Carga el archivo .env automáticamente
load_dotenv()

# Variables de la base de datos
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://administrator:admin123@localhost:5432/prueba_conociemiento_db"
)

# Ajuste para que SQLAlchemy use el driver psycopg
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)

# Variables para el token JWT
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "desarrollo_local_JWT")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
