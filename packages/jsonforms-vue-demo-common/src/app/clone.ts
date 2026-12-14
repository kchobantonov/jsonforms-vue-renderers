import cloneDeep from 'lodash/cloneDeep';

/**
 * Clone mutable demo input while preserving functions used by custom rule conditions and testers.
 * `structuredClone` cannot clone functions and therefore cannot be used for all JSON Forms examples.
 */
export const cloneDemoValue = <T>(value: T): T => cloneDeep(value);
