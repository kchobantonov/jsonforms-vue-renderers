<template>
  <div
    class="jsonforms-shadcn-mixed-tree-row"
    :class="{ active }"
    :data-mixed-tree-root="depth === 0 || undefined"
    :style="{ paddingInlineStart: `${depth * 1.15}rem` }"
  >
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      class="jsonforms-shadcn-mixed-tree-expander"
      :disabled="!expandable || filterActive"
      :aria-label="`${opened ? t('mixed.collapse', 'Collapse') : t('mixed.expand', 'Expand')} ${node.title}`"
      :aria-expanded="expandable ? filterActive || opened : undefined"
      @keydown.stop
      @click.stop="emit('toggle')"
    >
      <ChevronRightIcon
        v-if="expandable"
        aria-hidden="true"
        :class="{
          'jsonforms-shadcn-mixed-tree-expander-open': filterActive || opened,
        }"
      />
    </Button>
    <Button
      v-if="!renaming"
      type="button"
      variant="ghost"
      class="jsonforms-shadcn-mixed-tree-label"
      tabindex="-1"
    >
      <JsonTypeIcon class="jsonforms-shadcn-mixed-tree-type" :type="node.jsonType" />
      <span class="jsonforms-shadcn-mixed-tree-label-text">{{ node.title }}</span>
    </Button>
    <Field v-else class="jsonforms-mixed-rename-field">
      <Input
        v-model="renameValue"
        class="jsonforms-shadcn-input jsonforms-shadcn-mixed-rename-input"
        :aria-label="t('mixed.rename', 'Rename')"
        :aria-invalid="!!renameError"
        autofocus
        @click.stop
        v-on="renameInputEvents(node)"
      />
      <FieldError :errors="renameErrors" />
    </Field>
    <PropertyNameIndicator :name="nodeName" :message="nameError" :tooltip="ActionTooltip" />
    <div class="jsonforms-shadcn-mixed-tree-actions">
      <Tooltip v-if="depth === 0">
        <TooltipTrigger as-child>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            class="jsonforms-shadcn-mixed-tree-action"
            :aria-label="primitiveToggleLabel"
            :aria-pressed="showPrimitives"
            @keydown.stop
            @click.stop="emit('toggle-primitives')"
          >
            <component :is="showPrimitives ? EyeIcon : EyeOffIcon" aria-hidden="true" />
          </Button>
        </TooltipTrigger>
        <TooltipContent :aria-label="primitiveToggleLabel">{{
          primitiveToggleLabel
        }}</TooltipContent>
      </Tooltip>
      <Button
        v-if="node.canRename"
        type="button"
        variant="ghost"
        size="icon-xs"
        class="jsonforms-shadcn-mixed-tree-action jsonforms-shadcn-mixed-tree-secondary-action"
        :aria-label="t('mixed.rename', 'Rename')"
        :title="t('mixed.rename', 'Rename')"
        @keydown.stop
        @click.stop="emit('start-rename')"
      >
        <PencilIcon aria-hidden="true" />
      </Button>
      <Button
        v-if="node.canDelete"
        type="button"
        variant="destructive"
        size="icon-xs"
        class="jsonforms-shadcn-mixed-tree-action jsonforms-shadcn-mixed-tree-secondary-action"
        :aria-label="t('mixed.delete', 'Delete')"
        :title="t('mixed.delete', 'Delete')"
        @keydown.stop
        @click.stop="emit('delete')"
      >
        <Trash2Icon aria-hidden="true" />
      </Button>
    </div>
  </div>
</template>

<script setup lang="ts">
import ActionTooltip from '../../components/ActionTooltip.vue';
import { JsonTypeIcon, PropertyNameIndicator } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { MixedTreeNode, useMixedControl } from '@chobantonov/jsonforms-vue-renderer-common';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { Field, FieldError } from '@jsonforms-vue-shadcn-ui/field';
import { Tooltip, TooltipContent, TooltipTrigger } from '@jsonforms-vue-shadcn-ui/tooltip';
import { ChevronRightIcon, EyeIcon, EyeOffIcon, PencilIcon, Trash2Icon } from '@lucide/vue';
import { computed } from 'vue';
import { useTranslator } from '@jsonforms/vue';

const props = defineProps<{
  renameInputEvents: ReturnType<typeof useMixedControl>['renameInputEvents'];
  node: MixedTreeNode;
  nameError?: string;
  renameError?: string;
  depth: number;
  primitiveToggleLabel: string;
  showPrimitives: boolean;
  active: boolean;
  opened: boolean;
  filterActive: boolean;
  renaming: boolean;
}>();
const t = useTranslator();
const renameErrors = computed(() => [{ message: props.renameError }]);
const nodeName = computed(() => props.node.segments[props.node.segments.length - 1] ?? '');
const expandable = computed(() => !!props.node.children?.length);
const renameValue = defineModel<string>('renameValue', { required: true });
const emit = defineEmits<{
  toggle: [];
  'toggle-primitives': [];
  'start-rename': [];
  delete: [];
}>();
</script>

<style scoped>
.jsonforms-mixed-rename-field {
  flex: 1;
  min-inline-size: 0;
  margin-block-end: 0;
}

.jsonforms-shadcn-mixed-tree-row:focus-visible {
  outline: 2px solid var(--jsonforms-shadcn-ring);
  outline-offset: -2px;
}

.jsonforms-shadcn-mixed-tree-expander:dir(rtl)
  > svg:not(.jsonforms-shadcn-mixed-tree-expander-open) {
  transform: rotate(180deg);
}
</style>
