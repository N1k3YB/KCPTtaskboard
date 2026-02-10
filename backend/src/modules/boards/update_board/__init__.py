from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from src.core.database import get_db
from src.modules.auth.deps import get_current_user
from src.models.user import User
from src.models.board import Board
from src.schemas.board import BoardUpdate, Board as BoardSchema

router = APIRouter()


@router.put("/{board_id}", response_model=BoardSchema)
def update_board(
    board_id: int,
    board_in: BoardUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    board = (
        db.query(Board)
        .filter(Board.id == board_id, Board.owner_id == current_user.id)
        .first()
    )
    if not board:
        raise HTTPException(status_code=404, detail="Доска не найдена")

    if board_in.title is not None:
        board.title = board_in.title
    if board_in.description is not None:
        board.description = board_in.description
    if board_in.is_public is not None:
        board.is_public = board_in.is_public

    db.commit()
    db.refresh(board)
    return board
