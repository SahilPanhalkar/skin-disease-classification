def assess_clinical_context(data):
    """
    Rule-based clinical context assessment.

    This module does NOT diagnose a disease, allergy, or
    inflammatory condition.

    It only identifies reported symptoms and contextual
    features that may warrant additional attention.
    """

    flags = []
    red_flags = []

    # --------------------------------------------------
    # Read questionnaire responses
    # --------------------------------------------------

    sudden_onset = data.get("sudden_onset", False)
    intense_itching = data.get("intense_itching", False)
    spreading = data.get("rapid_spreading", False)
    widespread = data.get("widespread", False)

    new_cosmetic = data.get("new_cosmetic", False)
    new_medicine = data.get("new_medicine", False)
    new_food = data.get(
        "new_food_or_environment",
        False
    )

    breathing_difficulty = data.get(
        "breathing_difficulty",
        False
    )

    facial_swelling = data.get(
        "facial_swelling",
        False
    )

    blistering = data.get(
        "blistering_or_skin_peeling",
        False
    )

    # --------------------------------------------------
    # Identify urgent warning signs
    # --------------------------------------------------

    if breathing_difficulty:
        red_flags.append(
            "Breathing difficulty was reported."
        )

    if facial_swelling:
        red_flags.append(
            "Facial swelling was reported."
        )

    if blistering:
        red_flags.append(
            "Blistering or significant skin peeling "
            "was reported."
        )

    urgent = len(red_flags) > 0

    # --------------------------------------------------
    # Identify contextual features
    # --------------------------------------------------

    exposure = (
        new_cosmetic
        or new_medicine
        or new_food
    )

    if sudden_onset:
        flags.append(
            "Sudden onset was reported."
        )

    if intense_itching:
        flags.append(
            "Intense itching was reported."
        )

    if spreading:
        flags.append(
            "Rapid spreading was reported."
        )

    if widespread:
        flags.append(
            "Widespread skin involvement was reported."
        )

    if exposure:
        flags.append(
            "A recent cosmetic, medicine, food, "
            "or environmental exposure was reported."
        )

    # --------------------------------------------------
    # Contextual pattern
    # --------------------------------------------------

    possible_inflammatory_pattern = (
        sudden_onset
        and intense_itching
        and exposure
    )

    if possible_inflammatory_pattern:
        flags.append(
            "The combination of sudden onset, "
            "prominent itching, and recent exposure "
            "can be associated with several causes, "
            "including inflammatory or allergic conditions."
        )

    # --------------------------------------------------
    # Generate message
    # --------------------------------------------------

    if urgent:

        message = (
            "One or more warning symptoms were reported. "
            "Prompt medical evaluation may be appropriate."
        )

    elif possible_inflammatory_pattern:

        message = (
            "The reported symptoms provide additional "
            "clinical context. Several conditions can "
            "present with these features, and the image "
            "classifier cannot determine the underlying cause."
        )

    elif flags:

        message = (
            "Additional clinical context was reported. "
            "These responses do not change the image "
            "classifier's prediction."
        )

    else:

        message = (
            "No additional contextual features were "
            "reported."
        )

    # --------------------------------------------------
    # Return structured result
    # --------------------------------------------------

    return {
        "urgent": urgent,
        "red_flags": red_flags,
        "flags": flags,
        "possible_inflammatory_pattern":
            possible_inflammatory_pattern,
        "message": message
    }