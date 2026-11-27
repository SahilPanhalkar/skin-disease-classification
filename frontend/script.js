// =========================================
// Configuration
// =========================================

const API_BASE_URL = "http://127.0.0.1:5000";


// =========================================
// DOM Elements
// =========================================

const imageInput =
    document.getElementById("imageInput");

const uploadArea =
    document.querySelector(".upload-area");

const imagePreview =
    document.getElementById("imagePreview");

const previewContainer =
    document.getElementById("previewContainer");

const removeImageButton =
    document.getElementById("removeImageButton");

const analyzeButton =
    document.getElementById("analyzeButton");

const loading =
    document.getElementById("loading");

const errorMessage =
    document.getElementById("errorMessage");

const results =
    document.getElementById("results");

const newAnalysisButton =
    document.getElementById("newAnalysisButton");


// Result elements

const predictionName =
    document.getElementById("predictionName");

const predictionDescription =
    document.getElementById(
        "predictionDescription"
    );

const confidenceValue =
    document.getElementById(
        "confidenceValue"
    );

const confidenceFill =
    document.getElementById(
        "confidenceFill"
    );

const confidenceLevel =
    document.getElementById(
        "confidenceLevel"
    );

const originalImage =
    document.getElementById(
        "originalImage"
    );

const heatmapImage =
    document.getElementById(
        "heatmapImage"
    );

const overlayImage =
    document.getElementById(
        "overlayImage"
    );

const probabilities =
    document.getElementById(
        "probabilities"
    );

const clinicalContext =
    document.getElementById(
        "clinicalContext"
    );


// =========================================
// Selected Image
// =========================================

let selectedFile = null;

// =========================================
// Lesion Cropper
// =========================================

let cropModal = null;
let cropCanvas = null;
let cropSelection = null;

let cropImage = new Image();

let cropStartX = 0;
let cropStartY = 0;

let cropEndX = 0;
let cropEndY = 0;

let isSelecting = false;

let cropCompleted = false;

// =========================================
// Create Crop Button
// =========================================

function createCropButton() {

    if (
        document.getElementById(
            "cropImageButton"
        )
    ) {
        return;
    }

    const button =
        document.createElement(
            "button"
        );

    button.id =
        "cropImageButton";

    button.type =
        "button";

    button.className =
        "secondary-button crop-button";

    button.textContent =
        "Select / Crop Lesion";

    button.addEventListener(
        "click",
        openCropper
    );

    analyzeButton.parentNode.insertBefore(
        button,
        analyzeButton
    );
}

// =========================================
// Open Cropper
// =========================================

function openCropper() {

    if (!selectedFile) {
        showError(
            "Please select an image first."
        );

        return;
    }

    createCropModal();

    const reader =
        new FileReader();

    reader.onload =
        function (event) {

            cropImage.onload =
                function () {

                    setupCropCanvas();
                };

            cropImage.src =
                event.target.result;
        };

    reader.readAsDataURL(
        selectedFile
    );
}

// =========================================
// Create Crop Modal
// =========================================

