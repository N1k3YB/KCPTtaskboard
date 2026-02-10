from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from src.core.database import get_db
from src.schemas.user import UserCreate, User
from src.models.user import User as UserModel
from src.core.security import get_password_hash

router = APIRouter()


@router.post("/register", response_model=User)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    # Проверяем, не занято ли уже такое имя или email
    user = db.query(UserModel).filter(UserModel.username == user_in.username).first()
    if user:
        raise HTTPException(
            status_code=400,
            detail="Пользователь с таким именем уже существует",
        )
    user_by_email = db.query(UserModel).filter(UserModel.email == user_in.email).first()
    if user_by_email:
        raise HTTPException(
            status_code=400,
            detail="Пользователь с таким email уже существует",
        )

    user = UserModel(
        email=user_in.email,
        username=user_in.username,
        hashed_password=get_password_hash(user_in.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
