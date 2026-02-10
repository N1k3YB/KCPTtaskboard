from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from src.core.database import get_db
from src.modules.auth.deps import get_current_user
from src.models.user import User
from src.models.board import Board, BoardAccess
from src.schemas.board import BoardSummary, Board as BoardSchema

router = APIRouter()

@router.get("/", response_model=List[BoardSummary])
def get_boards(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    boards = db.query(Board).outerjoin(BoardAccess).filter(
        or_(
            Board.owner_id == current_user.id,
            BoardAccess.user_id == current_user.id
        )
    ).distinct().offset(skip).limit(limit).all()
    
    return boards

@router.get("/{board_id}", response_model=BoardSchema)
def get_board(
    board_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    board = db.query(Board).outerjoin(BoardAccess).filter(
        Board.id == board_id,
        or_(
            Board.owner_id == current_user.id,
            BoardAccess.user_id == current_user.id
        )
    ).first()
    
    if not board:
        raise HTTPException(status_code=404, detail="Board not found or access denied")
    return board
