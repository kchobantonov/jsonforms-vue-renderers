<template>
  <div class="jsonforms-card" :class="card.classes">
    <input
      :id="card.id"
      type="radio"
      :name="name"
      :checked="card.active"
      :disabled="card.disabled"
      :aria-labelledby="card.labelId"
      @change="$emit('change', $event)"
    />
    <label :for="card.id" class="jsonforms-card-hitarea"></label>
    <component
      :is="appearance?.surface ?? 'div'"
      v-bind="appearance?.surfaceProps"
      class="jsonforms-card-surface"
      :class="{ 'jsonforms-card-native-surface': !appearance }"
    >
      <div class="jsonforms-card-body">
        <div v-if="card.presentation" aria-hidden="true" inert>
          <ChoiceCardContent
            :content="card.presentation"
            :presentation-context="presentationContext"
          />
        </div>
        <span :id="card.labelId" class="jsonforms-card-label">{{ card.label }}</span>
      </div>
    </component>
  </div>
</template>

<script setup lang="ts">
import ChoiceCardContent from './ChoiceCardContent.vue';
import type { RendererProps } from '@jsonforms/vue';
import type { ChoiceCard } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ChoiceCardsAppearance } from './choiceCardsAppearance';

defineProps<{
  card: ChoiceCard;
  name: string;
  presentationContext: Pick<RendererProps, 'schema' | 'path'>;
  appearance?: ChoiceCardsAppearance;
}>();
defineEmits<{ change: [event: Event] }>();
</script>
