from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import List


class Settings(BaseSettings):
    # API Keys
    gemini_api_key: str = ""
    alpha_vantage_api_key: str = ""
    news_api_key: str = ""

    # JWT
    jwt_secret: str = "smart_trade_jwt_secret_key_2024"
    jwt_algorithm: str = "HS256"
    jwt_expiration_minutes: int = 1440  # 24 hours

    # CORS
    cors_origins: str = "http://localhost:3000"

    # App
    app_name: str = "Smart_Trade+"
    app_version: str = "1.0.0"
    debug: bool = True

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",")]


@lru_cache()
def get_settings() -> Settings:
    return Settings()
