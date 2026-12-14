<template>
  <section class="jsonforms-antdv-additional-properties">
    <div class="jsonforms-antdv-additional-properties-new-row">
      <div
        v-if="additionalPropertiesTitle"
        class="jsonforms-antdv-additional-properties-title"
        :style="{ color: token.colorText }"
      >
        {{ additionalPropertiesTitle }}
      </div>
      <FormItem
        class="jsonforms-antdv-additional-properties-input"
        :label="t('additionalProperties.namePlaceholder', 'Property name')"
        :colon="false"
        :html-for="`${control.id}-additional-property-name`"
        :validate-status="newPropertyError ? 'error' : undefined"
        :help="newPropertyError || undefined"
      >
        <Input
          :id="`${control.id}-additional-property-name`"
          v-model:value="newPropertyName"
          :disabled="!enabled"
          :status="newPropertyError ? 'error' : undefined"
          :aria-invalid="newPropertyError ? 'true' : undefined"
          @press-enter="addProperty"
        />
      </FormItem>
      <Button
        html-type="button"
        type="primary"
        shape="circle"
        class="jsonforms-antdv-additional-properties-add"
        :disabled="addPropertyDisabled"
        :aria-label="t('additionalProperties.add', 'Add property')"
        title="Add property"
        @click="addProperty"
      >
        <PlusOutlined />
      </Button>
    </div>

    <div class="jsonforms-antdv-additional-properties-items">
      <div
        v-for="element in items"
        :key="element.name"
        :ref="(el) => setRow(element.name, el)"
        tabindex="-1"
        class="jsonforms-antdv-additional-properties-item-row"
      >
        <div class="jsonforms-antdv-additional-properties-item-content">
          <AdditionalPropertyValue
            :item="element"
            :root-schema="control.rootSchema"
            :enabled="control.enabled"
            :update-literal-value="updateLiteralValue"
          />
        </div>
        <div v-if="control.enabled" class="jsonforms-antdv-additional-properties-actions">
          <Button
            html-type="button"
            shape="circle"
            :aria-label="t('additionalProperties.rename', 'Rename property')"
            :disabled="!canRename(element.name)"
            @click="openRename(element.name)"
          >
            <EditOutlined />
          </Button>
          <Button
            danger
            html-type="button"
            shape="circle"
            class="jsonforms-antdv-additional-properties-remove"
            :disabled="!canDelete(element.name)"
            :aria-label="t('additionalProperties.delete', 'Remove property')"
            title="Remove property"
            @click="requestDelete(element.name)"
          >
            <DeleteOutlined />
          </Button>
        </div>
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
    <Modal
      :open="renameOpen"
      :after-close="restoreRenameFocus"
      :focus-trigger-after-close="false"
      :get-container="false"
      :title="t('additionalProperties.renameTitle', 'Rename property')"
      :ok-text="t('additionalProperties.renameConfirm', 'Rename')"
      :cancel-text="t('confirm.decline', 'Cancel')"
      :ok-button-props="{ disabled: renameDisabled }"
      @ok="confirmRename"
      @cancel="cancelRename"
    >
      <FormItem
        :label="t('additionalProperties.namePlaceholder', 'Property name')"
        :html-for="`${control.id}-rename-property`"
        :help="renameError || undefined"
        :validate-status="renameError ? 'error' : undefined"
      >
        <Input
          :id="`${control.id}-rename-property`"
          v-model:value="renameValue"
          autofocus
          @press-enter="confirmRename"
        />
      </FormItem>
    </Modal>
    <Modal
      v-if="deleteOpen"
      :open="true"
      :get-container="false"
      :title="t('confirm.delete.title', 'Delete property?')"
      :ok-text="t('confirm.accept', 'Confirm')"
      :cancel-text="t('confirm.decline', 'Cancel')"
      :ok-button-props="{ danger: true }"
      @ok="confirmDelete"
      @cancel="cancelDelete"
    >
      {{ t('confirm.delete.message', 'Delete the selected property?') }}
    </Modal>
  </section>
</template>

<script setup lang="ts">
import CollectionPager from '../../components/CollectionPager.vue';
import { useTranslator } from '@jsonforms/vue';
import { computed, provide } from 'vue';
import {
  AdditionalPropertyValue,
  useAdditionalProperties,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons-vue';
import { Button, Form, Input, Modal, theme } from 'ant-design-vue';
import { IsDynamicPropertyContext } from '../../util';

const props = defineProps<{ input: any }>();
const FormItem = Form.Item;
const { token } = theme.useToken();
const propertyTitleFontSize = computed(() => `${token.value.fontSize}px`);
const t = useTranslator();
provide(IsDynamicPropertyContext, true);
const control = computed(() => props.input.control.value);
const additionalPropertiesTitle = computed(() => control.value.schema.additionalProperties?.title);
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
</script>

<style scoped>
.jsonforms-antdv-additional-properties {
  display: grid;
  gap: 0.75rem;
  margin-block: 0.75rem;
  min-width: 0;
}

.jsonforms-antdv-additional-properties-new-row,
.jsonforms-antdv-additional-properties-item-row {
  display: flex;
  gap: 0.5rem;
  min-width: 0;
}

.jsonforms-antdv-additional-properties-new-row {
  align-items: flex-end;
}

.jsonforms-antdv-additional-properties-item-row {
  align-items: flex-start;
}

.jsonforms-antdv-additional-properties-title {
  padding-block-end: 0.35rem;
  font-size: v-bind(propertyTitleFontSize);
  font-weight: 650;
  min-width: 0;
}

.jsonforms-antdv-additional-properties-item-content {
  flex: 1 1 auto;
  min-width: 0;
}

.jsonforms-antdv-additional-properties-input {
  min-width: 0;
  flex: 1 1 auto;
  margin-block-end: 0;
}

.jsonforms-antdv-additional-properties-input :deep(.ant-form-item-row) {
  display: block;
}

.jsonforms-antdv-additional-properties-input :deep(.ant-form-item-label) {
  overflow: visible;
  padding: 0 0 0.25rem;
  text-align: start;
  white-space: normal;
}

.jsonforms-antdv-additional-properties-input :deep(.ant-form-item-label > label) {
  height: auto;
}

.jsonforms-antdv-additional-properties-items {
  display: grid;
  gap: 0.5rem;
}

.jsonforms-antdv-additional-properties-add,
.jsonforms-antdv-additional-properties-remove {
  flex: 0 0 auto;
}
.jsonforms-antdv-additional-properties-actions {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
</style>
