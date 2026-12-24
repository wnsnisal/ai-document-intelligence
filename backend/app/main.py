from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI()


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
async def greet(name: str, verbose: bool = False):
    if verbose:
        return {"message": f"Hello, {name}!"}
    else:
        return {"message": f"Hello, {name}."}


@app.post("/echo")
async def echo(payload: EchoPayload) -> EchoResponse:
    echoed = " ".join([payload.message] * payload.repeat)
    return EchoResponse(echo=echoed, length=len(echoed))
