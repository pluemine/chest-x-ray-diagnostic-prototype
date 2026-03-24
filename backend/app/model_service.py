from __future__ import annotations

from pathlib import Path
from threading import Lock

import numpy as np

from .config import Settings

CLASS_MAP = {
    0: "Normal",
    1: "Tuberculosis(TB)",
}


class ModelService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self._model = None
        self._device = "cpu"
        self._loaded_from = ""
        self._load_error: str | None = None
        self._lock = Lock()

    @property
    def model_loaded(self) -> bool:
        return self._model is not None

    @property
    def device(self) -> str:
        return str(self._device)

    @property
    def model_name(self) -> str:
        if self._loaded_from:
            return Path(self._loaded_from).name
        return Path(self.settings.model_path).name

    @property
    def load_error(self) -> str | None:
        return self._load_error

    def ensure_loaded(self) -> None:
        if self._model is not None:
            return

        with self._lock:
            if self._model is not None:
                return
            self._load_model()

    def _resolve_device(self, torch):
        requested_device = self.settings.device.lower()
        if requested_device == "auto":
            return torch.device("cuda" if torch.cuda.is_available() else "cpu")
        return torch.device(self.settings.device)

    def _torch_load(self, torch, path: Path, *, map_location, weights_only: bool):
        try:
            return torch.load(path, map_location=map_location, weights_only=weights_only)
        except TypeError:
            return torch.load(path, map_location=map_location)

    def _load_model(self) -> None:
        try:
            import torch
        except ImportError as exc:  # pragma: no cover
            self._load_error = "torch is not installed."
            raise RuntimeError(self._load_error) from exc

        self._device = self._resolve_device(torch)

        full_model_error: Exception | None = None

        if self.settings.model_path.exists():
            try:
                model = self._torch_load(
                    torch,
                    self.settings.model_path,
                    map_location=self._device,
                    weights_only=False,
                )
                model = model.to(self._device)
                model.eval()
                self._model = model
                self._loaded_from = str(self.settings.model_path)
                self._load_error = None
                return
            except Exception as exc:
                full_model_error = exc

        if self.settings.weights_path.exists():
            try:
                self._model = self._load_from_weights()
                self._loaded_from = str(self.settings.weights_path)
                self._load_error = None
                return
            except Exception as exc:
                fallback_error = exc
                self._load_error = (
                    "Failed to load model from both artifacts. "
                    f"full_model_error={full_model_error!r}; fallback_error={fallback_error!r}"
                )
                raise RuntimeError(self._load_error) from fallback_error

        missing = [
            str(path)
            for path in [self.settings.model_path, self.settings.weights_path]
            if not path.exists()
        ]
        self._load_error = f"Model files not found: {', '.join(missing)}"
        raise RuntimeError(self._load_error)

    def _load_from_weights(self):
        import torch
        import torch.nn as nn
        from torchvision import models

        model = models.efficientnet_b1(weights=None)
        num_ftrs = model.classifier[1].in_features
        model.classifier = nn.Sequential(
            nn.Linear(num_ftrs, 512),
            nn.ReLU(),
            nn.Dropout(0.5),
            nn.Linear(512, 2),
        )

        state_dict = self._torch_load(
            torch,
            self.settings.weights_path,
            map_location=self._device,
            weights_only=True,
        )

        if isinstance(state_dict, dict) and "state_dict" in state_dict:
            state_dict = state_dict["state_dict"]

        if isinstance(state_dict, dict):
            state_dict = {
                key.removeprefix("module."): value for key, value in state_dict.items()
            }

        model.load_state_dict(state_dict, strict=True)
        model = model.to(self._device)
        model.eval()
        return model

    def predict(self, tensor):
        try:
            import torch
        except ImportError as exc:  # pragma: no cover
            raise RuntimeError("torch is not installed.") from exc

        self.ensure_loaded()

        if self._model is None:
            raise RuntimeError("Model is not loaded.")

        if not isinstance(tensor, torch.Tensor):
            raise ValueError("Input to predict must be a torch.Tensor.")

        tensor = tensor.to(self._device)

        with torch.no_grad():
            logits = self._model(tensor)
            probabilities = torch.softmax(logits, dim=1).squeeze(0).cpu().numpy()

        predicted_index = int(np.argmax(probabilities))
        predicted_label = CLASS_MAP[predicted_index]
        confidence = float(probabilities[predicted_index])

        return {
            "predicted_label": predicted_label,
            "predicted_index": predicted_index,
            "probabilities": {
                "normal": float(probabilities[0]),
                "tb": float(probabilities[1]),
            },
            "confidence": confidence,
            "model_name": self.model_name,
        }
