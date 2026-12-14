<template>
  <section class="jsonforms-shadcn-additional-properties">
    <div class="jsonforms-shadcn-additional-properties-new-row">
      <div v-if="additionalPropertiesTitle" class="jsonforms-shadcn-additional-properties-title">
        {{ additionalPropertiesTitle }}
      </div>
      <Field
        class="jsonforms-shadcn-additional-properties-input"
        :data-invalid="!!newPropertyError || undefined"
      >
        <FieldLabel
          class="jsonforms-shadcn-control-label"
          :for="`${control.id}-additional-property-name`"
        >
          {{ t('additionalProperties.namePlaceholder', 'Property name') }}
        </FieldLabel>
        <Input
          :id="`${control.id}-additional-property-name`"
          v-model="newPropertyName"
          class="jsonforms-shadcn-input"
          :disabled="!enabled"
          :aria-invalid="newPropertyError ? 'true' : undefined"
          @keydown.enter.prevent="addProperty"
        />
        <FieldError v-if="newPropertyError" class="jsonforms-shadcn-control-error">
          {{ newPropertyError }}
        </FieldError>
      </Field>
      <Button
        type="button"
        class="jsonforms-shadcn-button jsonforms-shadcn-button-primary jsonforms-shadcn-additional-properties-add"
        :disabled="addPropertyDisabled"
        :aria-label="t('additionalProperties.add', 'Add property')"
        title="Add property"
        @click="addProperty"
      >
        <PlusIcon aria-hidden="true" />
      </Button>
    </div>

    <div class="jsonforms-shadcn-additional-properties-items">
      <div
        v-for="element in items"
        :key="element.name"
        :ref="(el) => setRow(element.name, el)"
        tabindex="-1"
        class="jsonforms-shadcn-additional-properties-item-row"
      >
        <div class="jsonforms-shadcn-additional-properties-item-content">
          <AdditionalPropertyValue
            :item="element"
            :root-schema="control.rootSchema"
            :enabled="control.enabled"
            :update-literal-value="updateLiteralValue"
          />
        </div>
        <div v-if="control.enabled" class="jsonforms-shadcn-additional-properties-actions">
          <Button
            type="button"
            class="jsonforms-shadcn-button jsonforms-shadcn-button-ghost jsonforms-shadcn-button-icon jsonforms-shadcn-button-icon-xs"
            :aria-label="t('additionalProperties.rename', 'Rename property')"
            :disabled="!canRename(element.name)"
            title="Rename property"
            @click="openRename(element.name)"
          >
            <PencilIcon aria-hidden="true" />
          </Button>
          <Button
            type="button"
            class="jsonforms-shadcn-button jsonforms-shadcn-button-danger jsonforms-shadcn-button-icon jsonforms-shadcn-button-icon-xs"
            :disabled="!canDelete(element.name)"
            :aria-label="t('additionalProperties.delete', 'Remove property')"
            title="Remove property"
            @click="requestDelete(element.name)"
          >
            <Trash2Icon aria-hidden="true" />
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
    <Dialog :open="renameOpen" @update:open="!$event && cancelRename()">
      <DialogContent
        class="jsonforms-shadcn-rename-dialog-content"
        @close-auto-focus="restoreRenameFocus"
      >
        <form class="jsonforms-shadcn-rename-dialog-form" @submit.prevent="confirmRename">
          <DialogHeader
            ><DialogTitle>{{
              t('additionalProperties.renameTitle', 'Rename property')
            }}</DialogTitle></DialogHeader
          >
          <Field :data-invalid="!!renameError || undefined">
            <FieldLabel :for="`${control.id}-rename-property`">{{
              t('additionalProperties.namePlaceholder', 'Property name')
            }}</FieldLabel>
            <Input
              :id="`${control.id}-rename-property`"
              v-model="renameValue"
              class="jsonforms-shadcn-input"
              autofocus
              :aria-invalid="renameError ? 'true' : undefined"
            />
            <FieldError v-if="renameError" class="jsonforms-shadcn-control-error">
              {{ renameError }}
            </FieldError>
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" @click="cancelRename">{{
              t('confirm.decline', 'Cancel')
            }}</Button>
            <Button type="submit" :disabled="renameDisabled">{{
              t('additionalProperties.renameConfirm', 'Rename')
            }}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    <Dialog :open="deleteOpen" @update:open="!$event && cancelDelete()">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{{ t('confirm.delete.title', 'Delete property?') }}</DialogTitle>
          <DialogDescription>{{
            t('confirm.delete.message', 'Delete the selected property?')
          }}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" @click="cancelDelete">{{
            t('confirm.decline', 'Cancel')
          }}</Button>
          <Button type="button" variant="destructive" @click="confirmDelete">{{
            t('confirm.accept', 'Confirm')
          }}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
import { PencilIcon, PlusIcon, Trash2Icon } from '@lucide/vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@jsonforms-vue-shadcn-ui/dialog';
import { Field, FieldError, FieldLabel } from '@jsonforms-vue-shadcn-ui/field';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { IsDynamicPropertyContext } from '../../util';

const props = defineProps<{ input: any }>();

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
