from typing import Optional
from pydantic import BaseModel, EmailStr, Field, field_validator
import re

class UserBase(BaseModel):
    email: EmailStr
    username: str = Field(..., pattern="^[a-zA-Z]+$", description="Только латинские буквы")

class UserCreate(UserBase):
    password: str = Field(..., min_length=8, description="Должен содержать цифры и специальные символы")

    @field_validator('password')
    def password_complexity(cls, v):
        if not re.search(r"\d", v):
            raise ValueError('Пароль должен содержать хотя бы одну цифру')
        if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", v):
            raise ValueError('Пароль должен содержать хотя бы один специальный символ')
        return v

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(UserBase):
    id: int
    is_active: bool

    class Config:
        from_attributes = True
