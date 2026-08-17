"""Standalone entry point used by the packaged desktop application."""

import os
from pathlib import Path


def configure_environment() -> None:
    default_data_dir = Path.cwd() / "data"
    data_dir = Path(os.environ.get("LINGUA_DATA_DIR", default_data_dir)).expanduser().resolve()
    data_dir.mkdir(parents=True, exist_ok=True)
    database_path = (data_dir / "tutor.db").as_posix()

    os.environ.setdefault("DATABASE_URL", f"sqlite+aiosqlite:///{database_path}")
    os.environ.setdefault("AUTO_CREATE_TABLES", "true")
    os.environ.setdefault("CORS_ORIGINS", "http://127.0.0.1:4173")
    os.environ.setdefault("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
    os.environ.setdefault("OLLAMA_MODEL", "qwen3.5:9b-mlx")


def main() -> None:
    configure_environment()

    import uvicorn

    from app.main import app

    uvicorn.run(
        app,
        host="127.0.0.1",
        port=int(os.environ.get("LINGUA_API_PORT", "8765")),
        log_level=os.environ.get("LOG_LEVEL", "info").lower(),
        loop="asyncio",
        http="h11",
        access_log=False,
    )


if __name__ == "__main__":
    main()

