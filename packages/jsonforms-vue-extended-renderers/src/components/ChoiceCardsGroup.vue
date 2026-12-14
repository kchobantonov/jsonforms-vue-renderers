<template>
  <fieldset class="jsonforms-card-fieldset" :aria-describedby="describedBy">
    <legend v-if="label">{{ label }}</legend>
    <p v-if="description" :id="descriptionId">{{ description }}</p>
    <div class="jsonforms-card-choice-row">
      <div
        ref="group"
        class="jsonforms-card-group"
        role="radiogroup"
        :aria-label="label"
        :aria-invalid="invalid"
        :aria-required="required"
      >
        <ChoiceCardOption
          v-for="(card, index) in cards"
          :key="index"
          :card="card"
          :name="name"
          :config="config"
          :appearance="appearance"
          @change="select(index)"
        />
      </div>
      <ChoiceClearButton
        v-if="canClear"
        class="jsonforms-card-clear"
        :disabled="pending"
        :button="appearance?.button"
        :button-props="appearance?.clearProps"
        @clear="emit('select', null)"
      />
    </div>
  </fieldset>
</template>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import ChoiceCardOption from './ChoiceCardOption.vue';
import ChoiceClearButton from './ChoiceClearButton.vue';
import type { ChoiceCard } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ChoiceCardsAppearance } from './choiceCardsAppearance';

const props = defineProps<{
  cards: ChoiceCard[];
  name: string;
  label: string;
  description?: string;
  descriptionId: string;
  describedBy?: string;
  config?: Record<string, any>;
  invalid: boolean;
  required: boolean;
  canClear: boolean;
  pending: boolean;
  appearance?: ChoiceCardsAppearance;
}>();
const emit = defineEmits<{ select: [index: number | null] }>();
const group = useTemplateRef('group');

function select(index: number) {
  // The browser checks the new radio before the renderer accepts the change.
  // Keep the committed selection visible while pending edits or a dialog settle.
  group.value
    ?.querySelectorAll<HTMLInputElement>('input[type="radio"]')
    .forEach((radio, position) => {
      radio.checked = props.cards[position].active;
    });
  emit('select', index);
}

function focus() {
  const enabled = 'input[type="radio"]:not(:disabled)';
  const active = group.value?.querySelector<HTMLInputElement>(enabled + ':checked');
  (active ?? group.value?.querySelector<HTMLInputElement>(enabled))?.focus();
}

defineExpose({ focus });
</script>
