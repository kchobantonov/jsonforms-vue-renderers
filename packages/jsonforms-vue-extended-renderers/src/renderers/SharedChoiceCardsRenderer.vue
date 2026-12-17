<template>
  <section v-if="control.visible" class="jsonforms-card-field" :style="theme">
    <ChoiceCardsGroup
      ref="group"
      :cards="cards"
      :name="groupId"
      :label="control.label"
      :description="control.description"
      :description-id="descriptionId"
      :described-by="describedBy"
      :presentation-context="{ schema: control.schema, path: control.path }"
      :invalid="!!errors"
      :required="control.required"
      :can-clear="canClear"
      :pending="!!pending"
      :show-selector="showSelector"
      :appearance="appearance"
      @select="select"
    >
      <p v-if="invalidValue" class="jsonforms-card-error">{{ invalidValue }}</p>
      <p v-if="errors" :id="errorId" class="jsonforms-card-error" role="alert">
        {{ errors }}
      </p>
      <DispatchRenderer
        v-if="enclosingLayout"
        :schema="enclosingSchema"
        :uischema="enclosingLayout"
        v-bind="dispatchProps"
      />
      <CombinatorBranch
        v-if="detail"
        :key="selected"
        :direct="!showSelector"
        :schema="detail.schema"
        :validation-schema="validationSchema"
        :validate-active-branch="control.uischema.options?.validateActiveBranch"
        :uischema="withoutEnclosingFields(detail.uischema)"
        v-bind="dispatchProps"
      />
    </ChoiceCardsGroup>
    <MixedTypeConfirmation
      v-if="pending"
      :id="groupId"
      operation="branchChange"
      :button="appearance?.button"
      :cancel-props="appearance?.cancelProps"
      :confirm-props="appearance?.confirmProps"
      @confirm="confirm"
      @cancel="close"
    />
  </section>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from '../components/ExtendedDispatchRenderer';
import { useChoiceCards } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { nextTick, useTemplateRef, type CSSProperties, type PropType } from 'vue';
import type { ChoiceCardsAppearance } from '../components/choiceCardsAppearance';
import CombinatorBranch from '../components/CombinatorBranch.vue';
import ChoiceCardsGroup from '../components/ChoiceCardsGroup.vue';
import MixedTypeConfirmation from '../components/MixedTypeConfirmation.vue';

const props = defineProps({
  ...rendererProps<ControlElement>(),
  theme: Object as PropType<CSSProperties>,
  appearance: Object as PropType<ChoiceCardsAppearance>,
});
const group = useTemplateRef('group');
const {
  control,
  groupId,
  cards,
  descriptionId,
  describedBy,
  canClear,
  showSelector,
  pending,
  select,
  invalidValue,
  errorId,
  errors,
  enclosingLayout,
  enclosingSchema,
  dispatchProps,
  detail,
  selected,
  validationSchema,
  withoutEnclosingFields,
  confirm,
  close,
} = useChoiceCards(props as RendererProps<ControlElement>, () => {
  void nextTick(() => group.value?.focus());
});
</script>

<style src="./choiceCards.css"></style>
