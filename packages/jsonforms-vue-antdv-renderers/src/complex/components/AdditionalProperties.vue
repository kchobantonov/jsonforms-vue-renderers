<template>
  <section tabindex="-1" class="jsonforms-antdv-additional-properties">
    <Alert
      v-if="editor.rejectedProperties.length"
      type="error"
      show-icon
      :message="t('additionalProperties.title', 'Additional properties')"
    >
      <template #description>
        <AdditionalPropertyRejections :messages="editor.rejectedProperties" />
      </template>
    </Alert>
    <div class="jsonforms-antdv-additional-properties-new-row">
      <div
        v-if="sectionTitle"
        class="jsonforms-antdv-additional-properties-title"
        :style="{ color: token.colorText }"
      >
        {{ sectionTitle }}
      </div>
      <FormItem
        class="jsonforms-antdv-additional-properties-input"
        :label="t('additionalProperties.namePlaceholder', 'Property name')"
        :colon="false"
        :html-for="`${control.id}-additional-property-name`"
        :validate-status="editor.newPropertyError ? 'error' : undefined"
        :help="editor.newPropertyError || undefined"
      >
        <Input
          :id="`${control.id}-additional-property-name`"
          v-model:value="editor.newPropertyName"
          :disabled="!editor.enabled"
          :status="editor.newPropertyError ? 'error' : undefined"
          :aria-invalid="editor.newPropertyError ? 'true' : undefined"
          @press-enter="editor.addProperty"
        />
      </FormItem>
      <Button
        html-type="button"
        type="primary"
        shape="circle"
        class="jsonforms-antdv-additional-properties-add"
        :disabled="editor.addPropertyDisabled"
        :aria-label="t('additionalProperties.add', 'Add property')"
        title="Add property"
        @click="editor.addProperty"
      >
        <PlusOutlined />
      </Button>
    </div>

    <div class="jsonforms-antdv-additional-properties-items">
      <div
        v-for="element in editor.items"
        :key="element.name"
        :data-empty-name="element.name === '' || undefined"
        :ref="(el) => editor.setRow(element.name, el)"
        tabindex="-1"
        class="jsonforms-antdv-additional-properties-item-row"
      >
        <div class="jsonforms-antdv-additional-properties-item-content">
          <AdditionalPropertyValue
            :item="element"
            :root-schema="control.rootSchema"
            :name-tooltip="ActionTooltip"
            :enabled="control.enabled"
            :update-literal-value="editor.updateLiteralValue"
          />
        </div>
        <div v-if="control.enabled" class="jsonforms-antdv-additional-properties-actions">
          <Button
            html-type="button"
            shape="circle"
            :aria-label="t('additionalProperties.rename', 'Rename property')"
            :disabled="!editor.canRename(element.name)"
            @click="editor.openRename(element.name)"
          >
            <EditOutlined />
          </Button>
          <Button
            danger
            html-type="button"
            shape="circle"
            class="jsonforms-antdv-additional-properties-remove"
            :disabled="!editor.canDelete(element.name)"
            :aria-label="t('additionalProperties.delete', 'Remove property')"
            title="Remove property"
            @click="editor.requestDelete(element.name, $event)"
          >
            <DeleteOutlined />
          </Button>
        </div>
      </div>
    </div>
    <CollectionPager
      class="jsonforms-property-pager"
      v-bind="editor.pagerProps"
      @issue="editor.revealIssue"
      @page="editor.goToPage"
      @size="editor.changePageSize"
    />
    <Modal
      :open="editor.renameOpen"
      :after-close="editor.restoreRenameFocus"
      :focus-trigger-after-close="false"
      :get-container="false"
      :title="t('additionalProperties.renameTitle', 'Rename property')"
      :ok-text="t('additionalProperties.renameConfirm', 'Rename')"
      :cancel-text="t('confirm.decline', 'Cancel')"
      :ok-button-props="{ disabled: editor.renameDisabled }"
      @ok="editor.confirmRename"
      @cancel="editor.cancelRename"
    >
      <FormItem
        :label="t('additionalProperties.namePlaceholder', 'Property name')"
        :html-for="`${control.id}-rename-property`"
        :help="editor.renameError || undefined"
        :validate-status="editor.renameError ? 'error' : undefined"
      >
        <Input
          :id="`${control.id}-rename-property`"
          v-model:value="editor.renameValue"
          autofocus
          @press-enter="editor.confirmRename"
        />
      </FormItem>
    </Modal>
    <CollectionRemoveDialog :removal="editor.deleteDialog" />
  </section>
</template>

<script setup lang="ts">
import ActionTooltip from '../../components/ActionTooltip.vue';
import CollectionRemoveDialog from '../../components/CollectionRemoveDialog.vue';
import CollectionPager from '../../components/CollectionPager.vue';
import { computed } from 'vue';
import {
  AdditionalPropertyRejections,
  AdditionalPropertyValue,
  useAdditionalPropertySection,
  type AdditionalPropertySectionProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons-vue';
import { Alert, Button, Form, Input, Modal, theme } from 'ant-design-vue';
import { IsDynamicPropertyContext } from '../../util';

const props = defineProps<AdditionalPropertySectionProps>();
const FormItem = Form.Item;
const { token } = theme.useToken();
const propertyTitleFontSize = computed(() => `${token.value.fontSize}px`);
const { control, editor, sectionTitle, t } = useAdditionalPropertySection(
  props,
  IsDynamicPropertyContext,
);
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

.jsonforms-antdv-additional-properties-item-row[data-empty-name] {
  flex-direction: column;
  align-items: stretch;
  gap: 0.25rem;
}

[data-empty-name] > .jsonforms-antdv-additional-properties-actions {
  order: -1;
  align-self: flex-end;
}
</style>
