<template>
  <section class="jsonforms-reka-additional-properties">
    <div class="jsonforms-reka-additional-properties-new-row">
      <div v-if="additionalPropertiesTitle" class="jsonforms-reka-additional-properties-title">
        {{ additionalPropertiesTitle }}
      </div>
      <div class="jsonforms-reka-additional-properties-input">
        <label class="jsonforms-reka-control-label" :for="`${control.id}-additional-property-name`">
          Property name
        </label>
        <input
          :id="`${control.id}-additional-property-name`"
          v-model="newPropertyName"
          class="jsonforms-reka-input"
          :disabled="!isControlEditable(control)"
          :aria-invalid="newPropertyError ? 'true' : undefined"
          @keydown.enter.prevent="addProperty"
        />
        <div v-if="newPropertyError" class="jsonforms-reka-control-error">
          {{ newPropertyError }}
        </div>
      </div>
      <button
        type="button"
        class="jsonforms-reka-button jsonforms-reka-button-primary jsonforms-reka-additional-properties-add"
        :disabled="addPropertyDisabled"
        aria-label="Add property"
        title="Add property"
        @click="addProperty"
      >
        +
      </button>
    </div>

    <div class="jsonforms-reka-additional-properties-items">
      <div
        v-for="element in additionalPropertyItems"
        :key="element.propertyName"
        class="jsonforms-reka-additional-properties-item-row"
      >
        <div class="jsonforms-reka-additional-properties-item-content">
          <DispatchRenderer
            v-if="element.schema && element.uischema"
            :schema="element.schema"
            :uischema="element.uischema"
            :path="element.path"
            :enabled="control.enabled"
            :readonly="control.readonly"
            :renderers="control.renderers"
            :cells="control.cells"
          />
        </div>
        <div v-if="control.enabled" class="jsonforms-reka-additional-properties-actions">
          <button
            type="button"
            class="jsonforms-reka-button jsonforms-reka-button-ghost jsonforms-reka-button-icon jsonforms-reka-button-icon-xs"
            aria-label="Rename property"
            title="Rename property"
            @click="openRenameDialog(element.propertyName)"
          >
            <PenIcon />
          </button>
          <button
            type="button"
            class="jsonforms-reka-button jsonforms-reka-button-danger jsonforms-reka-button-icon jsonforms-reka-button-icon-xs"
            :disabled="removePropertyDisabled"
            aria-label="Remove property"
            title="Remove property"
            @click="removeProperty(element.propertyName)"
          >
            <TrashIcon />
          </button>
        </div>
      </div>
    </div>

    <dialog
      v-if="renamingPropertyName"
      open
      class="jsonforms-reka-rename-dialog"
      @click.self="closeRenameDialog"
    >
      <form class="jsonforms-reka-rename-dialog-card" @submit.prevent="commitRename">
        <h3>Rename property</h3>
        <label class="jsonforms-reka-control-label" for="jsonforms-reka-rename-property">
          Property name
        </label>
        <input
          id="jsonforms-reka-rename-property"
          v-model="renameValue"
          class="jsonforms-reka-input"
          autofocus
          :aria-invalid="renameError ? 'true' : undefined"
        />
        <div v-if="renameError" class="jsonforms-reka-control-error" role="alert">
          {{ renameError }}
        </div>
        <div class="jsonforms-reka-rename-dialog-actions">
          <button
            type="button"
            class="jsonforms-reka-button jsonforms-reka-button-outline"
            @click="closeRenameDialog"
          >
            Cancel
          </button>
          <button
            type="submit"
            class="jsonforms-reka-button jsonforms-reka-button-primary"
            :disabled="!!renameError || !renameValue"
          >
            Rename
          </button>
        </div>
      </form>
    </dialog>
  </section>
</template>

<script setup lang="ts">
import {
  Generate,
  Resolve,
  composePaths,
  createControlElement,
  createDefaultValue,
  type GroupLayout,
  type JsonSchema,
  type JsonSchema7,
  type UISchemaElement,
} from '@jsonforms/core';
import { DispatchRenderer, useAjv } from '@jsonforms/vue';
import omit from 'lodash/omit';
import startCase from 'lodash/startCase';
import { computed, defineComponent, h, provide, ref, watch } from 'vue';
import { IsDynamicPropertyContext, isControlEditable, useControlAppliedOptions } from '../../util';

interface AdditionalProperty {
  propertyName: string;
  path: string;
  schema: JsonSchema | undefined;
  uischema: UISchemaElement | undefined;
}

const createIcon = (name: string, paths: string[]) =>
  defineComponent({
    name,
    setup: () => () =>
      h(
        'svg',
        {
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': 2,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'aria-hidden': 'true',
        },
        paths.map((d) => h('path', { d })),
      ),
  });
