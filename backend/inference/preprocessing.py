from PIL import Image
from torchvision import transforms

from config import IMAGE_SIZE


def get_inference_transform():
    """
    Preprocessing used during model inference.
    """

    transform = transforms.Compose([
        transforms.Resize(
            (IMAGE_SIZE, IMAGE_SIZE)
        ),

        transforms.ToTensor(),

        transforms.Normalize(
            mean=[0.485, 0.456, 0.406],
            std=[0.229, 0.224, 0.225]
        ),
    ])

    return transform


def preprocess_image(image_path):
    """
    Load and preprocess an image.

    Returns:
        original_image: PIL image
        image_tensor: tensor with shape [1, 3, 224, 224]
    """

    original_image = Image.open(
        image_path
    ).convert("RGB")

    transform = get_inference_transform()

    image_tensor = transform(
        original_image
    )

    # Add batch dimension
    image_tensor = image_tensor.unsqueeze(0)

    return original_image, image_tensor