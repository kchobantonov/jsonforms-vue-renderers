export { default as ColorCellRenderer } from './ColorCellRenderer.vue';
export { colorCellRendererEntry } from './ColorCellRenderer.entry';
export { default as DurationCellRenderer } from './DurationCellRenderer.vue';
export { durationCellRendererEntry } from './DurationCellRenderer.entry';

import { colorCellRendererEntry } from './ColorCellRenderer.entry';
import { durationCellRendererEntry } from './DurationCellRenderer.entry';

export const primeVueExtendedCells = [colorCellRendererEntry, durationCellRendererEntry];
