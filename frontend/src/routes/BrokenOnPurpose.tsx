/** Development only: throws while rendering, to see the error screen at /dev/error. */
export const BrokenOnPurpose = () => {
    throw new Error("Error de prueba: esta pantalla falla a propósito.");
};
