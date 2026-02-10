from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session, joinedload
from typing import Optional
from src.core.database import get_db
from src.models.board import Board, BoardAccess
from src.models.user import User
from src.schemas.board import BoardDetail
from jose import jwt, JWTError
from src.core.config import settings

router = APIRouter()


def get_optional_current_user(
    authorization: Optional[str] = Header(None), db: Session = Depends(get_db)
) -> Optional[User]:
    if not authorization:
        return None

    try:
        scheme, token = authorization.split()
        if scheme.lower() != "bearer":
            return None

        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        username: str = payload.get("sub")
        if username is None:
            return None

        user = db.query(User).filter(User.username == username).first()
        return user
    except (ValueError, JWTError):
        return None


@router.get("/board/{hash}", response_model=BoardDetail)
def get_board_by_hash(
    hash: str,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    """
    Открываем доску по ссылке.
    Публичную доску может посмотреть кто угодно.
    Приватную — только создатель и те, кого он пригласил.
    """
    board = (
        db.query(Board)
        .options(joinedload(Board.objects))
        .filter(Board.public_hash == hash)
        .first()
    )

    if not board:
        raise HTTPException(status_code=404, detail="Доска не найдена")

    has_access = False

    # Публичную доску может открыть кто угодно
    if board.is_public:
        has_access = True

    # Если пользователь вошёл в аккаунт — проверяем его права
    if current_user:
        # Создатель доски всегда имеет доступ
        if board.owner_id == current_user.id:
            has_access = True
        else:
            # Проверяем, не приглашён ли этот пользователь на доску
            access = (
                db.query(BoardAccess)
                .filter(
                    BoardAccess.board_id == board.id,
                    BoardAccess.user_id == current_user.id,
                )
                .first()
            )
            if access:
                has_access = True

    if not has_access:
        raise HTTPException(status_code=403, detail="Доступ запрещён. Доска приватная.")

    return board
