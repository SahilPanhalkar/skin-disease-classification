from pathlib import Path


# --------------------------------------------------
# Base directory
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent


# --------------------------------------------------
# Model configuration
# --------------------------------------------------

MODEL_PATH = (
    BASE_DIR
    / "weights"
    / "EfficientNet_B0_8Class_FINAL_BEST.pth"
)

IMAGE_SIZE = 224


# --------------------------------------------------
# Upload configuration
# --------------------------------------------------

ALLOWED_EXTENSIONS = {
    "jpg",
    "jpeg",
    "png",
    "webp"
}

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


# --------------------------------------------------
# Model classes
# --------------------------------------------------

CLASS_NAMES = [
    "akiec",
    "bcc",
    "bkl",
    "df",
    "mel",
    "nv",
    "vasc",
    "normal"
]


# --------------------------------------------------
# Human-readable class information
# --------------------------------------------------

CLASS_INFO = {

    "akiec": {
        "name": "Actinic Keratoses",
        "description": (
            "A class of skin lesions associated "
            "with actinic keratoses."
        )
    },

    "bcc": {
        "name": "Basal Cell Carcinoma",
        "description": (
            "A common type of skin cancer."
        )
    },

    "bkl": {
        "name": "Benign Keratosis-like Lesions",
        "description": (
            "A group of benign keratotic skin lesions."
        )
    },

    "df": {
        "name": "Dermatofibroma",
        "description": (
            "A generally benign fibrous skin lesion."
        )
    },

    "mel": {
        "name": "Melanoma",
        "description": (
            "A malignant skin lesion originating "
            "from melanocytes."
        )
    },

    "nv": {
        "name": "Melanocytic Nevi",
        "description": (
            "Commonly known as melanocytic moles."
        )
    },

    "vasc": {
        "name": "Vascular Lesions",
        "description": (
            "Skin lesions associated with blood "
            "vessels."
        )
    },

    "normal": {
        "name": "Normal Skin",
        "description": (
            "Skin appearance classified as normal "
            "by the model."
        )
    }
}