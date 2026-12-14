import type { VNode } from 'vue';

export function encodeDemoElementData(data: unknown) {
  return typeof data === 'string' ? JSON.stringify(data) : data;
}

export function demoFormElementInputs(data: unknown, schema: unknown) {
  // Vue's DOM prop patcher coerces nullish values according to the element's
  // previous property type. The JSON Forms inputs must preserve those values.
  const assign = ({ el }: VNode) => {
    if (el) Object.assign(el, { data: encodeDemoElementData(data), schema });
  };
  return { onVnodeBeforeMount: assign, onVnodeBeforeUpdate: assign };
}
