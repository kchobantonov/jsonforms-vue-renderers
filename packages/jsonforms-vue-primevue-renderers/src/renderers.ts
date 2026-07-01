import { additionalRenderers } from './additional'
import { arrayRenderers } from './array'
import { cellRenderers } from './cells'
import { complexRenderers } from './complex'
import { controlRenderers } from './controls'
import { extendedRenderers } from './extended'
import { layoutRenderers } from './layouts'

export const primeVueCells = [...cellRenderers]

export const primeVueRenderers = [
  ...additionalRenderers,
  ...arrayRenderers,
  ...complexRenderers,
  ...controlRenderers,
  ...layoutRenderers
]

export const extendedPrimeVueRenderers = [
  ...extendedRenderers,
  ...primeVueRenderers
]
