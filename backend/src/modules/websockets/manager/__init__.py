from typing import List, Dict, Any, Optional
from fastapi import WebSocket
import json


class ConnectionManager:
    def __init__(self):
        # Список всех подключённых пользователей на каждой доске
        self.active_connections: Dict[int, List[Dict[str, Any]]] = {}
        # Кто сейчас работает с каким объектом (чтобы другие не мешали)
        self.active_focuses: Dict[int, Dict[str, str]] = {}

    async def connect(
        self, websocket: WebSocket, board_id: int, user_id: int, username: str
    ):
        await websocket.accept()
        if board_id not in self.active_connections:
            self.active_connections[board_id] = []
        self.active_connections[board_id].append(
            {"socket": websocket, "user_id": user_id, "username": username}
        )

    async def disconnect(self, websocket: WebSocket, board_id: int) -> List[str]:
        unfocused_objects = []
        if board_id in self.active_connections:
            user_conn = next(
                (
                    conn
                    for conn in self.active_connections[board_id]
                    if conn["socket"] == websocket
                ),
                None,
            )

            self.active_connections[board_id] = [
                conn
                for conn in self.active_connections[board_id]
                if conn["socket"] != websocket
            ]

            if not self.active_connections[board_id]:
                del self.active_connections[board_id]
                if board_id in self.active_focuses:
                    del self.active_focuses[board_id]
            elif user_conn:
                user_identifier = user_conn["username"]
                if board_id in self.active_focuses:
                    unfocused_objects = [
                        obj_id
                        for obj_id, owner in self.active_focuses[board_id].items()
                        if owner == user_identifier
                    ]
                    for obj_id in unfocused_objects:
                        del self.active_focuses[board_id][obj_id]

        return unfocused_objects

    def acquire_focus(
        self, board_id: int, object_id: str, user_identifier: str
    ) -> bool:
        if board_id not in self.active_focuses:
            self.active_focuses[board_id] = {}

        current_owner = self.active_focuses[board_id].get(object_id)
        if current_owner and current_owner != user_identifier:
            return False

        self.active_focuses[board_id][object_id] = user_identifier
        return True

    def release_focus(self, board_id: int, object_id: str, user_identifier: str):
        if board_id in self.active_focuses:
            current_owner = self.active_focuses[board_id].get(object_id)
            if current_owner == user_identifier:
                del self.active_focuses[board_id][object_id]

    def get_focus_owner(self, board_id: int, object_id: str) -> Optional[str]:
        if board_id in self.active_focuses:
            return self.active_focuses[board_id].get(object_id)
        return None

    async def broadcast(
        self, message: dict, board_id: int, exclude_socket: WebSocket = None
    ):
        if board_id in self.active_connections:
            payload = json.dumps(message)
            for connection in self.active_connections[board_id]:
                if exclude_socket and connection["socket"] == exclude_socket:
                    continue
                try:
                    await connection["socket"].send_text(payload)
                except Exception:
                    pass


manager = ConnectionManager()
