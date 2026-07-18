import { advancedPrimeVueRenderers } from './advanced';
import { primeVueExtendedCells } from './cells';

/**
 * Optional advanced PrimeVue renderers for actions, files, durations, null
 * values, split layouts, templates, and slots.
 */
export const primeVueExtendedRenderers = [...advancedPrimeVueRenderers];

export { advancedPrimeVueRenderers };
export { primeVueExtendedCells };
export * from './advanced';
export * from './cells';
