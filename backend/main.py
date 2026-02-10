from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from src.core.config import settings
from src.core.database import Base, engine

# Подключаем таблицы пользователей и досок к базе данных
from src.models import user, board

from src.modules.auth.register import router as register_router
from src.modules.auth.login import router as login_router
from src.modules.boards.create_board import router as create_board_router
from src.modules.boards.get_boards import router as get_boards_router
from src.modules.boards.update_board import router as update_board_router
from src.modules.boards.delete_board import router as delete_board_router
from src.modules.boards.share_board import router as share_board_router
from src.modules.boards.public_boards import router as public_boards_router
from src.modules.boards.like_board import router as like_board_router
from src.modules.boards.get_board_by_hash import router as get_board_by_hash_router
from src.modules.websockets.endpoint import router as ws_router

Base.metadata.create_all(bind=engine)


def create_application() -> FastAPI:
    application = FastAPI(
        title=settings.PROJECT_NAME, openapi_url=f"{settings.API_V1_STR}/openapi.json"
    )

    origins = ["*"]
    application.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Вход и регистрация
    application.include_router(
        register_router, prefix=f"{settings.API_V1_STR}/auth", tags=["auth"]
    )
    application.include_router(
        login_router, prefix=f"{settings.API_V1_STR}/auth", tags=["auth"]
    )

    # Работа с досками (создание, просмотр, удаление, лайки и т.д.)
    application.include_router(
        public_boards_router, prefix=f"{settings.API_V1_STR}/boards", tags=["boards"]
    )
    application.include_router(
        create_board_router, prefix=f"{settings.API_V1_STR}/boards", tags=["boards"]
    )
    application.include_router(
        get_boards_router, prefix=f"{settings.API_V1_STR}/boards", tags=["boards"]
    )
    application.include_router(
        update_board_router, prefix=f"{settings.API_V1_STR}/boards", tags=["boards"]
    )
    application.include_router(
        delete_board_router, prefix=f"{settings.API_V1_STR}/boards", tags=["boards"]
    )
    application.include_router(
        share_board_router, prefix=f"{settings.API_V1_STR}/boards", tags=["boards"]
    )
    application.include_router(
        like_board_router, prefix=f"{settings.API_V1_STR}/boards", tags=["boards"]
    )
    application.include_router(
        get_board_by_hash_router, prefix=f"{settings.API_V1_STR}", tags=["boards"]
    )

    # Связь в реальном времени (когда несколько человек работают на одной доске одновременно)
    application.include_router(ws_router, tags=["websockets"])

    return application


app = create_application()


@app.get("/")
async def root():
    return {"message": "Welcome to KCPT TaskBoard", "docs_url": "/docs"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
