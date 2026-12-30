from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "AI Document Intelligence API"
    debug: bool = False
    database_url: str
    gemini_api_key: SecretStr | None = None
    upload_dir: Path = BASE_DIR / "uploads"
    max_upload_size_mb: int = Field(default=20, gt=0)


settings = Settings()
