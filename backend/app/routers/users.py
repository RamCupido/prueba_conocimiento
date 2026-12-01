
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas import UserCreate, UserUpdate, UserOut
from app.auth import get_current_user, require_admin, hash_password

router = APIRouter(prefix="/api/users", tags=["Usuarios"])


# Listar todos los usuarios
@router.get("", response_model=List[UserOut])
def list_users(
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(User)

    if search:
        text = f"%{search}%"
        query = query.filter(
            (User.username.ilike(text)) |
            (User.full_name.ilike(text)) |
            (User.email.ilike(text))
        )

    return query.order_by(User.id.asc()).all()


# Consultar un usuario por su ID
@router.get("/{user_id}", response_model=UserOut)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return user


# Registrar un nuevo usuario
@router.post("", response_model=UserOut, status_code=201)
def create_user(
    data: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    # Verificar que no se repita el username
    existing_user = db.query(User).filter(User.username == data.username).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="El nombre de usuario ya existe")

    # Verificar que no se repita el correo
    existing_email = db.query(User).filter(User.email == data.email).first()
    if existing_email:
        raise HTTPException(status_code=400, detail="El correo electrónico ya está registrado")

    if data.role not in ["admin", "member"]:
        raise HTTPException(status_code=400, detail="El rol debe ser 'admin' o 'member'")

    new_user = User(
        username=data.username,
        full_name=data.full_name,
        email=data.email,
        hashed_password=hash_password(data.password),
        role=data.role,
        is_active=data.is_active
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


# Editar un usuario existente
@router.put("/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    if data.full_name is not None:
        user.full_name = data.full_name

    if data.email is not None:
        email_taken = db.query(User).filter(User.email == data.email, User.id != user_id).first()
        if email_taken:
            raise HTTPException(status_code=400, detail="El correo ya pertenece a otro usuario")
        user.email = data.email

    if data.role is not None:
        if data.role not in ["admin", "member"]:
            raise HTTPException(status_code=400, detail="El rol debe ser 'admin' o 'member'")
        user.role = data.role

    if data.is_active is not None:
        user.is_active = data.is_active

    if data.password:
        user.hashed_password = hash_password(data.password)

    db.commit()
    db.refresh(user)
    return user
