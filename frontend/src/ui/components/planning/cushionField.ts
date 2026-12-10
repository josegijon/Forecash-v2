/** The cushion field's id: the board's cushion line brings it into view. */
export const CUSHION_FIELD_ID = "cushion-field";

export const focusCushionField = () => {
    const field = document.getElementById(CUSHION_FIELD_ID);
    field?.scrollIntoView({ behavior: "smooth", block: "center" });
    field?.focus({ preventScroll: true });
};
