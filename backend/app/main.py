"""Fábrica da aplicação FastAPI."""

from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.core.config import get_database_url
from app.db.session import create_database, initialize_database


def create_app(database_url: str | None = None) -> FastAPI:
    engine, session_factory = create_database(database_url or get_database_url())

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        initialize_database(engine)
        yield
        engine.dispose()

    app = FastAPI(
        title="Fashion Lead Hunter API",
        version="0.1.0",
        description=(
            "API local para cadastro e consulta de empresas e contatos. "
            "Contatos bloqueados ou descadastrados ficam em supressão e não são elegíveis para prospecção."
        ),
        lifespan=lifespan,
    )
    app.state.session_factory = session_factory
    app.include_router(router, prefix="/api/v1")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:8080", "http://127.0.0.1:8080"],
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Accept", "Content-Type"],
        allow_credentials=False,
        max_age=600,
    )

    @app.get("/health", tags=["Sistema"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
