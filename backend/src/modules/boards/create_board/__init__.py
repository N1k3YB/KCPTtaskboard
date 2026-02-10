from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from src.core.database import get_db
from src.modules.auth.deps import get_current_user
from src.models.user import User
from src.models.board import Board
from src.schemas.board import BoardCreate, Board as BoardSchema
import uuid

router = APIRouter()

@router.post("/", response_model=BoardSchema)
def create_board(
    board_in: BoardCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    board = Board(
        title=board_in.title,
        description=board_in.description,
        owner_id=current_user.id,
        is_public=board_in.is_public
    )
    
    if board.is_public:
        board.generate_public_gallery_hash()

    db.add(board)
    db.commit()
    db.refresh(board)
    return board
