"""Application configuration loaded securely from environment variables."""

from functools import lru_cache
from typing import Literal

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "JeevanSetu"
    app_env: Literal["development", "staging", "production", "test"] = "development"
    log_level: str = "INFO"
    synthetic_demo_mode: bool = True

    # Database: PostgreSQL primary; persistent SQLite file supported for local dev without Docker
    database_url: str = Field(
        default="sqlite:///./jeevansetu.db",
        description="SQLAlchemy database URL (PostgreSQL in Docker/prod, SQLite file fallback locally)",
    )

    # Security & JWT
    jwt_secret_key: str = Field(
        default="jeevansetu-local-dev-secret-key-do-not-use-in-prod-32bytes",
        min_length=24,
    )
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 480
    refresh_token_expire_minutes: int = 10080

    # CORS
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    # Rate Limiting
    rate_limit_requests_per_minute: int = 180

    # Kipps.AI Integration
    kipps_integration_mode: Literal["auto", "kipps_live", "local_simulator"] = "auto"
    kipps_api_key: str = ""
    kipps_auth_scheme: str = "Api-Key"
    kipps_webhook_trigger_url: str = ""
    kipps_webhook_secret: str = "dev-kipps-webhook-secret-change-in-prod"
    kipps_tool_callback_key: str = "dev-kipps-tool-key-change-in-prod"
    kipps_timeout_seconds: int = 15
    kipps_max_retries: int = 3

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def resolved_kipps_mode(self) -> Literal["kipps_live", "local_simulator"]:
        """Outbound campaign/trigger dispatch mode (requires API key + webhook trigger URL)."""
        if self.kipps_integration_mode == "local_simulator":
            return "local_simulator"
        if self.kipps_api_key.strip() and self.kipps_webhook_trigger_url.strip():
            return "kipps_live"
        return "local_simulator"

    @property
    def inbound_tool_mode(self) -> Literal["live_authenticated", "dev_default_secret"]:
        """Independent status for Kipps.AI -> JeevanSetu Outbound API Function callbacks."""
        key = self.kipps_tool_callback_key.strip()
        if key and key != "dev-kipps-tool-key-change-in-prod":
            return "live_authenticated"
        return "dev_default_secret"

    @property
    def inbound_webhook_mode(self) -> Literal["live_authenticated", "dev_default_secret"]:
        """Independent status for HMAC-SHA256 inbound webhook verification."""
        sec = self.kipps_webhook_secret.strip()
        if sec and sec != "dev-kipps-webhook-secret-change-in-prod":
            return "live_authenticated"
        return "dev_default_secret"

    @property
    def kipps_capabilities(self) -> dict[str, object]:
        return {
            "inbound_api_functions": self.inbound_tool_mode,
            "inbound_webhooks": self.inbound_webhook_mode,
            "outbound_campaigns": self.resolved_kipps_mode,
            "kipps_api_key_configured": bool(self.kipps_api_key.strip()),
            "kipps_webhook_trigger_configured": bool(self.kipps_webhook_trigger_url.strip()),
        }

    @property
    def is_postgres(self) -> bool:
        return self.database_url.startswith("postgresql")

    @model_validator(mode="after")
    def validate_production_secrets(self) -> "Settings":
        if self.app_env == "production":
            insecure_defaults = {
                "jwt_secret_key": "jeevansetu-local-dev-secret-key-do-not-use-in-prod-32bytes",
                "kipps_webhook_secret": "dev-kipps-webhook-secret-change-in-prod",
                "kipps_tool_callback_key": "dev-kipps-tool-key-change-in-prod",
            }
            for field_name, default_val in insecure_defaults.items():
                if getattr(self, field_name) == default_val:
                    raise ValueError(
                        f"Refusing to start with APP_ENV=production using insecure default value for {field_name.upper()}."
                    )
        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
