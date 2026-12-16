<template>
  <section tabindex="-1" class="jsonforms-shadcn-additional-properties" :data-embedded="embedded">
    <Alert v-if="editor.rejectedProperties.length" variant="destructive">
      <AlertTitle>
        <CircleAlertIcon :size="16" aria-hidden="true" />
        {{ t('additionalProperties.title', 'Additional properties') }}
      </AlertTitle>
      <AlertDescription>
        <AdditionalPropertyRejections :messages="editor.rejectedProperties" />
      </AlertDescription>
    </Alert>
    <div class="jsonforms-shadcn-additional-properties-new-row">
      <div v-if="sectionTitle" class="jsonforms-shadcn-additional-properties-title">
        {{ sectionTitle }}
      </div>
      <Field
        class="jsonforms-shadcn-additional-properties-input"
        :data-invalid="!!editor.newPropertyError || undefined"
      >
        <FieldLabel
          class="jsonforms-shadcn-control-label"
          :for="`${control.id}-additional-property-name`"
        >
          {{ t('additionalProperties.namePlaceholder', 'Property name') }}
        </FieldLabel>
        <Input
          :id="`${control.id}-additional-property-name`"
          v-model="editor.newPropertyName"
          class="jsonforms-shadcn-input"
          :disabled="!editor.enabled"
          :aria-invalid="editor.newPropertyError ? 'true' : undefined"
          @keydown.enter.prevent="editor.addProperty"
        />
        <FieldError v-if="editor.newPropertyError" class="jsonforms-shadcn-control-error">
          {{ editor.newPropertyError }}
        </FieldError>
      </Field>
      <Button
        type="button"
        class="jsonforms-shadcn-button jsonforms-shadcn-button-primary jsonforms-shadcn-additional-properties-add"
        :disabled="editor.addPropertyDisabled"
        :aria-label="t('additionalProperties.add', 'Add property')"
        title="Add property"
        @click="editor.addProperty"
      >
        <PlusIcon aria-hidden="true" />
      </Button>
    </div>

    <div class="jsonforms-shadcn-additional-properties-items">
      <div
        v-for="element in editor.items"
        :key="element.name"
        :data-empty-name="element.name === '' || undefined"
        :ref="(el) => editor.setRow(element.name, el)"
        tabindex="-1"
        class="jsonforms-shadcn-additional-properties-item-row"
      >
        <div class="jsonforms-shadcn-additional-properties-item-content">
          <AdditionalPropertyValue
            :item="element"
            :root-schema="control.rootSchema"
            :name-tooltip="ActionTooltip"
            :enabled="control.enabled"
            :update-literal-value="editor.updateLiteralValue"
          />
        </div>
        <div v-if="control.enabled" class="jsonforms-shadcn-additional-properties-actions">
          <Button
            type="button"
            class="jsonforms-shadcn-button jsonforms-shadcn-button-ghost jsonforms-shadcn-button-icon jsonforms-shadcn-button-icon-xs"
            :aria-label="t('additionalProperties.rename', 'Rename property')"
            :disabled="!editor.canRename(element.name)"
            title="Rename property"
            @click="editor.openRename(element.name)"
          >
            <PencilIcon aria-hidden="true" />
          </Button>
          <Button
            type="button"
            class="jsonforms-shadcn-button jsonforms-shadcn-button-danger jsonforms-shadcn-button-icon jsonforms-shadcn-button-icon-xs"
            :disabled="!editor.canDelete(element.name)"
            :aria-label="t('additionalProperties.delete', 'Remove property')"
            title="Remove property"
            @click="editor.requestDelete(element.name, $event)"
          >
            <Trash2Icon aria-hidden="true" />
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
    <Dialog :open="editor.renameOpen" @update:open="!$event && editor.cancelRename()">
      <DialogContent
        class="jsonforms-shadcn-rename-dialog-content"
        @close-auto-focus="editor.restoreRenameFocus"
      >
        <form class="jsonforms-shadcn-rename-dialog-form" @submit.prevent="editor.confirmRename">
          <DialogHeader
            ><DialogTitle>{{
              t('additionalProperties.renameTitle', 'Rename property')
            }}</DialogTitle></DialogHeader
          >
          <Field :data-invalid="!!editor.renameError || undefined">
            <FieldLabel :for="`${control.id}-rename-property`">{{
              t('additionalProperties.namePlaceholder', 'Property name')
            }}</FieldLabel>
            <Input
              :id="`${control.id}-rename-property`"
              v-model="editor.renameValue"
              class="jsonforms-shadcn-input"
              autofocus
              :aria-invalid="editor.renameError ? 'true' : undefined"
            />
            <FieldError v-if="editor.renameError" class="jsonforms-shadcn-control-error">
              {{ editor.renameError }}
            </FieldError>
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" @click="editor.cancelRename">{{
              t('confirm.decline', 'Cancel')
            }}</Button>
            <Button type="submit" :disabled="editor.renameDisabled">{{
              t('additionalProperties.renameConfirm', 'Rename')
            }}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    <CollectionRemoveDialog :removal="editor.deleteDialog" />
  </section>
</template>

<script setup lang="ts">
import ActionTooltip from '../../components/ActionTooltip.vue';
import CollectionRemoveDialog from '../../components/CollectionRemoveDialog.vue';
import CollectionPager from '../../components/CollectionPager.vue';
import {
  AdditionalPropertyRejections,
  AdditionalPropertyValue,
  useAdditionalPropertySection,
  type AdditionalPropertySectionProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { CircleAlertIcon, PencilIcon, PlusIcon, Trash2Icon } from '@lucide/vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@jsonforms-vue-shadcn-ui/dialog';
import { Alert, AlertDescription, AlertTitle } from '@jsonforms-vue-shadcn-ui/alert';
import { Field, FieldError, FieldLabel } from '@jsonforms-vue-shadcn-ui/field';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { IsDynamicPropertyContext } from '../../util';

const props = defineProps<AdditionalPropertySectionProps>();
const { control, editor, sectionTitle, t } = useAdditionalPropertySection(
  props,
  IsDynamicPropertyContext,
);
</script>

<style scoped>
.jsonforms-shadcn-additional-properties-item-row[data-empty-name] {
  display: grid;
  gap: 0.25rem;
}

[data-empty-name] > .jsonforms-shadcn-additional-properties-actions {
  position: static;
  grid-row: 1;
  justify-self: end;
}
</style>
