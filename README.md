# TB X-ray Inference Web Application

This repository contains a full-stack prototype for automated Tuberculosis (TB) screening support from chest X-ray images. The system combines a FastAPI inference backend and a Next.js frontend, enabling users to upload a single image, run model inference, and review predicted class probabilities with latency and model metadata. The current version is designed for local development and research validation workflows.

![TB X-ray Inference UI](images/screenshot.png)

## Overview

The backend serves an EfficientNet-B1 based classifier through REST APIs and enforces input validation, structured error handling, and model health reporting. The frontend provides a clinical-style upload and result experience built with HeroUI, including image preview, inference actions, and probability visualization for TB and Normal classes. Together, these layers form a clear end-to-end pipeline from image ingestion to model-assisted decision support.

## ML Model Architecture

The core model is based on **EfficientNet-B1** for binary classification (`Normal` vs `Tuberculosis(TB)`). At runtime, the backend first attempts to load the serialized full model artifact (`full_model_EfficientNet-B1.pt`). If that fails, it reconstructs EfficientNet-B1 and applies a custom classifier head before loading fallback weights (`model_EfficientNet-B1_weights.pth`).

In fallback mode, the classifier head is:

- `Linear(in_features -> 512)`
- `ReLU()`
- `Dropout(0.5)`
- `Linear(512 -> 2)`

Inference uses softmax to produce calibrated class probabilities, with a fixed class mapping:

- `0 = Normal`
- `1 = Tuberculosis(TB)`

## Preprocessing Pipeline (Training-Aligned)

To preserve consistency with model training, the backend preprocessing pipeline applies the following sequence:

1. Read uploaded image bytes.
2. Convert image to grayscale.
3. Resize to `224 x 224`.
4. Apply negative transform (`255 - pixel`).
5. Apply histogram equalization.
6. Apply CLAHE (`clipLimit=3.0`, `tileGridSize=(8, 8)`).
7. Stack to 3 channels.
8. Convert to tensor and normalize with ImageNet mean/std.

## API Surface

### `GET /api/v1/health`

Returns runtime status, model readiness, and active device.

### `POST /api/v1/predict`

Accepts `multipart/form-data` with one `image` file and returns:

- `predicted_label`
- `predicted_index`
- `probabilities.normal`
- `probabilities.tb`
- `confidence`
- `model_name`
- `latency_ms`

The API also returns structured error payloads for invalid content type, invalid extension, oversized files, invalid/corrupted images, and model unavailability.

## Local Setup

### Backend (FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend (Next.js)

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

Open the web app at `http://localhost:3000`.

## Environment Configuration

Backend (`backend/.env`):

- `MODEL_PATH`
- `WEIGHTS_PATH`
- `DEVICE` (`auto`, `cpu`, or `cuda`)
- `MAX_UPLOAD_MB`
- `CORS_ORIGIN`
- `LOAD_MODEL_ON_STARTUP`

Frontend (`frontend/.env.local`):

- `NEXT_PUBLIC_API_BASE_URL` (default: `http://localhost:8000`)

## Testing

Backend tests:

```bash
cd backend
pytest
```

Frontend tests:

```bash
cd frontend
npm run test -- --run
```

Production build check:

```bash
cd frontend
npm run build
```

## Quick Smoke Test

After both services are running, you can call the prediction endpoint directly:

```bash
curl -X POST "http://localhost:8000/api/v1/predict" \
  -H "accept: application/json" \
  -H "Content-Type: multipart/form-data" \
  -F "image=@/absolute/path/to/your_xray.png;type=image/png"
```

## Contributors

- **Nuttawat Sawang** - ML Engineer (SuperAI Engineer Season 4)
- **Suchut Sapsathien** - Frontend & Backend Engineer (SuperAI Engineer Season 4)
- **Phuwadol Suphapinyo** - Project Manager (SuperAI Engineer Season 4)

## Disclaimer

This project is a research prototype and must be used for educational or decision-support purposes only; it is **not** a medical device and must **not** be used as a standalone clinical diagnosis without qualified radiologist review.

## License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for details.