const PenIcon = createIcon('PenIcon', ['M12 20h9', 'M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z']);
const TrashIcon = createIcon('TrashIcon', [
  'M3 6h18',
  'M8 6V4h8v2',
  'M19 6l-1 14H6L5 6',
  'M10 11v6',
  'M14 11v6',
]);

const props = defineProps<{
  input: any;
}>();

provide(IsDynamicPropertyContext, true);

const control = computed(() => props.input.control.value);
const appliedOptions = useControlAppliedOptions(props.input);
const ajv = useAjv(true);

const reservedPropertyNames = computed(() => Object.keys(control.value.schema.properties || {}));

const additionalKeys = computed(() =>
  Object.keys(control.value.data || {}).filter((key) => !reservedPropertyNames.value.includes(key)),
);

const additionalPropertiesTitle = computed(() => {
  const schema = control.value.schema.additionalProperties as JsonSchema7;
  return typeof schema === 'object' ? schema.title : undefined;
});

const toAdditionalProperty = (
  propertyName: string,
  parentSchema: JsonSchema,
  rootSchema: JsonSchema,
): AdditionalProperty => {
  let propertySchema: JsonSchema | undefined;
  let propertyUiSchema: UISchemaElement | undefined;

  if (parentSchema.patternProperties) {
    const matchedPattern = Object.keys(parentSchema.patternProperties).find((pattern) =>
      new RegExp(pattern).test(propertyName),
    );
    if (matchedPattern) {
      propertySchema = parentSchema.patternProperties[matchedPattern];
    }
  }

  if (
    (!propertySchema && typeof parentSchema.additionalProperties === 'object') ||
    parentSchema.additionalProperties === true
  ) {
    propertySchema =
      parentSchema.additionalProperties === true
        ? { additionalProperties: true }
        : parentSchema.additionalProperties;
  }

  if (!propertySchema && parentSchema.additionalProperties === undefined) {
    propertySchema = { additionalProperties: true };
  }

  if (typeof propertySchema?.$ref === 'string') {
    propertySchema = Resolve.schema(rootSchema, propertySchema.$ref, rootSchema);
  }

  propertySchema = propertySchema ?? {};

  if (propertySchema.type === undefined) {
    propertySchema = {
      ...propertySchema,
      type: ['array', 'boolean', 'integer', 'null', 'number', 'object', 'string'],
    };
  }

  if (propertySchema.type === 'array') {
    propertyUiSchema = Generate.uiSchema(propertySchema, 'Group', undefined, rootSchema);
    (propertyUiSchema as GroupLayout).label = propertySchema.title ?? startCase(propertyName);
  } else {
    propertyUiSchema = createControlElement('#');
  }

  propertySchema = {
    ...propertySchema,
    title: propertyName,
  };

  if (propertySchema.type === 'object') {
    propertySchema.additionalProperties =
      propertySchema.additionalProperties !== false
        ? (propertySchema.additionalProperties ?? true)
        : false;
  } else if (propertySchema.type === 'array') {
    propertySchema.items = propertySchema.items ?? {};
  }

  return {
    propertyName,
    path: composePaths(control.value.path, propertyName),
    schema: propertySchema,
    uischema: propertyUiSchema,
  };
};

const additionalPropertyItems = ref<AdditionalProperty[]>(
  additionalKeys.value.map((propertyName) =>
    toAdditionalProperty(propertyName, control.value.schema, control.value.rootSchema),
  ),
);

const newPropertyName = ref('');
const renamingPropertyName = ref<string | null>(null);
const renameValue = ref('');

const propertyNameSchema = computed<JsonSchema7>(() => {
  let schema: JsonSchema7 = {
    type: 'string',
  };

  if (typeof (control.value.schema as any).propertyNames === 'object') {
    schema = {
      ...(control.value.schema as any).propertyNames,
      ...schema,
    };
  } else if (
    (control.value.schema as any).additionalProperties === false &&
    typeof (control.value.schema as any).patternProperties === 'object'
  ) {
    const patterns = Object.keys((control.value.schema as any).patternProperties);
    if (patterns.length > 0) {
      schema = {
        pattern: patterns.join('|'),
        ...schema,
      };
    }
  }

  return schema;
});

const propertyNameSchemaError = computed(() => {
  if (!newPropertyName.value || !ajv) {
    return '';
  }

  const validate = ajv.compile(propertyNameSchema.value);
  if (validate(newPropertyName.value)) {
    return '';
  }

  return validate.errors?.[0]?.message ?? 'Property name is invalid';
});

const propertyNameMatchesPatternProperties = computed(() => {
  const schema = control.value.schema as JsonSchema7;
  if (
    schema.additionalProperties !== false ||
    !schema.patternProperties ||
    !newPropertyName.value
  ) {
    return true;
  }

  return Object.keys(schema.patternProperties).some((pattern) =>
    new RegExp(pattern).test(newPropertyName.value),
  );
});

