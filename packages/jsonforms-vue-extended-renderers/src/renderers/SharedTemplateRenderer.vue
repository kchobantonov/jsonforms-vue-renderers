<template>
  <DispatchRenderer
    v-if="layout.visible && resolved && !cycle && active(resolved)"
    :schema="schemaFor(resolved)"
    :uischema="presentation ?? resolved"
    :path="layout.path"
    :enabled="layout.enabled"
    :readonly="layout.readonly"
    :renderers="layout.renderers"
    :cells="layout.cells"
  />
  <p
    v-else-if="layout.visible && (!resolved || cycle)"
    role="status"
    :data-template-diagnostic="problem"
  >
    {{ t(problem, problemMessage) }}
  </p>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from '../components/ExtendedDispatchRenderer';
import type { Layout } from '@jsonforms/core';
import {
  rendererProps,
  useDispatch,
  useJsonForms,
  useJsonFormsLayout,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue';
import {
  mergeTemplateSlotContents,
  templateMatches,
  toTemplateSlotContents,
} from '../core/template';
import { TemplateRenderSlotContentsKey, type TemplateElement } from '../core/types';
import {
  projectConditionalLayout,
  presentationWarning,
  watchUIDiagnostics,
  type UIDiagnostic,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { useConditionalFields } from '../util/useConditionalFields';

const props = defineProps(rendererProps<TemplateElement>());
const { layout } = useJsonFormsLayout(props as unknown as RendererProps<Layout>);
const jsonforms = useJsonForms();
const { active, schemaFor, boundary } = useConditionalFields(() => layout.value);
const dispatch = useDispatch();
const t = useTranslator();
const element = computed(() => layout.value.uischema as TemplateElement);
const parentContents = inject(TemplateRenderSlotContentsKey, undefined);
const local = computed(() => {
  const duplicateNames = new Set<string>();
  const contents = toTemplateSlotContents(element.value.elements, (name) =>
    duplicateNames.add(name),
  );
  return { contents, duplicateNames };
});
provide(
  TemplateRenderSlotContentsKey,
  computed(() => mergeTemplateSlotContents(parentContents?.value, local.value.contents)),
);

const matches = computed(() => templateMatches(jsonforms.uischemas, element.value.name));
const resolved = computed(() => matches.value[0]?.uischema);
const presentation = computed(
  () => resolved.value && projectConditionalLayout(resolved.value, boundary.value.projection),
);
const signature = computed(() => JSON.stringify([layout.value.path, element.value.name]));
type Ancestry = { dispatch: typeof dispatch; stack: ReadonlySet<string> };
const ancestryKey: InjectionKey<ComputedRef<Ancestry>> = Symbol.for(
  'jsonforms-vue-template-ancestry',
);
const parentAncestry = inject(ancestryKey, undefined);
const ancestors = computed(() =>
  parentAncestry?.value.dispatch === dispatch ? parentAncestry.value.stack : undefined,
);
const cycle = computed(() => ancestors.value?.has(signature.value) ?? false);
provide(
  ancestryKey,
  computed(() => ({ dispatch, stack: new Set([...(ancestors.value ?? []), signature.value]) })),
);

const problem = computed(() => (cycle.value ? 'template.cycle' : 'template.missing'));
const problemMessage = computed(() =>
  cycle.value
    ? 'This named template resolves through a cycle.'
    : 'This named template is not registered.',
);
const diagnostics = computed(() => {
  if (!layout.value.visible) return [];
  const warnings: UIDiagnostic[] = [];
  const { name } = element.value;
  if (cycle.value || !resolved.value) {
    warnings.push(
      presentationWarning(problem.value, `${problemMessage.value} (${JSON.stringify(name)})`),
    );
  } else if (matches.value.length > 1) {
    warnings.push(
      presentationWarning(
        'template.duplicate',
        `Several registered templates are named ${JSON.stringify(name)}. The first is used.`,
      ),
    );
  }
  if (local.value.duplicateNames.size) {
    const names = [...local.value.duplicateNames].map((duplicate) => JSON.stringify(duplicate));
    warnings.push(
      presentationWarning(
        'template.duplicateChildName',
        `Several caller children share a slot name (${names.join(', ')}). The last child for each name is used.`,
      ),
    );
  }
  return warnings;
});
watchUIDiagnostics(diagnostics);
</script>
