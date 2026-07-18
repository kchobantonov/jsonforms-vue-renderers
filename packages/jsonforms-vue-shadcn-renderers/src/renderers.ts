import { additionalRenderers } from './additional';
import { arrayRenderers } from './array';
import { cellRenderers } from './cells';
import { complexRenderers } from './complex';
import { controlRenderers } from './controls';
import { layoutRenderers } from './layouts';

export const shadcnCells = [...cellRenderers];

export const shadcnRenderers = [
  ...additionalRenderers,
  ...arrayRenderers,
  ...complexRenderers,
  ...controlRenderers,
  ...layoutRenderers,
];
