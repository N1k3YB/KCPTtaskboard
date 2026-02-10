from pydantic_settings import BaseSettings, SettingsConfigDict
import os

class Settings(BaseSettings):
    PROJECT_NAME: str = "KCPT TaskBoard"
    API_V1_STR: str = "/api/v1"
    
    DATABASE_URL: str = "sqlite:///./database.db"   
    SECRET_KEY: str = "e0c8f846db0e3a692040c5347776339e0925abadfcd8070c75bd81d4466ac782"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    model_config = SettingsConfigDict(case_sensitive=True)

settings = Settings()

def get_settings() -> Settings:
    return settings
