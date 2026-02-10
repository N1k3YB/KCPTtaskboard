from typing import Optional
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query, status
from sqlalchemy.orm import Session
from src.modules.websockets.manager import manager
from src.core.database import SessionLocal
from src.models.board import Board, CanvasObject, BoardAccess
from src.models.user import User
from src.schemas.board import CanvasObjectCreate, CanvasObjectUpdate
from src.core.config import settings
from jose import jwt, JWTError
from pydantic import ValidationError
import json
import uuid

router = APIRouter()


def get_user_from_token(token: str, db: Session) -> Optional[User]:
    if not token:
        return None
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        username: str = payload.get("sub")
        if username is None:
            return None
    except JWTError:
        return None

    user = db.query(User).filter(User.username == username).first()
    return user


@router.websocket("/ws/{board_id}")
async def websocket_endpoint(
    websocket: WebSocket, board_id: int, token: Optional[str] = Query(None)
):
    print(f"WS: Attempting connection to board {board_id}")
    db = SessionLocal()
    user = None
    try:
        if token:
            user = get_user_from_token(token, db)
            print(f"WS: User identified: {user.username if user else 'Invalid Token'}")
        else:
            print("WS: No token provided (Guest)")

        board = db.query(Board).filter(Board.id == board_id).first()
        if not board:
            print("WS: Board not found")
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

        can_edit = False
        has_access = False

        if user:
            if board.owner_id == user.id:
                has_access = True
                can_edit = True
            else:
                access = (
                    db.query(BoardAccess)
                    .filter(
                        BoardAccess.board_id == board_id, BoardAccess.user_id == user.id
                    )
                    .first()
                )
                if access:
                    has_access = True
                    can_edit = access.can_edit

        if not has_access and board.is_public:
            has_access = True
            pass

        if not has_access:
            print("WS: Access denied")
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

        user_id = user.id if user else 0
        username = user.username if user else f"Guest-{uuid.uuid4().hex[:6]}"

        print(f"WS: Connected {username} to board {board_id}. Can Edit: {can_edit}")

        await manager.connect(websocket, board_id, user_id, username)

        existing_objects = (
            db.query(CanvasObject).filter(CanvasObject.board_id == board_id).all()
        )
        initial_state = {
            "type": "INITIAL_STATE",
            "data": {
                "can_edit": can_edit,
                "objects": [
                    {
                        "id": obj.id,
                        "board_id": obj.board_id,
                        "type": obj.type,
                        "x": obj.x,
                        "y": obj.y,
                        "width": obj.width,
                        "height": obj.height,
                        "rotation": obj.rotation,
                        "content": obj.content,
                        "properties": obj.properties,
                        "z_index": obj.z_index,
                    }
                    for obj in existing_objects
                ],
            },
        }
        await websocket.send_text(json.dumps(initial_state))

        try:
            while True:
                data = await websocket.receive_text()

                if not can_edit:
                    continue

                try:
                    message = json.loads(data)
                except json.JSONDecodeError:
                    continue

                msg_type = message.get("type")
                payload = message.get("data")

                if not payload:
                    continue

                with SessionLocal() as inner_db:
                    response_message = None

                    try:
                        if msg_type == "CREATE_OBJECT":
                            print(f"WS: Creating object {payload.get('id')}")
                            obj_in = CanvasObjectCreate(**payload)

                            if obj_in.x < 0:
                                obj_in.x = 0
                            if obj_in.y < 0:
                                obj_in.y = 0
                            if obj_in.x > 1600:
                                obj_in.x = 1600
                            if obj_in.y > 900:
                                obj_in.y = 900

                            existing = (
                                inner_db.query(CanvasObject)
                                .filter(CanvasObject.id == obj_in.id)
                                .first()
                            )
                            if not existing:
                                obj = CanvasObject(
                                    id=obj_in.id,
                                    board_id=board_id,
                                    type=obj_in.type,
                                    x=obj_in.x,
                                    y=obj_in.y,
                                    width=obj_in.width,
                                    height=obj_in.height,
                                    rotation=obj_in.rotation,
                                    content=obj_in.content,
                                    properties=obj_in.properties,
                                    z_index=obj_in.z_index,
                                )
                                inner_db.add(obj)
                                inner_db.commit()
                                response_message = {
                                    "type": "OBJECT_CREATED",
                                    "data": payload,
                                    "user": username,
                                }

                        elif msg_type == "UPDATE_OBJECT":
                            obj_id = payload.get("id")

                            if obj_id:
                                focus_owner = manager.get_focus_owner(board_id, obj_id)
                                if focus_owner and focus_owner != username:
                                    continue

                                obj = (
                                    inner_db.query(CanvasObject)
                                    .filter(
                                        CanvasObject.id == obj_id,
                                        CanvasObject.board_id == board_id,
                                    )
                                    .first()
                                )
                                if obj:
                                    obj_in = CanvasObjectUpdate(**payload)
                                    update_data = obj_in.model_dump(exclude_unset=True)

                                    new_x = update_data.get("x", obj.x)
                                    new_y = update_data.get("y", obj.y)

                                    if new_x < 0:
                                        update_data["x"] = 0
                                    if new_y < 0:
                                        update_data["y"] = 0
                                    if new_x > 1600:
                                        update_data["x"] = 1600
                                    if new_y > 900:
                                        update_data["y"] = 900

                                    for key, value in update_data.items():
                                        setattr(obj, key, value)

                                    inner_db.commit()
                                    response_message = {
                                        "type": "OBJECT_UPDATED",
                                        "data": payload,
                                        "user": username,
                                    }

                        elif msg_type == "DELETE_OBJECT":
                            obj_id = payload.get("id")
                            print(f"WS: Deleting object {obj_id}")
                            if obj_id:
                                focus_owner = manager.get_focus_owner(board_id, obj_id)
                                if focus_owner and focus_owner != username:
                                    continue

                                obj = (
                                    inner_db.query(CanvasObject)
                                    .filter(
                                        CanvasObject.id == obj_id,
                                        CanvasObject.board_id == board_id,
                                    )
                                    .first()
                                )
                                if obj:
                                    inner_db.delete(obj)
                                    inner_db.commit()
                                    response_message = {
                                        "type": "OBJECT_DELETED",
                                        "data": {"id": obj_id},
                                        "user": username,
                                    }

                        elif msg_type == "FOCUS":
                            obj_id = payload.get("id")
                            if obj_id:
                                if manager.acquire_focus(board_id, obj_id, username):
                                    response_message = {
                                        "type": "OBJECT_FOCUSED",
                                        "data": payload,
                                        "user": username,
                                    }

                        elif msg_type == "UNFOCUS":
                            obj_id = payload.get("id")
                            if obj_id:
                                manager.release_focus(board_id, obj_id, username)
                                response_message = {
                                    "type": "OBJECT_UNFOCUSED",
                                    "data": payload,
                                    "user": username,
                                }

                        elif msg_type == "DRAG_PREVIEW":
                            # Показываем другим пользователям, что кто-то двигает объект
                            # (без сохранения — сохранится, когда отпустят)
                            obj_id = payload.get("id")
                            if obj_id:
                                focus_owner = manager.get_focus_owner(board_id, obj_id)
                                if focus_owner == username:
                                    response_message = {
                                        "type": "OBJECT_DRAG_PREVIEW",
                                        "data": payload,
                                        "user": username,
                                    }

                    except ValidationError as e:
                        print(f"WS: Validation Error: {e}")
                        continue
                    except Exception as e:
                        print(f"WS: DB/Logic Error: {e}")
                        continue

                    if response_message:
                        await manager.broadcast(
                            response_message, board_id, exclude_socket=websocket
                        )

        except WebSocketDisconnect:
            print(f"WS: Disconnected {username}")
            unfocused = await manager.disconnect(websocket, board_id)
            for obj_id in unfocused:
                await manager.broadcast(
                    {
                        "type": "OBJECT_UNFOCUSED",
                        "data": {"id": obj_id},
                        "user": username,
                    },
                    board_id,
                )
        except Exception as e:
            print(f"WS: Connection Error: {e}")
            await manager.disconnect(websocket, board_id)
    finally:
        db.close()
