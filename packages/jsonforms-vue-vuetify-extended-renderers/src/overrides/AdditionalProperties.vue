<template>
  <section class="jsonforms-vuetify-additional-properties">
    <div class="jsonforms-vuetify-property-actions">
      <VTextField
        v-model="newPropertyName"
        :label="t('additionalProperties.namePlaceholder', 'Property name')"
        :error-messages="newPropertyError"
        :disabled="!enabled"
        hide-details="auto"
        @keydown.enter.prevent="addProperty"
      />
      <VBtn
        icon="mdi-plus"
        :aria-label="t('additionalProperties.add', 'Add property')"
        :disabled="addPropertyDisabled"
        @click="addProperty"
      />
    </div>

    <div
      v-for="item in items"
      :key="item.name"
      :ref="(el) => setRow(item.name, el)"
      tabindex="-1"
      class="jsonforms-vuetify-additional-properties-item-row"
    >
      <AdditionalPropertyValue
        :item="item"
        :root-schema="control.rootSchema"
        :enabled="control.enabled"
        :update-literal-value="updateLiteralValue"
      />
      <div v-if="control.enabled" class="jsonforms-vuetify-property-actions">
        <VBtn
          icon="mdi-pencil"
          size="small"
          variant="text"
          :aria-label="t('additionalProperties.rename', 'Rename property')"
          :disabled="!canRename(item.name)"
          @click="openRename(item.name)"
        />
        <VBtn
          icon="mdi-delete-outline"
          size="small"
          variant="text"
          color="error"
          :aria-label="t('additionalProperties.delete', 'Remove property')"
          :disabled="!canDelete(item.name)"
          @click="requestDelete(item.name)"
        />
      </div>
    </div>

    <CollectionPager
      class="jsonforms-property-pager"
      :page="page"
      :page-count="pageCount"
      :page-size="pageSize"
      :page-sizes="pageSizes"
      :total="total"
      :issues="issues"
      @issue="revealIssue"
      @page="goToPage"
      @size="changePageSize"
    />

    <VDialog
      :model-value="renameOpen"
      :aria-label="t('additionalProperties.renameTitle', 'Rename property')"
      max-width="28rem"
      @update:model-value="onRenameVisibility"
      @after-leave="restoreRenameFocus"
    >
      <VCard :title="t('additionalProperties.renameTitle', 'Rename property')">
        <VCardText>
          <VTextField
            v-model="renameValue"
            :label="t('additionalProperties.namePlaceholder', 'Property name')"
            :error-messages="renameError"
            autofocus
            @keydown.enter.prevent="confirmRename"
          />
        </VCardText>
        <VCardActions>
          <VSpacer />
          <VBtn @click="cancelRename">{{ t('confirm.decline', 'Cancel') }}</VBtn>
          <VBtn :disabled="renameDisabled" @click="confirmRename">{{
            t('additionalProperties.renameConfirm', 'Rename')
          }}</VBtn>
        </VCardActions>
      </VCard>
    </VDialog>

    <VDialog
      :model-value="deleteOpen"
      :aria-label="t('confirm.delete.title', 'Delete property?')"
      max-width="28rem"
      @update:model-value="onDeleteVisibility"
    >
      <VCard :title="t('confirm.delete.title', 'Delete property?')">
        <VCardText>{{ t('confirm.delete.message', 'Delete the selected property?') }}</VCardText>
        <VCardActions>
          <VSpacer />
          <VBtn @click="cancelDelete">{{ t('confirm.decline', 'Cancel') }}</VBtn>
          <VBtn color="error" @click="confirmDelete">{{ t('confirm.accept', 'Confirm') }}</VBtn>
        </VCardActions>
      </VCard>
    </VDialog>
  </section>
</template>

<script setup lang="ts">
import CollectionPager from '../components/CollectionPager.vue';
import {
  AdditionalPropertyValue,
  useAdditionalProperties,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useTranslator } from '@jsonforms/vue';
import { IsDynamicPropertyContext } from '@jsonforms/vue-vuetify';
import { computed, provide } from 'vue';
import {
  VBtn,
  VCard,
  VCardActions,
  VCardText,
  VDialog,
  VSpacer,
  VTextField,
} from 'vuetify/components';

const props = defineProps<{ input: any }>();
const t = useTranslator();
provide(IsDynamicPropertyContext, true);
const control = computed(() => props.input.control.value);

const {
  items,
  enabled,
  total,
  page,
  pageCount,
  pageSize,
  pageSizes,
  goToPage,
  changePageSize,
  issues,
  revealIssue,
  setRow,
  restoreRenameFocus,
  newPropertyName,
  newPropertyError,
  addPropertyDisabled,
  addProperty,
  renameValue,
  renameOpen,
  renameError,
  renameDisabled,
  canRename,
  openRename,
  cancelRename,
  confirmRename,
  deleteOpen,
  canDelete,
  requestDelete,
  cancelDelete,
  confirmDelete,
  updateLiteralValue,
} = useAdditionalProperties(control, (path, data) => props.input.handleChange(path, data));

const onRenameVisibility = (visible: boolean) => {
  if (!visible) cancelRename();
};
const onDeleteVisibility = (visible: boolean) => {
  if (!visible) cancelDelete();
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
</style>
