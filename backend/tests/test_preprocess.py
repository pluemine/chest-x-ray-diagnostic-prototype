from io import BytesIO

import pytest
from PIL import Image

pytest.importorskip("torch")
pytest.importorskip("torchvision")

from app.preprocess import preprocess_image_bytes


def test_preprocess_image_bytes_outputs_expected_tensor_shape() -> None:
    image = Image.new("L", (300, 300), color=120)
    buffer = BytesIO()
    image.save(buffer, format="PNG")

    tensor = preprocess_image_bytes(buffer.getvalue())

    assert tuple(tensor.shape) == (1, 3, 224, 224)
    assert tensor.dtype.is_floating_point


def test_preprocess_image_bytes_rejects_invalid_image() -> None:
    with pytest.raises(ValueError, match="valid image"):
        preprocess_image_bytes(b"not-an-image")
