from sqlalchemy import (
    Column,
    Integer,
    String,
    ForeignKey,
    DateTime,
    Text,
    Boolean,
    JSON,
)
from sqlalchemy.orm import relationship
from src.core.database import Base
from datetime import datetime
import uuid


class Board(Base):
    __tablename__ = "boards"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True, nullable=False)
    description = Column(String, nullable=True)
    owner_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Если включено — доску видят все в галерее, и любой может открыть её по ссылке (но только смотреть)
    is_public = Column(Boolean, default=False)
    # Уникальный код в ссылке, по которой можно открыть доску
    public_hash = Column(
        String,
        unique=True,
        index=True,
        nullable=False,
        default=lambda: str(uuid.uuid4()),
    )

    owner = relationship("src.models.user.User", back_populates="boards")
    objects = relationship(
        "CanvasObject", back_populates="board", cascade="all, delete-orphan"
    )
    shared_with = relationship(
        "BoardAccess", back_populates="board", cascade="all, delete-orphan"
    )
    likes = relationship(
        "BoardLike", back_populates="board", cascade="all, delete-orphan"
    )

    @property
    def likes_count(self):
        return len(self.likes)


class CanvasObject(Base):
    __tablename__ = "canvas_objects"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    board_id = Column(Integer, ForeignKey("boards.id"), nullable=False)
    # Тип фигуры: текст, картинка, прямоугольник, круг или линия
    type = Column(String, nullable=False)

    x = Column(Integer, default=0)
    y = Column(Integer, default=0)
    width = Column(Integer, nullable=True)
    height = Column(Integer, nullable=True)
    rotation = Column(Integer, default=0)

    content = Column(Text, nullable=True)
    properties = Column(JSON, default={})

    z_index = Column(Integer, default=0)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    board = relationship("Board", back_populates="objects")


class BoardAccess(Base):
    __tablename__ = "board_access"

    id = Column(Integer, primary_key=True, index=True)
    board_id = Column(Integer, ForeignKey("boards.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    can_edit = Column(Boolean, default=True)

    board = relationship("Board", back_populates="shared_with")
    user = relationship("src.models.user.User", back_populates="shared_boards")


class BoardLike(Base):
    __tablename__ = "board_likes"

    id = Column(Integer, primary_key=True, index=True)
    board_id = Column(Integer, ForeignKey("boards.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    board = relationship("Board", back_populates="likes")
    user = relationship("src.models.user.User", back_populates="liked_boards")
