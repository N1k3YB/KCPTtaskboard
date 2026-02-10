from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, Query, Header
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, case
from src.core.database import get_db
from src.models.board import Board, BoardLike
from src.models.user import User
from src.schemas.board import BoardSummary
from jose import jwt, JWTError
from src.core.config import settings

router = APIRouter()


def get_optional_current_user(
    authorization: Optional[str] = Header(None), db: Session = Depends(get_db)
) -> Optional[User]:
    """Пытаемся определить, кто зашёл (если пользователь вошёл в аккаунт)"""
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


@router.get("/public")
def get_public_boards(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    sort_by_likes: bool = Query(False),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    # Получаем все публичные доски и считаем, сколько лайков у каждой
    likes_count_subquery = (
        db.query(BoardLike.board_id, func.count(BoardLike.id).label("likes_count"))
        .group_by(BoardLike.board_id)
        .subquery()
    )

    # Узнаём, какие доски лайкнул текущий пользователь (чтобы подсветить сердечко)
    user_liked_board_ids = set()
    if current_user:
        user_likes = (
            db.query(BoardLike.board_id)
            .filter(BoardLike.user_id == current_user.id)
            .all()
        )
        user_liked_board_ids = {like.board_id for like in user_likes}

    query = (
        db.query(
            Board.id,
            Board.title,
            Board.description,
            Board.is_public,
            Board.owner_id,
            User.username,
            Board.public_hash,
            Board.created_at,
            Board.updated_at,
            func.coalesce(likes_count_subquery.c.likes_count, 0).label("likes_count"),
        )
        .outerjoin(User, Board.owner_id == User.id)
        .outerjoin(likes_count_subquery, Board.id == likes_count_subquery.c.board_id)
        .filter(Board.is_public == True)
    )

    if sort_by_likes:
        query = query.order_by(desc("likes_count"))
    else:
        query = query.order_by(desc(Board.created_at))

    results = query.offset(skip).limit(limit).all()

    # Собираем данные в удобный формат для отправки на сайт
    boards = []
    for row in results:
        boards.append(
            {
                "id": row.id,
                "title": str(row.title) if row.title else "Untitled",
                "description": str(row.description) if row.description else None,
                "is_public": bool(row.is_public)
                if row.is_public is not None
                else False,
                "owner_id": row.owner_id,
                "owner_username": row.username,
                "public_hash": row.public_hash,
                "created_at": row.created_at,
                "updated_at": row.updated_at,
                "likes_count": int(row.likes_count)
                if row.likes_count is not None
                else 0,
                "is_liked": row.id in user_liked_board_ids,
            }
        )

    return boards
