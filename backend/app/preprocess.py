from __future__ import annotations

from io import BytesIO

import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError

try:
    import torch
    from torchvision import transforms
except ImportError:  # pragma: no cover
    torch = None
    transforms = None

IMAGE_SIZE = (224, 224)
CLAHE_CLIP_LIMIT = 3.0
CLAHE_TILE_GRID = (8, 8)
IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]


def _get_tensor_transform():
    if transforms is None:
        raise RuntimeError("torchvision is not installed. Please install backend dependencies.")

    return transforms.Compose(
        [
            transforms.ToTensor(),
            transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
        ]
    )


def preprocess_image_bytes(file_bytes: bytes):
    if torch is None:
        raise RuntimeError("torch is not installed. Please install backend dependencies.")

    if not file_bytes:
        raise ValueError("Uploaded image is empty.")

    try:
        image = Image.open(BytesIO(file_bytes)).convert("L")
    except UnidentifiedImageError as exc:
        raise ValueError("Uploaded file is not a valid image.") from exc

    grayscale = np.array(image)

    resized = cv2.resize(grayscale, IMAGE_SIZE, interpolation=cv2.INTER_AREA)
    negative = 255 - resized
    hist_eq = cv2.equalizeHist(negative)

    clahe = cv2.createCLAHE(clipLimit=CLAHE_CLIP_LIMIT, tileGridSize=CLAHE_TILE_GRID)
    adaptive_hist = clahe.apply(hist_eq)

    stacked = np.stack([adaptive_hist] * 3, axis=-1).astype(np.uint8)

    tensor = _get_tensor_transform()(Image.fromarray(stacked)).unsqueeze(0)
    return tensor