function createCropModal() {

    if (cropModal) {
        cropModal.classList.remove(
            "hidden"
        );

        return;
    }

    cropModal =
        document.createElement(
            "div"
        );

    cropModal.className =
        "crop-modal";

    cropModal.innerHTML = `
        <div class="crop-dialog">

            <div class="crop-header">
                <h3>Select the lesion to analyze</h3>

                <p>
                    Draw a rectangle around one lesion.
                    Select a single lesion whenever possible.
                </p>
            </div>

            <div class="crop-workspace">

                <canvas
                    class="crop-canvas"
                    id="cropCanvas">
                </canvas>

                <div
                    class="crop-selection"
                    id="cropSelection">
                </div>

            </div>

            <div class="crop-instruction">
                Click and drag over the lesion to create a selection.
            </div>

            <div class="crop-actions">

                <button
                    type="button"
                    class="secondary-button"
                    id="cancelCropButton">
                    Cancel
                </button>

                <button
                    type="button"
                    class="secondary-button"
                    id="resetCropButton">
                    Reset
                </button>

                <button
                    type="button"
                    class="primary-button"
                    id="applyCropButton">
                    Use Selected Region
                </button>

            </div>

        </div>
    `;

    document.body.appendChild(
        cropModal
    );

    cropCanvas =
        document.getElementById(
            "cropCanvas"
        );

    cropSelection =
        document.getElementById(
            "cropSelection"
        );

    document
        .getElementById(
            "cancelCropButton"
        )
        .addEventListener(
            "click",
            closeCropper
        );

    document
        .getElementById(
            "resetCropButton"
        )
        .addEventListener(
            "click",
            setupCropCanvas
        );

    document
        .getElementById(
            "applyCropButton"
        )
        .addEventListener(
            "click",
            applyCrop
        );

    setupCropEvents();
}

// =========================================
// Setup Crop Canvas
// =========================================

function setupCropCanvas() {

    if (
        !cropCanvas ||
        !cropImage.complete
    ) {
        return;
    }

    const maxWidth = 820;
    const maxHeight = 560;

    const scale =
        Math.min(
            maxWidth / cropImage.naturalWidth,
            maxHeight / cropImage.naturalHeight,
            1
        );

    cropCanvas.width =
        Math.round(
            cropImage.naturalWidth * scale
        );

    cropCanvas.height =
        Math.round(
            cropImage.naturalHeight * scale
        );

    const context =
        cropCanvas.getContext(
            "2d"
        );

    context.clearRect(
        0,
        0,
        cropCanvas.width,
        cropCanvas.height
    );

    context.drawImage(
        cropImage,
        0,
        0,
        cropCanvas.width,
        cropCanvas.height
    );

    cropSelection.style.display =
        "none";

    cropSelection.style.width =
        "0px";

    cropSelection.style.height =
        "0px";

    cropCompleted = false;
}

// =========================================
// Crop Selection Events
// =========================================

function setupCropEvents() {

    cropCanvas.addEventListener(
        "pointerdown",
        startCrop
    );

    cropCanvas.addEventListener(
        "pointermove",
        updateCrop
    );

    cropCanvas.addEventListener(
        "pointerup",
        finishCrop
    );

    cropCanvas.addEventListener(
        "pointercancel",
        finishCrop
    );
}


function getCanvasCoordinates(
    event
) {

    const rect =
        cropCanvas.getBoundingClientRect();

    const scaleX =
        cropCanvas.width /
        rect.width;

    const scaleY =
        cropCanvas.height /
        rect.height;

    return {
        x:
            (event.clientX - rect.left)
            * scaleX,

        y:
            (event.clientY - rect.top)
            * scaleY
    };
}


function startCrop(event) {

    event.preventDefault();

    const point =
        getCanvasCoordinates(
            event
        );

    cropStartX =
        point.x;

    cropStartY =
        point.y;

    cropEndX =
        point.x;

    cropEndY =
        point.y;

    isSelecting = true;

    cropCanvas.setPointerCapture(
        event.pointerId
    );

    updateSelectionDisplay();
}


function updateCrop(event) {

    if (!isSelecting) {
        return;
    }

    const point =
        getCanvasCoordinates(
            event
        );

    cropEndX =
        Math.max(
            0,
            Math.min(
                cropCanvas.width,
                point.x
            )
        );

    cropEndY =
        Math.max(
            0,
            Math.min(
                cropCanvas.height,
                point.y
            )
        );

    updateSelectionDisplay();
}


function finishCrop(event) {

    if (!isSelecting) {
        return;
    }

    isSelecting = false;

    try {
        cropCanvas.releasePointerCapture(
            event.pointerId
        );
    }
    catch (error) {
        // Pointer capture may already be released.
    }

    const width =
        Math.abs(
            cropEndX -
            cropStartX
        );

    const height =
        Math.abs(
            cropEndY -
            cropStartY
        );

    cropCompleted =
        width >= 20 &&
        height >= 20;

    updateSelectionDisplay();
}