const newPropertyError = computed(() => {
  const propertyName = newPropertyName.value;
  const data = control.value.data;

  if (!propertyName) {
    return '';
  }

  if (
    typeof data === 'object' &&
    data &&
    Object.prototype.hasOwnProperty.call(data, propertyName)
  ) {
    return `Property "${propertyName}" is already defined`;
  }

  if (propertyName.includes('[') || propertyName.includes(']') || propertyName.includes('.')) {
    return 'Property names cannot contain ".", "[" or "]"';
  }

  if (propertyNameSchemaError.value) {
    return propertyNameSchemaError.value;
  }

  if (!propertyNameMatchesPatternProperties.value) {
    return 'Property name does not match the allowed patterns';
  }

  return '';
});

const renameError = computed(() => {
  const propertyName = renameValue.value.trim();
  if (!propertyName || propertyName === renamingPropertyName.value) return '';
  if (Object.prototype.hasOwnProperty.call(control.value.data ?? {}, propertyName)) {
    return `Property "${propertyName}" is already defined`;
  }
  if (propertyName.includes('[') || propertyName.includes(']') || propertyName.includes('.')) {
    return 'Property names cannot contain ".", "[" or "]"';
  }
  if (!ajv) return '';
  const validate = ajv.compile(propertyNameSchema.value);
  return validate(propertyName)
    ? ''
    : (validate.errors?.[0]?.message ?? 'Property name is invalid');
});

const maxPropertiesReached = computed(
  () =>
    control.value.schema.maxProperties !== undefined &&
    control.value.data &&
    Object.keys(control.value.data).length >= control.value.schema.maxProperties,
);

const minPropertiesReached = computed(
  () =>
    control.value.schema.minProperties !== undefined &&
    control.value.data &&
    Object.keys(control.value.data).length <= control.value.schema.minProperties,
);

const addPropertyDisabled = computed(
  () =>
    !isControlEditable(control.value) ||
    (appliedOptions.value.restrict && maxPropertiesReached.value) ||
    !!newPropertyError.value ||
    !newPropertyName.value,
);

const removePropertyDisabled = computed(
  () =>
    !isControlEditable(control.value) ||
    (appliedOptions.value.restrict && minPropertiesReached.value),
);

const addProperty = () => {
  if (addPropertyDisabled.value) {
    return;
  }

  const additionalProperty = toAdditionalProperty(
    newPropertyName.value,
    control.value.schema,
    control.value.rootSchema,
  );

  additionalPropertyItems.value = [...additionalPropertyItems.value, additionalProperty];

  if (additionalProperty.schema) {
    const currentData =
      typeof control.value.data === 'object' && control.value.data ? control.value.data : {};

    props.input.handleChange(control.value.path, {
      ...currentData,
      [newPropertyName.value]: createDefaultValue(
        additionalProperty.schema,
        control.value.rootSchema,
      ),
    });
  }

  newPropertyName.value = '';
};

const removeProperty = (propertyName: string) => {
  additionalPropertyItems.value = additionalPropertyItems.value.filter(
    (item) => item.propertyName !== propertyName,
  );

  const currentData =
    typeof control.value.data === 'object' && control.value.data ? control.value.data : {};
  const updatedData = { ...currentData };
  delete updatedData[propertyName];
  props.input.handleChange(control.value.path, updatedData);
};

const openRenameDialog = (propertyName: string) => {
  renamingPropertyName.value = propertyName;
  renameValue.value = propertyName;
};

const closeRenameDialog = () => {
  renamingPropertyName.value = null;
  renameValue.value = '';
};

const commitRename = () => {
  const from = renamingPropertyName.value;
  const to = renameValue.value.trim();
  if (!from || !to || renameError.value) return;
  if (from === to) {
    closeRenameDialog();
    return;
  }
  const updatedData = Object.fromEntries(
    Object.entries(control.value.data ?? {}).map(([key, value]) => [
      key === from ? to : key,
      value,
    ]),
  );
  props.input.handleChange(control.value.path, updatedData);
  closeRenameDialog();
};

watch(
  () => control.value.data,
  (newData, oldData) => {
    const withoutReservedNewData = omit(newData, reservedPropertyNames.value);
    const withoutReservedOldData = omit(oldData, reservedPropertyNames.value);

    if (JSON.stringify(withoutReservedNewData) !== JSON.stringify(withoutReservedOldData)) {
      additionalPropertyItems.value = additionalKeys.value.map((propertyName) =>
        toAdditionalProperty(propertyName, control.value.schema, control.value.rootSchema),
      );
    }
  },
  { deep: true },
);
</script>
