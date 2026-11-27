from flask import (
    Flask,
    request,
    jsonify,
    send_from_directory
)

from pathlib import Path
import uuid

from config import BASE_DIR

from inference.predictor import SkinDiseasePredictor
from inference.preprocessing import preprocess_image
from inference.gradcam import (
    create_gradcam_model,
    save_gradcam_images
)

from assessment.clinical_context import assess_clinical_context
from utils.image_validation import validate_image_file


# ==================================================
# Paths
# ==================================================

PROJECT_DIR = BASE_DIR.parent
FRONTEND_DIR = PROJECT_DIR / "frontend"

UPLOAD_DIR = BASE_DIR / "uploads"
GRADCAM_DIR = BASE_DIR / "outputs" / "gradcam"


# ==================================================
# Flask Application
# ==================================================

app = Flask(
    __name__,
    static_folder=str(FRONTEND_DIR),
    static_url_path=""
)


# ==================================================
# Create Required Directories
# ==================================================

UPLOAD_DIR.mkdir(
    parents=True,
    exist_ok=True
)

GRADCAM_DIR.mkdir(
    parents=True,
    exist_ok=True
)


# ==================================================
# Load Models
# ==================================================

print("Loading prediction model...")
predictor = SkinDiseasePredictor()

print("Loading Grad-CAM model...")
gradcam_model, gradcam, gradcam_device = create_gradcam_model()

print("Backend initialization complete.")


# ==================================================
# Frontend
# ==================================================

@app.route("/", methods=["GET"])
def home():

    return send_from_directory(
        FRONTEND_DIR,
        "index.html"
    )


# ==================================================
# Grad-CAM Files
# ==================================================

@app.route(
    "/outputs/gradcam/<filename>",
    methods=["GET"]
)
def get_gradcam(filename):

    return send_from_directory(
        GRADCAM_DIR,
        filename
    )


# ==================================================
# Prediction API
# ==================================================

@app.route(
    "/predict",
    methods=["POST"]
)
def predict():

    # --------------------------------------------------
    # 1. Check image
    # --------------------------------------------------

    if "image" not in request.files:

        return jsonify({
            "error": "No image provided."
        }), 400

    image_file = request.files["image"]


    # --------------------------------------------------
    # 2. Validate image
    # --------------------------------------------------

    is_valid, validation_message = validate_image_file(
        image_file
    )

    if not is_valid:

        return jsonify({
            "error": validation_message
        }), 400


    # --------------------------------------------------
    # 3. Read clinical questionnaire
    # --------------------------------------------------

    clinical_fields = [
        "sudden_onset",
        "intense_itching",
        "rapid_spreading",
        "widespread",
        "new_cosmetic",
        "new_medicine",
        "new_food_or_environment",
        "breathing_difficulty",
        "facial_swelling",
        "blistering_or_skin_peeling"
    ]

    clinical_data = {}

    for key in clinical_fields:

        value = request.form.get(
            key,
            "false"
        )

        clinical_data[key] = (
            value.lower() == "true"
        )


    # --------------------------------------------------
    # 4. Save uploaded image
    # --------------------------------------------------

    extension = (
        Path(image_file.filename)
        .suffix
        .lower()
    )

    filename = (
        f"{uuid.uuid4().hex}"
        f"{extension}"
    )

    image_path = UPLOAD_DIR / filename

    image_file.save(image_path)


    try:

        # --------------------------------------------------
        # 5. CNN prediction
        # --------------------------------------------------

        prediction = predictor.predict(
            str(image_path)
        )


        # --------------------------------------------------
        # 6. Preprocess for Grad-CAM
        # --------------------------------------------------

        original_image, image_tensor = preprocess_image(
            str(image_path)
        )

        image_tensor = image_tensor.to(
            gradcam_device
        )


        # --------------------------------------------------
        # 7. Generate Grad-CAM
        # --------------------------------------------------

        cam, target_class, probabilities = (
            gradcam.generate(
                image_tensor,
                target_class=None
            )
        )


        # --------------------------------------------------
        # 8. Save Grad-CAM images
        # --------------------------------------------------

        base_name = Path(filename).stem

        gradcam_files = save_gradcam_images(
            original_image=original_image,
            cam=cam,
            output_dir=GRADCAM_DIR,
            base_name=base_name
        )


        # --------------------------------------------------
        # 9. Clinical context
        # --------------------------------------------------

        clinical_context = assess_clinical_context(
            clinical_data
        )


        # --------------------------------------------------
        # 10. Build response
        # --------------------------------------------------

        response = {

            "prediction": {

                "class": prediction[
                    "predicted_class"
                ],

                "name": prediction[
                    "predicted_name"
                ],

                "description": prediction[
                    "description"
                ],

                "confidence": prediction[
                    "confidence"
                ],

                "confidence_level": prediction[
                    "confidence_level"
                ]
            },

            "probabilities": prediction[
                "probabilities"
            ],

            "gradcam": {

                "original": (
                    f"/outputs/gradcam/"
                    f"{gradcam_files['original'].name}"
                ),

                "heatmap": (
                    f"/outputs/gradcam/"
                    f"{gradcam_files['heatmap'].name}"
                ),

                "overlay": (
                    f"/outputs/gradcam/"
                    f"{gradcam_files['overlay'].name}"
                )
            },

            "clinical_context": clinical_context
        }


        return jsonify(response)


    except Exception as e:

        print(
            "Prediction error:",
            e
        )

        return jsonify({
            "error": (
                "An error occurred while processing "
                "the image. Please try again."
            )
        }), 500


    finally:

        # Remove temporary uploaded image.
        try:
            image_path.unlink(
                missing_ok=True
            )
        except Exception as cleanup_error:
            print(
                "Upload cleanup error:",
                cleanup_error
            )


# ==================================================
# Application Entry Point
# ==================================================

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )



