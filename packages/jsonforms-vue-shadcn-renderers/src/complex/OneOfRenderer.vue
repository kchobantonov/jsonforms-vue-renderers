<template>
  <OneOfContent :content="oneOf.content" v-bind="$attrs">
    <ControlWrapper
      v-if="oneOf.showSelector"
      v-bind="{ ...$attrs, ...controlWrapper }"
      :styles="styles"
      :applied-options="appliedOptions"
      :errors="oneOf.errors"
      data-oneof-field
    >
      <OneOfTabs
        v-if="oneOf.showTabs"
        ref="tabs"
        :items="oneOf.tabs"
        :value="oneOf.value"
        :aria="oneOf.tabA11y"
        :disabled="oneOf.selectionDisabled"
        @select="oneOf.selectValue"
      />
      <ClearableField
        v-else
        select
        :show="oneOf.showClear"
        :disabled="oneOf.selectionDisabled"
        @clear="oneOf.requestChange(null)"
      >
        <Select
          :model-value="oneOf.value ?? ''"
          :disabled="oneOf.selectionDisabled"
          v-bind="shadcnProps('SelectRoot')"
          @update:model-value="oneOf.selectValue"
        >
          <SelectTrigger
            ref="selector"
            :id="oneOf.control.id + '-input'"
            class="jsonforms-shadcn-select-trigger"
            v-bind="{ ...oneOf.selectorA11y, ...shadcnProps('SelectTrigger') }"
            :aria-describedby="oneOf.tabA11y['aria-describedby']"
            @focus="handleFocus"
            @blur="handleBlur"
          >
            <SelectValue :placeholder="oneOf.placeholder" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="option in oneOf.options" :key="option.value" :value="option.value">
              {{ option.label }}
            </SelectItem>
          </SelectContent>
        </Select>
      </ClearableField>
    </ControlWrapper>
    <template #confirmation>
      <Dialog :open="!!oneOf.pending" @update:open="oneOf.updateConfirmation">
        <DialogContent @close-auto-focus.prevent="restoreFocus" @interact-outside.prevent>
          <DialogHeader>
            <DialogTitle>{{ oneOf.confirmation.title }}</DialogTitle>
            <DialogDescription>{{ oneOf.confirmation.message }}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" @click="oneOf.close">{{
              oneOf.confirmation.cancel
            }}</Button>
            <Button type="button" @click="oneOf.confirm">{{ oneOf.confirmation.accept }}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </template>
  </OneOfContent>
</template>

<script setup lang="ts">
import { OneOfContent } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useOneOfSelection,
  useOneOfSelectorFocus,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { proxyRefs } from 'vue';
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
import OneOfTabs from './components/OneOfTabs.vue';
import ClearableField from '../controls/ClearableField.vue';
import ControlWrapper from '../controls/ControlWrapper.vue';
import { useShadcnControl } from '../util';

defineOptions({ inheritAttrs: false });
const props = defineProps(rendererProps<ControlElement>());
const restoreFocus = useOneOfSelectorFocus();
const oneOf = proxyRefs(useOneOfSelection(props as RendererProps<ControlElement>, restoreFocus));
const { controlWrapper, styles, appliedOptions, shadcnProps, handleFocus, handleBlur } =
  useShadcnControl(oneOf.binding);
</script>
