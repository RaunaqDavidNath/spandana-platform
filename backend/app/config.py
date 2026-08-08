from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # Database
    database_url: str = "sqlite:///./spandana.db"

    # JWT
    jwt_secret_key: str = "spandana-super-secret-key-change-in-production-2026"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440

    # App
    app_name: str = "Spandana TMD Diagnostic Platform"
    app_env: str = "development"
    debug: bool = True

    # CORS
    frontend_url: str = "http://localhost:3000"

    # File Storage
    upload_dir: str = "uploads"
    max_upload_size_mb: int = 50

    # Seed
    seed_password: str = "Spandana@2026"

    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
