# Sistema de Gestión de Proyectos y Tareas - SAE

Aplicación web desarrollada para la evaluación técnica del **Servicio de Acreditación Ecuatoriano (SAE)** que permite administrar proyectos, asignar integrantes y responsables, registrar tareas, controlar estados y porcentajes de avance, y visualizar indicadores en un dashboard.

---

## 1. Tecnologías Utilizadas

- **Backend:** Python 3.13, FastAPI, SQLAlchemy (ORM), Pydantic, PyJWT, bcrypt, Pytest.
- **Frontend:** React 19 (Vite), React Router, Axios, Recharts, CSS responsivo.
- **Base de Datos:** PostgreSQL 16 ejecutado en Docker (`docker-compose.yml`).
- **Documentación API:** Swagger / OpenAPI autogenerado por FastAPI (`/docs`).

---

## 2. Arquitectura del Proyecto

El sistema utiliza una **arquitectura Cliente–Servidor en 3 capas** (React → API REST FastAPI → PostgreSQL) organizada de forma modular:

```text
├── docker-compose.yml          # Contenedor de PostgreSQL 16
├── .env.example                # Plantilla de variables de entorno (sin credenciales reales)
├── database/
│   └── init.sql                # Script SQL con las 4 tablas, restricciones y trigger
├── backend/
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py             # Punto de entrada FastAPI y carga de usuarios iniciales
│   │   ├── config.py           # Lectura de variables de entorno (.env)
│   │   ├── database.py         # Conexión y sesión de SQLAlchemy
│   │   ├── models.py           # Modelos ORM (users, projects, project_members, tasks)
│   │   ├── schemas.py          # Validaciones de entrada/salida con Pydantic
│   │   ├── auth.py             # Hash bcrypt, tokens JWT y control de roles
│   │   └── routers/
│   │       ├── auth.py         # Login y usuario actual
│   │       ├── users.py        # CRUD de usuarios
│   │       ├── projects.py     # CRUD de proyectos, integrantes y regla de finalización
│   │       ├── tasks.py        # CRUD de tareas, filtros y seguimiento
│   │       └── dashboard.py    # Estadísticas e indicadores
│   └── tests/
│       └── test_business_rules.py  # Pruebas automatizadas con Pytest
└── frontend/
    ├── package.json
    └── src/
        ├── api/axios.js        # Cliente HTTP con interceptor JWT
        ├── components/Layout.jsx
        └── pages/
            ├── LoginPage.jsx
            ├── DashboardPage.jsx
            ├── UsersPage.jsx
            ├── ProjectsPage.jsx
            └── TasksPage.jsx
```

---

## 3. Requisitos Previos

- **Docker Desktop** (para levantar PostgreSQL).
- **Python 3.10+** (probado con Python 3.13).
- **Node.js 18+** y **npm** (probado con Node.js 22).
- **Git**.

---

## 4. Instalación y Configuración Paso a Paso

### Paso 1: Configurar variables de entorno
Copie la plantilla `.env.example` en la raíz del proyecto y cree su archivo `.env` local:

```powershell
Copy-Item .env.example .env
```

Edite `.env` y coloque sus credenciales locales de PostgreSQL y clave secreta JWT.

### Paso 2: Levantar la base de datos PostgreSQL (Docker)
Desde la raíz del proyecto ejecute:

```powershell
docker compose up -d
```

Al iniciar por primera vez, Docker ejecutará automáticamente el script `database/init.sql`, creando las 4 tablas (`users`, `projects`, `project_members`, `tasks`), sus claves foráneas, restricciones `CHECK` y el trigger de actualización de `updated_at`.

### Paso 3: Configurar y ejecutar el Backend (FastAPI)
Desde la raíz del proyecto:

```powershell
python -m venv backend/.venv
.\backend\.venv\Scripts\pip.exe install -r backend/requirements.txt
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --reload
```

- API disponible en: `http://localhost:8000`
- Documentación Swagger/OpenAPI: `http://localhost:8000/docs`

### Paso 4: Configurar y ejecutar el Frontend (React)
En otra terminal, desde la raíz del proyecto:

```powershell
cd frontend
npm install
npm run dev
```

- Aplicación web disponible en: `http://localhost:5173`

---

## 5. Credenciales de Prueba Iniciales

Al arrancar el backend por primera vez con la tabla `users` vacía, se crean automáticamente 3 usuarios de prueba:

| Usuario | Contraseña | Rol | Descripción |
| :--- | :--- | :--- | :--- |
| `admin` | `admin123` | `admin` | Acceso completo (incluye crear y editar usuarios) |
| `rriofrio` | `ram12345` | `member` | Integrante / Responsable de tareas |
| `pperez` | `pepito12345` | `member` | Integrante / Responsable de tareas |

---

## 6. Reglas de Negocio Implementadas

1. **Proyectos completos:** Todo proyecto exige nombre, descripción, fecha de inicio y fecha de finalización (validando que `end_date >= start_date`).
2. **Múltiples integrantes:** Relación muchos-a-muchos mediante `project_members` sin duplicados por proyecto.
3. **Pertenencia y responsable:** Cada tarea pertenece obligatoriamente a un proyecto y tiene un usuario responsable.
4. **Estados permitidos de tareas:** Únicamente `Pendiente`, `En proceso`, `En revisión` y `Finalizada`.
5. **Porcentaje de avance:** Validado entre `0` y `100` en base de datos, backend y frontend.
6. **Bloqueo al finalizar proyecto:** El backend impide marcar un proyecto como `Finalizado` (HTTP `400 Bad Request`) si mantiene al menos una tarea en estado `Pendiente`, `En proceso` o `En revisión`.
7. **Auditoría de fechas en tareas:** Registro automático de `created_at` y `updated_at` en cada creación y modificación.

---

## 7. Ejecución de Pruebas Automatizadas

Para verificar las reglas de negocio y flujos principales con **Pytest**, ejecute desde la raíz del proyecto:

```powershell
.\backend\.venv\Scripts\pytest.exe backend/tests -v
```

Las pruebas validan:
- Login con JWT y protección de endpoints sin autenticación.
- Creación de proyecto y asignación de 2 integrantes.
- Creación de tareas, cambio de estado/porcentaje de avance, validación de rangos y aplicación de filtros.
- Bloqueo HTTP `400` al intentar finalizar un proyecto con tareas incompletas, y cierre exitoso (`200`) cuando todas están en estado `Finalizada`.
