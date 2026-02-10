from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from src.core.database import get_db
from src.modules.auth.deps import get_current_user
from src.models.user import User
from src.models.board import Board, BoardAccess
from src.schemas.board import BoardAccessCreate

router = APIRouter()

@router.post("/{board_id}/share")
def share_board(
    board_id: int,
    access_data: BoardAccessCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    board = db.query(Board).filter(Board.id == board_id, Board.owner_id == current_user.id).first()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found or you are not the owner")

    user_to_share = db.query(User).filter(User.email == access_data.email).first()
    if not user_to_share:
        raise HTTPException(status_code=404, detail="User with this email not found")

    if user_to_share.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot share board with yourself")

    existing_access = db.query(BoardAccess).filter(
        BoardAccess.board_id == board_id,
        BoardAccess.user_id == user_to_share.id
    ).first()

    if existing_access:
        existing_access.can_edit = access_data.can_edit
        db.commit()
        return {"message": "Access updated"}

    new_access = BoardAccess(
        board_id=board_id,
        user_id=user_to_share.id,
        can_edit=access_data.can_edit
    )
    db.add(new_access)
    db.commit()

    return {"message": "Board shared successfully"}
