import torch.nn as nn
from torchvision.models import efficientnet_b0


def create_model(num_classes=8):
    """
    Create the same EfficientNet-B0 architecture
    used for our 8-class classifier.
    """

    model = efficientnet_b0(weights=None)

    # Get the number of input features of the classifier
    in_features = model.classifier[1].in_features

    # Replace ImageNet classifier with our 8-class classifier
    model.classifier[1] = nn.Linear(
        in_features,
        num_classes
    )

    return model