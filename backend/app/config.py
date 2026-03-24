from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / "backend/.env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    model_path: Path = Field(default=PROJECT_ROOT / "full_model_EfficientNet-B1.pt")
    weights_path: Path = Field(default=PROJECT_ROOT / "model_EfficientNet-B1_weights.pth")
    device: str = Field(default="auto")
    max_upload_mb: int = Field(default=10)
    cors_origin: str = Field(default="http://localhost:3000")
    load_model_on_startup: bool = Field(default=True)

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origin.split(",") if origin.strip()]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
