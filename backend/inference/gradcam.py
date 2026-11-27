import torch
import torch.nn.functional as F
import numpy as np

from PIL import Image
import matplotlib.cm as cm

from models.efficientnet import create_model
from config import MODEL_PATH, CLASS_NAMES, IMAGE_SIZE


class GradCAM:

    def __init__(self, model, target_layer):

        self.model = model
        self.target_layer = target_layer

        self.activations = None
        self.gradients = None

        self.forward_hook = target_layer.register_forward_hook(
            self._save_activation
        )

        self.backward_hook = target_layer.register_full_backward_hook(
            self._save_gradient
        )

    def _save_activation(self, module, input, output):
        self.activations = output

    def _save_gradient(self, module, grad_input, grad_output):
        self.gradients = grad_output[0]

    def generate(self, image_tensor, target_class=None):

        self.model.zero_grad(set_to_none=True)

        output = self.model(image_tensor)

        probabilities = F.softmax(output, dim=1)

        if target_class is None:
            target_class = torch.argmax(output, dim=1).item()

        target_score = output[0, target_class]

        target_score.backward()

        activations = self.activations[0]
        gradients = self.gradients[0]

        # Global average pooling of gradients
        weights = gradients.mean(dim=(1, 2))

        # Weighted combination of feature maps
        cam = torch.sum(
            weights[:, None, None] * activations,
            dim=0
        )

        # Remove negative activations
        cam = F.relu(cam)

        # Resize CAM to image size
        cam = F.interpolate(
            cam.unsqueeze(0).unsqueeze(0),
            size=(IMAGE_SIZE, IMAGE_SIZE),
            mode="bilinear",
            align_corners=False
        )

        cam = cam.squeeze()

        # Normalize to 0-1
        cam -= cam.min()

        if cam.max() > 0:
            cam /= cam.max()

        return (
            cam.detach().cpu().numpy(),
            target_class,
            probabilities[0].detach().cpu().numpy()
        )

    def close(self):

        self.forward_hook.remove()
        self.backward_hook.remove()


def save_gradcam_images(
    original_image,
    cam,
    output_dir,
    base_name,
    alpha=0.45
):
    """
    Save three Grad-CAM visualization images:

    1. Original image
    2. Heatmap
    3. Heatmap overlay
    """

    from pathlib import Path

    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    # ----------------------------------------------
    # Resize original image
    # ----------------------------------------------

    original = original_image.resize(
        (IMAGE_SIZE, IMAGE_SIZE)
    ).convert("RGB")

    # ----------------------------------------------
    # Normalize CAM
    # ----------------------------------------------

    cam = np.clip(cam, 0, 1)

    # ----------------------------------------------
    # Generate heatmap
    # ----------------------------------------------

    heatmap = cm.jet(cam)[:, :, :3]

    heatmap = (
        heatmap * 255
    ).astype(np.uint8)

    heatmap_image = Image.fromarray(
        heatmap
    ).convert("RGB")

    # ----------------------------------------------
    # Generate overlay
    # ----------------------------------------------

    overlay = Image.blend(
        original,
        heatmap_image,
        alpha=alpha
    )

    # ----------------------------------------------
    # File paths
    # ----------------------------------------------

    original_path = (
        output_dir / f"{base_name}_original.jpg"
    )

    heatmap_path = (
        output_dir / f"{base_name}_heatmap.jpg"
    )

    overlay_path = (
        output_dir / f"{base_name}_overlay.jpg"
    )

    # ----------------------------------------------
    # Save images
    # ----------------------------------------------

    original.save(
        original_path,
        format="JPEG",
        quality=95
    )

    heatmap_image.save(
        heatmap_path,
        format="JPEG",
        quality=95
    )

    overlay.save(
        overlay_path,
        format="JPEG",
        quality=95
    )

    return {
        "original": original_path,
        "heatmap": heatmap_path,
        "overlay": overlay_path
    }


def create_gradcam_model():

    device = torch.device(
        "cuda" if torch.cuda.is_available() else "cpu"
    )

    model = create_model(
        num_classes=len(CLASS_NAMES)
    )

    checkpoint = torch.load(
        MODEL_PATH,
        map_location=device
    )

    model.load_state_dict(
        checkpoint,
        strict=True
    )

    model.to(device)
    model.eval()

    # Last feature extraction layer of EfficientNet-B0
    target_layer = model.features[-1]

    gradcam = GradCAM(
        model=model,
        target_layer=target_layer
    )

    return model, gradcam, device