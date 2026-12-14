<template>
  <template v-if="control.visible">
    <DispatchRenderer
      v-if="enclosingLayout"
      v-bind="dispatchProps"
      :schema="enclosingSchema"
      :uischema="enclosingLayout"
    />
    <ControlWrapper
      v-if="showTabs || showDropdown"
      v-bind="{ ...$attrs, ...controlWrapper }"
      :styles="styles"
      :applied-options="appliedOptions"
      data-oneof-field
    >
      <Tabs
        v-if="showTabs"
        ref="tabs"
        class="jsonforms-shadcn-categorization"
        :model-value="value ?? ''"
        @update:model-value="selectValue"
      >
        <TabsList class="jsonforms-shadcn-tabs-list" :aria-label="control.label">
          <TabsTrigger
            v-for="(title, index) in labels"
            :key="index"
            :value="String(index)"
            :disabled="selectionDisabled"
            class="jsonforms-shadcn-tab-trigger"
          >
            {{ title }}
          </TabsTrigger>
        </TabsList>
        <TabsContent v-for="(_, index) in labels" :key="index" :value="String(index)">
          <CombinatorBranch v-if="selected === index && branch" v-bind="branch" />
        </TabsContent>
      </Tabs>
      <ClearableField
        v-else
        select
        :show="showClear"
        :disabled="selectionDisabled"
        @clear="requestChange(null)"
      >
        <Select
          :model-value="value ?? ''"
          :disabled="selectionDisabled"
          v-bind="shadcnProps('SelectRoot')"
          @update:model-value="selectValue"
        >
          <SelectTrigger
            ref="selector"
            :id="control.id + '-input'"
            :aria-label="control.label || placeholder"
            :aria-required="control.required || undefined"
            :aria-invalid="!!control.errors"
            class="jsonforms-shadcn-select-trigger"
            v-bind="shadcnProps('SelectTrigger')"
            @focus="handleFocus"
            @blur="handleBlur"
          >
            <SelectValue :placeholder="placeholder" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="option in options" :key="option.value" :value="option.value">
              {{ option.label }}
            </SelectItem>
          </SelectContent>
        </Select>
      </ClearableField>
    </ControlWrapper>
    <CombinatorBranch
      v-if="!showTabs && branch"
      :key="selected!"
      v-bind="{ ...(!showTabs && !showDropdown ? $attrs : {}), ...branch }"
    />
    <Dialog :open="!!pending" @update:open="!$event && close()">
      <DialogContent @close-auto-focus.prevent="restoreFocus" @interact-outside.prevent>
        <DialogHeader>
          <DialogTitle>{{ confirmation.title }}</DialogTitle>
          <DialogDescription>{{ confirmation.message }}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" @click="close">{{ confirmation.cancel }}</Button>
          <Button type="button" @click="confirm">{{ confirmation.accept }}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </template>
</template>

<script setup lang="ts">
import { CombinatorBranch } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useOneOfSelection } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { DispatchRenderer, rendererProps, type RendererProps } from '@jsonforms/vue';
import { nextTick, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@jsonforms-vue-shadcn-ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@jsonforms-vue-shadcn-ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@jsonforms-vue-shadcn-ui/tabs';
import ClearableField from '../controls/ClearableField.vue';
import ControlWrapper from '../controls/ControlWrapper.vue';
import { useShadcnControl } from '../util';

defineOptions({ inheritAttrs: false });
const props = defineProps(rendererProps<ControlElement>());
const selector = useTemplateRef<ComponentPublicInstance>('selector');
const tabs = useTemplateRef<ComponentPublicInstance>('tabs');
function restoreFocus() {
  void nextTick(() => {
    const input = selector.value?.$el as HTMLElement | undefined;
    const tabList = tabs.value?.$el as HTMLElement | undefined;
    const target = input?.matches('[role="combobox"]')
      ? input
      : (input?.querySelector<HTMLElement>('[role="combobox"]') ??
        tabList?.querySelector<HTMLElement>(
          '[role="tab"][aria-selected="true"], [role="tab"][tabindex="0"]',
        ));
    target?.focus();
  });
}
const {
  binding,
  control,
  placeholder,
  dispatchProps,
  enclosingSchema,
  enclosingLayout,
  selectionDisabled,
  selected,
  showClear,
  labels,
  branch,
  pending,
  requestChange,
  close,
  confirm,
  showTabs,
  showDropdown,
  options,
  value,
  confirmation,
  selectValue,
} = useOneOfSelection(props as RendererProps<ControlElement>, restoreFocus);
const { controlWrapper, styles, appliedOptions, shadcnProps, handleFocus, handleBlur } =
  useShadcnControl(binding);
</script>
