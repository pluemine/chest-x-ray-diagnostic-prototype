from __future__ import annotations

import logging
from pathlib import Path
from time import perf_counter

from fastapi import FastAPI, File, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import get_settings
from .errors import APIError
from .model_service import ModelService
from .preprocess import preprocess_image_bytes
from .schemas import ErrorResponse, HealthResponse, PredictResponse

logger = logging.getLogger(__name__)

settings = get_settings()
model_service = ModelService(settings)

ALLOWED_MIME_TYPES = {
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
}
ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}

app = FastAPI(
    title="TB X-ray Inference API",
    version="1.0.0",
    description="Upload a chest X-ray image and get TB/Normal inference from EfficientNet-B1.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup_event() -> None:
    if not settings.load_model_on_startup:
        logger.info("Skipping model load on startup because LOAD_MODEL_ON_STARTUP is false")
        return

    try:
        model_service.ensure_loaded()
    except Exception as exc:
        logger.exception("Model failed to load on startup: %s", exc)


def _error_response(status_code: int, code: str, message: str) -> JSONResponse:
    payload = ErrorResponse(error={"code": code, "message": message}).model_dump()
    return JSONResponse(status_code=status_code, content=payload)


def _validate_upload(image: UploadFile, data: bytes) -> None:
    filename = image.filename or ""
    extension = Path(filename).suffix.lower()
    content_type = (image.content_type or "").lower()

    if not filename:
        raise APIError(400, "missing_filename", "Uploaded file must have a filename.")

    if extension not in ALLOWED_EXTENSIONS:
        raise APIError(
            400,
            "invalid_extension",
            f"Unsupported file extension '{extension}'. Allowed: {sorted(ALLOWED_EXTENSIONS)}",
        )

    if content_type not in ALLOWED_MIME_TYPES:
        raise APIError(
            400,
            "invalid_content_type",
            f"Unsupported content type '{content_type}'. Allowed: {sorted(ALLOWED_MIME_TYPES)}",
        )

    if not data:
        raise APIError(400, "empty_file", "Uploaded image is empty.")

    if len(data) > settings.max_upload_bytes:
        raise APIError(
            413,
            "file_too_large",
            f"File size exceeds {settings.max_upload_mb} MB limit.",
        )


@app.exception_handler(APIError)
async def api_error_handler(_, exc: APIError) -> JSONResponse:
    return _error_response(exc.status_code, exc.code, exc.message)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_, exc: RequestValidationError) -> JSONResponse:
    return _error_response(422, "validation_error", str(exc))


@app.exception_handler(Exception)
async def unhandled_exception_handler(_, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled server error: %s", exc)
    return _error_response(500, "internal_error", "Internal server error")


@app.get("/api/v1/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(
        status="ready" if model_service.model_loaded else "degraded",
        model_loaded=model_service.model_loaded,
        device=model_service.device,
    )


@app.post(
    "/api/v1/predict",
    response_model=PredictResponse,
    responses={400: {"model": ErrorResponse}, 413: {"model": ErrorResponse}, 503: {"model": ErrorResponse}},
)
async def predict(image: UploadFile = File(...)) -> PredictResponse:
    request_start = perf_counter()

    data = await image.read()
    _validate_upload(image, data)

    try:
        tensor = preprocess_image_bytes(data)
    except ValueError as exc:
        raise APIError(400, "invalid_image", str(exc)) from exc
    except RuntimeError as exc:
        raise APIError(500, "dependency_error", str(exc)) from exc

    try:
        prediction = model_service.predict(tensor)
    except RuntimeError as exc:
        raise APIError(503, "model_unavailable", str(exc)) from exc

    latency_ms = (perf_counter() - request_start) * 1000

    return PredictResponse(
        predicted_label=prediction["predicted_label"],
        predicted_index=prediction["predicted_index"],
        probabilities=prediction["probabilities"],
        confidence=prediction["confidence"],
        model_name=prediction["model_name"],
        latency_ms=latency_ms,
    )
