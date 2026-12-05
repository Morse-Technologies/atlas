export const MIN_ZOOM = 0.6;
export const MAX_ZOOM = 2;
const ZOOM_STEP = 0.2;

/** One step in or out, kept to one decimal so the steps do not drift. */
export const stepZoom = (zoom: number, direction: 1 | -1) => +(zoom + direction * ZOOM_STEP).toFixed(1);