// =========================================
// Display Crop Selection
// =========================================

function updateSelectionDisplay() {

    const rect =
        cropCanvas.getBoundingClientRect();

    const workspace =
        cropCanvas.parentElement
            .getBoundingClientRect();

    const scaleX =
        rect.width /
        cropCanvas.width;

    const scaleY =
        rect.height /
        cropCanvas.height;

    const x =
        Math.min(
            cropStartX,
            cropEndX
        );

    const y =
        Math.min(
            cropStartY,
            cropEndY
        );

    const width =
        Math.abs(
            cropEndX -
            cropStartX
        );

    const height =
        Math.abs(
            cropEndY -
            cropStartY
        );

    cropSelection.style.display =
        "block";

    cropSelection.style.left =
        `${rect.left - workspace.left + x * scaleX}px`;

    cropSelection.style.top =
        `${rect.top - workspace.top + y * scaleY}px`;

    cropSelection.style.width =
        `${width * scaleX}px`;

    cropSelection.style.height =
        `${height * scaleY}px`;
}

// =========================================
// Apply Crop
// =========================================

function applyCrop() {

    const width =
        Math.abs(
            cropEndX -
            cropStartX
        );

    const height =
        Math.abs(
            cropEndY -
            cropStartY
        );

    if (
        width < 20 ||
        height < 20
    ) {

        showCropMessage(
            "Please select a larger region around the lesion."
        );

        return;
    }

    const x =
        Math.min(
            cropStartX,
            cropEndX
        );

    const y =
        Math.min(
            cropStartY,
            cropEndY
        );

    const scaleX =
        cropImage.naturalWidth /
        cropCanvas.width;

    const scaleY =
        cropImage.naturalHeight /
        cropCanvas.height;

    const sourceX =
        x * scaleX;

    const sourceY =
        y * scaleY;

    const sourceWidth =
        width * scaleX;

    const sourceHeight =
        height * scaleY;

    const outputCanvas =
        document.createElement(
            "canvas"
        );

    outputCanvas.width =
        Math.round(
            sourceWidth
        );

    outputCanvas.height =
        Math.round(
            sourceHeight
        );

    const context =
        outputCanvas.getContext(
            "2d"
        );

    context.drawImage(
        cropImage,

        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,

        0,
        0,
        outputCanvas.width,
        outputCanvas.height
    );

    outputCanvas.toBlob(
        function (blob) {

            if (!blob) {

                showCropMessage(
                    "Could not create the cropped image."
                );

                return;
            }

            selectedFile =
                new File(
                    [blob],
                    "lesion_crop.jpg",
                    {
                        type:
                            "image/jpeg"
                    }
                );

            cropCompleted =
                true;

            const previewUrl =
                URL.createObjectURL(
                    selectedFile
                );

            imagePreview.src =
                previewUrl;

            closeCropper();

            showCropStatus();
        },
        "image/jpeg",
        0.95
    );
}

// =========================================
// Cropper Helpers
// =========================================

function closeCropper() {

    if (!cropModal) {
        return;
    }

    cropModal.classList.add(
        "hidden"
    );
}


function showCropMessage(
    message
) {

    const instruction =
        cropModal.querySelector(
            ".crop-instruction"
        );

    instruction.textContent =
        message;

    instruction.style.color =
        "#b42318";

    instruction.style.background =
        "#fef3f2";
}


function showCropStatus() {

    const existing =
        document.getElementById(
            "cropStatus"
        );

    if (existing) {
        existing.remove();
    }

    const status =
        document.createElement(
            "div"
        );

    status.id =
        "cropStatus";

    status.className =
        "crop-complete";

    status.textContent =
        "✓ Lesion region selected";

    previewContainer.appendChild(
        status
    );
}


