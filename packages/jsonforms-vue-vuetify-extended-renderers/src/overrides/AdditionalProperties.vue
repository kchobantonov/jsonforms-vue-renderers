<template>
  <section tabindex="-1" class="jsonforms-vuetify-additional-properties">
    <VAlert
      v-if="editor.rejectedProperties.length"
      type="error"
      variant="tonal"
      :title="t('additionalProperties.title', 'Additional properties')"
    >
      <AdditionalPropertyRejections :messages="editor.rejectedProperties" />
    </VAlert>
    <VCardSubtitle v-if="sectionTitle">
      {{ sectionTitle }}
    </VCardSubtitle>
    <div class="jsonforms-vuetify-property-actions">
      <VTextField
        v-model="editor.newPropertyName"
        :label="t('additionalProperties.namePlaceholder', 'Property name')"
        :error-messages="editor.newPropertyError"
        :disabled="!editor.enabled"
        hide-details="auto"
        @keydown.enter.prevent="editor.addProperty"
      />
      <VBtn
        :icon="icons.current.value.itemAdd"
        variant="text"
        color="primary"
        :aria-label="t('additionalProperties.add', 'Add property')"
        :disabled="editor.addPropertyDisabled"
        @click="editor.addProperty"
      />
    </div>

    <div
      v-for="item in editor.items"
      :key="item.name"
      :data-empty-name="item.name === '' || undefined"
      :ref="(el) => editor.setRow(item.name, el)"
      tabindex="-1"
      class="jsonforms-vuetify-additional-properties-item-row"
    >
      <AdditionalPropertyValue
        :item="item"
        :root-schema="control.rootSchema"
        :name-tooltip="ActionTooltip"
        :enabled="control.enabled"
        :update-literal-value="editor.updateLiteralValue"
      />
      <div v-if="control.enabled" class="jsonforms-vuetify-property-actions">
        <VBtn
          icon="mdi-pencil"
          size="small"
          variant="text"
          :aria-label="t('additionalProperties.rename', 'Rename property')"
          :disabled="!editor.canRename(item.name)"
          @click="editor.openRename(item.name)"
        />
        <VBtn
          :icon="icons.current.value.itemDelete"
          size="small"
          variant="text"
          color="error"
          :aria-label="t('additionalProperties.delete', 'Remove property')"
          :disabled="!editor.canDelete(item.name)"
          @click="editor.requestDelete(item.name, $event)"
        />
      </div>
    </div>

    <CollectionPager
      class="jsonforms-property-pager"
      v-bind="editor.pagerProps"
      @issue="editor.revealIssue"
      @page="editor.goToPage"
      @size="editor.changePageSize"
    />

    <VDialog
      :model-value="editor.renameOpen"
      :aria-label="t('additionalProperties.renameTitle', 'Rename property')"
      max-width="28rem"
      @update:model-value="onRenameVisibility"
      @after-leave="editor.restoreRenameFocus"
    >
      <VCard :title="t('additionalProperties.renameTitle', 'Rename property')">
        <VCardText>
          <VTextField
            v-model="editor.renameValue"
            :label="t('additionalProperties.namePlaceholder', 'Property name')"
            :error-messages="editor.renameError"
            autofocus
            @keydown.enter.prevent="editor.confirmRename"
          />
        </VCardText>
        <VCardActions>
          <VSpacer />
          <VBtn @click="editor.cancelRename">{{ t('confirm.decline', 'Cancel') }}</VBtn>
          <VBtn :disabled="editor.renameDisabled" @click="editor.confirmRename">{{
            t('additionalProperties.renameConfirm', 'Rename')
          }}</VBtn>
        </VCardActions>
      </VCard>
    </VDialog>

    <CollectionRemoveDialog :removal="editor.deleteDialog" />
  </section>
</template>

<script setup lang="ts">
import ActionTooltip from '../components/ActionTooltip.vue';
import CollectionRemoveDialog from '../components/CollectionRemoveDialog.vue';
import CollectionPager from '../components/CollectionPager.vue';
import { useIcons } from '../icons';
import {
  AdditionalPropertyRejections,
  AdditionalPropertyValue,
  useAdditionalPropertySection,
  type AdditionalPropertySectionProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { IsDynamicPropertyContext } from '@jsonforms/vue-vuetify';
import {
  VAlert,
  VBtn,
  VCard,
  VCardSubtitle,
  VCardActions,
  VCardText,
  VDialog,
  VSpacer,
  VTextField,
} from 'vuetify/components';

const props = defineProps<AdditionalPropertySectionProps>();
const icons = useIcons();
const { control, editor, sectionTitle, t } = useAdditionalPropertySection(
  props,
  IsDynamicPropertyContext,
);

const onRenameVisibility = (visible: boolean) => {
  if (!visible) editor.cancelRename();
};
</script>

<style scoped>
.jsonforms-vuetify-additional-properties-item-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.5rem;
  align-items: start;
  margin-block-start: 0.5rem;
}

.jsonforms-vuetify-property-actions {
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
}

.jsonforms-vuetify-additional-properties-item-row[data-empty-name] {
  grid-template-columns: minmax(0, 1fr);
  gap: 0.25rem;
}

[data-empty-name] > .jsonforms-vuetify-property-actions {
  grid-row: 1;
  justify-self: end;
}
</style>
