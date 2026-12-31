from fastapi import FastAPI

from app.core.config import settings
from app.routers import ask, documents, health, search

app = FastAPI(title=settings.app_name)

app.include_router(health.router)
app.include_router(documents.router)
app.include_router(search.router)
app.include_router(ask.router)
