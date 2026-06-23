import { additionalRenderers } from './additional'
import { advancedPrimeVueRenderers } from './advanced'
import { arrayRenderers } from './array'
import { complexRenderers } from './complex'
import { controlRenderers } from './controls'
import { extendedRenderers } from './extended'
import { layoutRenderers } from './layouts'

export const primeVueRenderers = [
  ...additionalRenderers,
  ...arrayRenderers,
  ...complexRenderers,
  ...controlRenderers,
  ...layoutRenderers
]

export const extendedPrimeVueRenderers = [...extendedRenderers, ...primeVueRenderers]

export const primeVueExtendedRenderers = [
  ...advancedPrimeVueRenderers,
  ...extendedPrimeVueRenderers,
]
