import torch
import torch.nn.functional as F

from config import (
    CLASS_NAMES,
    CLASS_INFO,
    MODEL_PATH
)

from models.efficientnet import create_model
from inference.preprocessing import preprocess_image


def get_confidence_level(confidence):
    """
    Convert model softmax confidence into a simple
    interface-level confidence category.

    These thresholds are NOT clinical thresholds.
    """

    if confidence >= 0.80:
        return "high"

    elif confidence >= 0.50:
        return "moderate"

    else:
        return "low"


class SkinDiseasePredictor:

    def __init__(self):

        self.device = torch.device(
            "cuda"
            if torch.cuda.is_available()
            else "cpu"
        )

        print(
            f"Using device: {self.device}"
        )

        # --------------------------------------------------
        # Create model architecture
        # --------------------------------------------------

        self.model = create_model(
            num_classes=len(CLASS_NAMES)
        )

        # --------------------------------------------------
        # Load trained weights
        # --------------------------------------------------

        checkpoint = torch.load(
            MODEL_PATH,
            map_location=self.device
        )

        self.model.load_state_dict(
            checkpoint,
            strict=True
        )

        self.model.to(self.device)

        self.model.eval()

        print(
            "EfficientNet-B0 loaded successfully."
        )


    def predict(self, image_path):

        # --------------------------------------------------
        # Preprocess image
        # --------------------------------------------------

        _, image_tensor = preprocess_image(
            image_path
            )

        image_tensor = image_tensor.to(
            self.device
        )


        # --------------------------------------------------
        # Model inference
        # --------------------------------------------------

        with torch.no_grad():

            logits = self.model(
                image_tensor
            )

            probabilities = F.softmax(
                logits,
                dim=1
            )


        # --------------------------------------------------
        # Convert probabilities
        # --------------------------------------------------

        probabilities = (
            probabilities[0]
            .cpu()
            .tolist()
        )


        # --------------------------------------------------
        # Find predicted class
        # --------------------------------------------------

        predicted_index = max(
            range(len(probabilities)),
            key=lambda i: probabilities[i]
        )

        predicted_class = (
            CLASS_NAMES[predicted_index]
        )

        confidence = (
            probabilities[predicted_index]
        )


        # --------------------------------------------------
        # Confidence level
        # --------------------------------------------------

        confidence_level = (
            get_confidence_level(
                confidence
            )
        )


        # --------------------------------------------------
        # Human-readable class information
        # --------------------------------------------------

        predicted_info = CLASS_INFO[
            predicted_class
        ]


        # --------------------------------------------------
        # Probability details
        # --------------------------------------------------

        probability_details = {}

        for i, class_name in enumerate(
            CLASS_NAMES
        ):

            probability_details[
                class_name
            ] = {

                "name": CLASS_INFO[
                    class_name
                ]["name"],

                "probability": probabilities[i]
            }


        # --------------------------------------------------
        # Final result
        # --------------------------------------------------

        result = {

            "predicted_class":
                predicted_class,

            "predicted_name":
                predicted_info["name"],

            "description":
                predicted_info["description"],

            "confidence":
                confidence,

            "confidence_level":
                confidence_level,

            "probabilities":
                probability_details
        }


        return result