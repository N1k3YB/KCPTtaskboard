from typing import List, Optional, Dict, Any
from pydantic import BaseModel, field_validator
from datetime import datetime


class CanvasObjectBase(BaseModel):
    type: str
    x: int
    y: int
    width: Optional[int] = None
    height: Optional[int] = None
    rotation: int = 0
    content: Optional[str] = None
    properties: Dict[str, Any] = {}
    z_index: int = 0

    @field_validator("x", "y", "width", "height", "rotation", "z_index", mode="before")
    @classmethod
    def round_numbers(cls, v):
        # Если пришло дробное число — округляем до целого
        if v is not None and isinstance(v, (float, int)):
            return int(round(v))
        return v


class CanvasObjectCreate(CanvasObjectBase):
    id: Optional[str] = None


class CanvasObjectUpdate(BaseModel):
    x: Optional[int] = None
    y: Optional[int] = None
    width: Optional[int] = None
    height: Optional[int] = None
    rotation: Optional[int] = None
    content: Optional[str] = None
    properties: Optional[Dict[str, Any]] = None
    z_index: Optional[int] = None

    @field_validator("x", "y", "width", "height", "rotation", "z_index", mode="before")
    @classmethod
    def round_numbers(cls, v):
        # Если пришло дробное число — округляем до целого
        if v is not None and isinstance(v, (float, int)):
            return int(round(v))
        return v


class CanvasObject(CanvasObjectBase):
    id: str
    board_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class BoardAccessBase(BaseModel):
    can_edit: bool = True


class BoardAccessCreate(BaseModel):
    email: str
    can_edit: bool = True


class BoardAccess(BoardAccessBase):
    id: int
    board_id: int
    user_id: int

    class Config:
        from_attributes = True


class BoardLikeBase(BaseModel):
    pass


class BoardLike(BoardLikeBase):
    id: int
    board_id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True


class BoardBase(BaseModel):
    title: str
    description: Optional[str] = None
    is_public: bool = False


class BoardCreate(BoardBase):
    pass


class BoardUpdate(BoardBase):
    title: Optional[str] = None
    description: Optional[str] = None
    is_public: Optional[bool] = None


class Board(BoardBase):
    id: int
    owner_id: int
    public_hash: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    objects: List[CanvasObject] = []
    likes_count: int = 0

    class Config:
        from_attributes = True


class BoardSummary(BaseModel):
    id: int
    title: Optional[str] = "Untitled"
    description: Optional[str] = None
    is_public: Optional[bool] = False
    owner_id: Optional[int] = None
    owner_username: Optional[str] = None
    public_hash: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    likes_count: Optional[int] = 0
    is_liked: bool = False

    class Config:
        from_attributes = True


class BoardDetail(Board):
    shared_with: List[BoardAccess] = []
