from pydantic import BaseModel, Field


class Probabilities(BaseModel):
    normal: float = Field(ge=0.0, le=1.0)
    tb: float = Field(ge=0.0, le=1.0)


class PredictResponse(BaseModel):
    predicted_label: str
    predicted_index: int
    probabilities: Probabilities
    confidence: float = Field(ge=0.0, le=1.0)
    model_name: str
    latency_ms: float = Field(ge=0.0)


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    device: str


class ErrorDetail(BaseModel):
    code: str
    message: str


class ErrorResponse(BaseModel):
    error: ErrorDetail
