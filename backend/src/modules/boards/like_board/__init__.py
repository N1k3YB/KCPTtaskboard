from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from src.core.database import get_db
from src.modules.auth.deps import get_current_user
from src.models.user import User
from src.models.board import Board, BoardLike

router = APIRouter()

@router.post("/{board_id}/like")
def like_board(
    board_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    board = db.query(Board).filter(Board.id == board_id).first()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
        
    if not board.is_public:
         pass

    existing_like = db.query(BoardLike).filter(
        BoardLike.board_id == board_id,
        BoardLike.user_id == current_user.id
    ).first()

    if existing_like:
        db.delete(existing_like)
        db.commit()
        return {"message": "Unliked", "liked": False}
    else:
        new_like = BoardLike(board_id=board_id, user_id=current_user.id)
        db.add(new_like)
        db.commit()
        return {"message": "Liked", "liked": True}