// =========================================
// Image Selection
// =========================================

imageInput.addEventListener(
    "change",
    function () {

        const file = this.files[0];

        if (!file) {
            return;
        }

        handleImageSelection(file);
    }
);


// =========================================
// Handle Image
// =========================================

function handleImageSelection(file) {

    clearError();

    // Supported file types

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {

        showError(
            "Please select a JPG, JPEG, PNG, or WEBP image."
        );

        imageInput.value = "";

        return;
    }


    // Maximum size: 10 MB

    const maxSize =
        10 * 1024 * 1024;

    if (file.size > maxSize) {

        showError(
            "The selected image is larger than 10 MB."
        );

        imageInput.value = "";

        return;
    }


    selectedFile = file;


    // Preview

    const reader =
        new FileReader();

   reader.onload = function (event) {

    imagePreview.src =
        event.target.result;

    previewContainer.classList.remove(
        "hidden"
    );

    createCropButton();

    cropCompleted = false;

    const existingStatus =
        document.getElementById(
            "cropStatus"
        );

    if (existingStatus) {
        existingStatus.remove();
    }
};

reader.readAsDataURL(
    file
);

}


// =========================================
// Remove Image
// =========================================

removeImageButton.addEventListener(
    "click",
    function () {

        selectedFile = null;

        cropCompleted = false;

        const cropStatus =
            document.getElementById(
                "cropStatus"
            );

        if (cropStatus) {
            cropStatus.remove();
        }

        imageInput.value = "";

        imagePreview.src = "";

        previewContainer.classList.add(
            "hidden"
        );

        const cropButton =
            document.getElementById(
                "cropImageButton"
            );

        if (cropButton) {
            cropButton.remove();
        }

        clearError();
    }
);


// =========================================
// Drag and Drop
// =========================================

uploadArea.addEventListener(
    "dragover",
    function (event) {

        event.preventDefault();

        uploadArea.classList.add(
            "dragover"
        );
    }
);


uploadArea.addEventListener(
    "dragleave",
    function () {

        uploadArea.classList.remove(
            "dragover"
        );
    }
);


uploadArea.addEventListener(
    "drop",
    function (event) {

        event.preventDefault();

        uploadArea.classList.remove(
            "dragover"
        );

        const file =
            event.dataTransfer.files[0];

        if (!file) {
            return;
        }

        handleImageSelection(file);
    }
);


// =========================================
// Analyze Button
// =========================================

analyzeButton.addEventListener(
    "click",
    analyzeImage
);


async function analyzeImage() {

    clearError();


    // Make sure an image exists

    if (!selectedFile) {

        showError(
            "Please select an image before analyzing."
        );

        return;
    }


    // Show loading state

    setLoading(true);


    // Create form data

    const formData =
        new FormData();

    formData.append(
        "image",
        selectedFile
    );


    // Add questionnaire values

    const clinicalFields = [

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

    ];


    clinicalFields.forEach(
        function (field) {

            const selected =
                document.querySelector(
                    `input[name="${field}"]:checked`
                );

            const value =
                selected
                    ? selected.value
                    : "false";

            formData.append(
                field,
                value
            );
        }
    );


    try {

        // Send request to Flask

        const response =
            await fetch(
                API_URL,
                {
                    method: "POST",
                    body: formData
                }
            );


        const data =
            await response.json();


        // Handle server errors

        if (!response.ok) {

            throw new Error(
                data.error ||
                "The server could not process the image."
            );
        }


        // Display results

        displayResults(data);

    }

    catch (error) {

        console.error(
            "Analysis error:",
            error
        );

        showError(
            error.message ||
            "Unable to connect to the backend."
        );

    }

    finally {

        setLoading(false);
    }
}


// =========================================
// Display Results
// =========================================

