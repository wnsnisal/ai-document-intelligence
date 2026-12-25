from fastapi import FastAPI
from pydantic import BaseModel, Field

from app.core.config import settings

app = FastAPI(title=settings.app_name)


class EchoPayload(BaseModel):
    message: str = Field(min_length=1, max_length=200)
    repeat: int = Field(default=1, ge=1, le=5)


class EchoResponse(BaseModel):
    echo: str
    length: int


@app.get("/health")
async def health_check():
    return {"status": "ok"}


@app.get("/greet/{name}")
async def greet(name: str, excited: bool = False) -> dict[str, str]:
    punchuation = "!" if excited else "."
    return {"message": f"Hello, {name}{punchuation}"}


@app.post("/echo")
async def echo(payload: EchoPayload) -> EchoResponse:
    echoed = " ".join([payload.message] * payload.repeat)
    return EchoResponse(echo=echoed, length=len(echoed))