function displayResults(data) {

    // -----------------------------------------
    // Prediction
    // -----------------------------------------

    const prediction =
        data.prediction;

    predictionName.textContent =
        prediction.name;

    predictionDescription.textContent =
        prediction.description;


    // -----------------------------------------
    // Confidence
    // -----------------------------------------

    const confidence =
        prediction.confidence * 100;

    confidenceValue.textContent =
        `${confidence.toFixed(2)}%`;

    confidenceFill.style.width =
        `${confidence}%`;

    // Remove previous confidence classes
    confidenceLevel.classList.remove(
        "confidence-high",
        "confidence-moderate",
        "confidence-low"
    );

    // Apply confidence-level styling
    const confidenceCategory =
        prediction.confidence_level.toLowerCase();

    confidenceLevel.classList.add(
        `confidence-${confidenceCategory}`
    );

    confidenceLevel.textContent =
        `Confidence level: ${prediction.confidence_level}`;

    // Display information about close alternative predictions
    displayConfidenceContext(
        data.probabilities
    );


    // -----------------------------------------
    // Grad-CAM
    // -----------------------------------------

    originalImage.src =
        buildUrl(data.gradcam.original);

    heatmapImage.src =
        buildUrl(data.gradcam.heatmap);

    overlayImage.src =
        buildUrl(data.gradcam.overlay);


    // -----------------------------------------
    // Probabilities
    // -----------------------------------------

    displayProbabilities(
        data.probabilities
    );


    // -----------------------------------------
    // Clinical Context
    // -----------------------------------------

    displayClinicalContext(
        data.clinical_context
    );


    // -----------------------------------------
    // Show results
    // -----------------------------------------

    results.classList.remove(
        "hidden"
    );


    // Scroll to results

    results.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// =========================================
// Confidence Context
// =========================================

function displayConfidenceContext(
    probabilityData
) {

    const entries =
        Object.entries(
            probabilityData
        );

    // Sort highest to lowest
    entries.sort(
        function (a, b) {
            return (
                b[1].probability -
                a[1].probability
            );
        }
    );

    if (entries.length < 2) {
        return;
    }

    const topClass =
        entries[0][1];

    const secondClass =
        entries[1][1];

    const topProbability =
        topClass.probability * 100;

    const secondProbability =
        secondClass.probability * 100;

    const difference =
        topProbability -
        secondProbability;


    // -----------------------------------------
    // Find confidence container
    // -----------------------------------------

    const confidenceBox =
        confidenceLevel.closest(
            ".confidence"
        );

    if (!confidenceBox) {
        return;
    }


    // Remove previous message
    const existingMessage =
        confidenceBox.querySelector(
            ".confidence-context"
        );

    if (existingMessage) {
        existingMessage.remove();
    }


    // -----------------------------------------
    // Show near-tie message
    // -----------------------------------------

    if (difference <= 5) {

        const message =
            document.createElement(
                "div"
            );

        message.className =
            "confidence-context near-tie";

        message.innerHTML = `
            <strong>Close prediction</strong>
            <span>
                The top two class probabilities are
                separated by only
                ${difference.toFixed(2)}
                percentage points.
            </span>

            <div class="alternative-class">
                <span>Closest alternative</span>
                <strong>
                    ${secondClass.name}
                    ·
                    ${secondProbability.toFixed(2)}%
                </strong>
            </div>
        `;

        confidenceBox.appendChild(
            message
        );
    }
}


// =========================================
// Display Probabilities
// =========================================

function displayProbabilities(
    probabilityData
) {

    probabilities.innerHTML = "";


    const entries =
        Object.entries(
            probabilityData
        );


    // Sort from highest to lowest

    entries.sort(
        function (a, b) {

            return (
                b[1].probability -
                a[1].probability
            );
        }
    );


    entries.forEach(
        function ([classCode, info]) {

            const percentage =
                info.probability * 100;


            const row =
                document.createElement(
                    "div"
                );

            row.className =
                "probability-row";


            const name =
                document.createElement(
                    "div"
                );

            name.className =
                "probability-name";

            name.textContent =
                info.name;


            const bar =
                document.createElement(
                    "div"
                );

            bar.className =
                "probability-bar";


            const fill =
                document.createElement(
                    "div"
                );

            fill.className =
                "probability-fill";

            fill.style.width =
                `${percentage}%`;


            const value =
                document.createElement(
                    "div"
                );

            value.className =
                "probability-value";

            value.textContent =
                `${percentage.toFixed(2)}%`;


            bar.appendChild(
                fill
            );


            row.appendChild(
                name
            );

            row.appendChild(
                bar
            );

            row.appendChild(
                value
            );


            probabilities.appendChild(
                row
            );
        }
    );
}


// =========================================
// Clinical Context
// =========================================

function displayClinicalContext(
    context
) {

    clinicalContext.innerHTML = "";


    // -----------------------------------------
    // Urgent warning
    // -----------------------------------------

    if (context.urgent) {

        const warning =
            document.createElement(
                "div"
            );

        warning.className =
            "red-flag";


        const title =
            document.createElement(
                "strong"
            );

        title.textContent =
            "Important warning";


        const message =
            document.createElement(
                "div"
            );

        message.textContent =
            context.message;


        warning.appendChild(
            title
        );

        warning.appendChild(
            message
        );


        clinicalContext.appendChild(
            warning
        );


        // Red flags

        context.red_flags.forEach(
            function (flag) {

                const item =
                    document.createElement(
                        "div"
                    );

                item.className =
                    "context-flag";

                item.textContent =
                    flag;

                clinicalContext.appendChild(
                    item
                );
            }
        );

    }

    else {

        // -----------------------------------------
        // Normal contextual message
        // -----------------------------------------

        const message =
            document.createElement(
                "div"
            );

        message.className =
            "context-message";

        message.textContent =
            context.message;


        clinicalContext.appendChild(
            message
        );


        // -----------------------------------------
        // Context flags
        // -----------------------------------------

        if (
            context.flags &&
            context.flags.length > 0
        ) {

            const flagsContainer =
                document.createElement(
                    "div"
                );

            flagsContainer.className =
                "context-flags";


            context.flags.forEach(
                function (flag) {

                    const item =
                        document.createElement(
                            "div"
                        );

                    item.className =
                        "context-flag";

                    item.textContent =
                        flag;

                    flagsContainer.appendChild(
                        item
                    );
                }
            );


            clinicalContext.appendChild(
                flagsContainer
            );
        }
    }
}


// =========================================
// Build Backend URL
// =========================================

const API_URL =`${API_BASE_URL}/predict`;

    function buildUrl(path) {
    return API_BASE_URL + path;
}


// =========================================
// Loading State
// =========================================

function setLoading(isLoading) {

    if (isLoading) {

        loading.classList.remove(
            "hidden"
        );

        analyzeButton.disabled =
            true;

        analyzeButton.textContent =
            "Analyzing...";

    }

    else {

        loading.classList.add(
            "hidden"
        );

        analyzeButton.disabled =
            false;

        analyzeButton.textContent =
            "Analyze Image";
    }
}


// =========================================
// Error Handling
// =========================================

function showError(message) {

    errorMessage.textContent =
        message;

    errorMessage.classList.remove(
        "hidden"
    );
}


function clearError() {

    errorMessage.textContent =
        "";

    errorMessage.classList.add(
        "hidden"
    );
}


// =========================================
// New Analysis
// =========================================

newAnalysisButton.addEventListener(
    "click",
    function () {

        results.classList.add(
            "hidden"
        );

        selectedFile = null;

        cropCompleted = false;

        imageInput.value = "";

        imagePreview.src = "";

        previewContainer.classList.add(
            "hidden"
        );

        const cropStatus =
            document.getElementById(
                "cropStatus"
            );

        if (cropStatus) {
            cropStatus.remove();
        }

        clearError();

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }
);
