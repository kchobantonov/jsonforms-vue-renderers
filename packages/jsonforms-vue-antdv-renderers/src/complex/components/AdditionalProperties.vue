<template>
  <section class="jsonforms-antdv-additional-properties">
    <div class="jsonforms-antdv-additional-properties-new-row">
      <div
        v-if="additionalPropertiesTitle"
        class="jsonforms-antdv-additional-properties-title"
      >
        {{ additionalPropertiesTitle }}
      </div>
      <div class="jsonforms-antdv-additional-properties-input">
        <label
          class="jsonforms-antdv-control-label"
          :for="`${control.id}-additional-property-name`"
        >
          Property name
        </label>
        <input
          :id="`${control.id}-additional-property-name`"
          v-model="newPropertyName"
          class="jsonforms-antdv-input"
          :disabled="!isControlEditable(control)"
          :aria-invalid="newPropertyError ? 'true' : undefined"
          @keydown.enter.prevent="addProperty"
        />
        <div v-if="newPropertyError" class="jsonforms-antdv-control-error">
          {{ newPropertyError }}
        </div>
      </div>
      <button
        type="button"
        class="jsonforms-antdv-button jsonforms-antdv-button-primary jsonforms-antdv-additional-properties-add"
        :disabled="addPropertyDisabled"
        aria-label="Add property"
        title="Add property"
        @click="addProperty"
      >
        +
      </button>
    </div>

    <div class="jsonforms-antdv-additional-properties-items">
      <div
        v-for="element in additionalPropertyItems"
        :key="element.propertyName"
        class="jsonforms-antdv-additional-properties-item-row"
      >
        <div class="jsonforms-antdv-additional-properties-item-content">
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
        <button
          v-if="control.enabled"
          type="button"
          class="jsonforms-antdv-button jsonforms-antdv-button-danger jsonforms-antdv-additional-properties-remove"
          :disabled="removePropertyDisabled"
          aria-label="Remove property"
          title="Remove property"
          @click="removeProperty(element.propertyName)"
        >
          -
        </button>
      </div>
    </div>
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
import { computed, provide, ref, watch } from 'vue';
import {
  IsDynamicPropertyContext,
  isControlEditable,
  useControlAppliedOptions,
} from '../../util';

interface AdditionalProperty {
  propertyName: string;
  path: string;
  schema: JsonSchema | undefined;
  uischema: UISchemaElement | undefined;
}

const props = defineProps<{
  input: any;
}>();

provide(IsDynamicPropertyContext, true);

const control = computed(() => props.input.control.value);
const appliedOptions = useControlAppliedOptions(props.input);
const ajv = useAjv(true);

const reservedPropertyNames = computed(() =>
  Object.keys(control.value.schema.properties || {}),
);

const additionalKeys = computed(() =>
  Object.keys(control.value.data || {}).filter(
    (key) => !reservedPropertyNames.value.includes(key),
  ),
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
    const matchedPattern = Object.keys(parentSchema.patternProperties).find(
      (pattern) => new RegExp(pattern).test(propertyName),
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
    propertyUiSchema = Generate.uiSchema(
      propertySchema,
      'Group',
      undefined,
      rootSchema,
    );
    (propertyUiSchema as GroupLayout).label =
      propertySchema.title ?? startCase(propertyName);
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
    toAdditionalProperty(
      propertyName,
      control.value.schema,
      control.value.rootSchema,
    ),
  ),
);

const newPropertyName = ref('');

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

  if (
    propertyName.includes('[') ||
    propertyName.includes(']') ||
    propertyName.includes('.')
  ) {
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

  additionalPropertyItems.value = [
    ...additionalPropertyItems.value,
    additionalProperty,
  ];

  if (additionalProperty.schema) {
    const currentData =
      typeof control.value.data === 'object' && control.value.data
        ? control.value.data
        : {};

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
    typeof control.value.data === 'object' && control.value.data
      ? control.value.data
      : {};
  const updatedData = { ...currentData };
  delete updatedData[propertyName];
  props.input.handleChange(control.value.path, updatedData);
};

watch(
  () => control.value.data,
  (newData, oldData) => {
    const withoutReservedNewData = omit(newData, reservedPropertyNames.value);
    const withoutReservedOldData = omit(oldData, reservedPropertyNames.value);

    if (
      JSON.stringify(withoutReservedNewData) !==
      JSON.stringify(withoutReservedOldData)
    ) {
      additionalPropertyItems.value = additionalKeys.value.map((propertyName) =>
        toAdditionalProperty(
          propertyName,
          control.value.schema,
          control.value.rootSchema,
        ),
      );
    }
  },
  { deep: true },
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
  align-items: flex-start;
  gap: 0.5rem;
  min-width: 0;
}

.jsonforms-antdv-additional-properties-title {
  align-self: center;
  color: rgb(17 24 39);
  font-size: 0.875rem;
  font-weight: 650;
  min-width: 0;
}

.jsonforms-antdv-additional-properties-input,
.jsonforms-antdv-additional-properties-item-content {
  flex: 1 1 auto;
  min-width: 0;
}

.jsonforms-antdv-additional-properties-items {
  display: grid;
  gap: 0.5rem;
}

.jsonforms-antdv-additional-properties-add,
.jsonforms-antdv-additional-properties-remove {
  flex: 0 0 auto;
  min-width: 2.5rem;
  padding-inline: 0.65rem;
}

.jsonforms-antdv-control-label {
  color: rgb(31 41 55);
  font-size: 0.92rem;
  font-weight: 650;
}

.jsonforms-antdv-input {
  width: 100%;
  min-height: 2.35rem;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  background: #ffffff;
  color: rgb(17 24 39);
  font: inherit;
  padding: 0.45rem 0.65rem;
}

.jsonforms-antdv-input[aria-invalid="true"] {
  border-color: #dc2626;
}

.jsonforms-antdv-control-error {
  color: #dc2626;
  font-size: 0.82rem;
}

.jsonforms-antdv-button {
  min-height: 2.25rem;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  background: #ffffff;
  color: rgb(17 24 39);
  cursor: pointer;
  font: inherit;
  padding: 0.4rem 0.75rem;
}

.jsonforms-antdv-button-primary {
  border-color: #1677ff;
  background: #1677ff;
  color: #ffffff;
}

.jsonforms-antdv-button-danger {
  border-color: #dc2626;
  color: #dc2626;
}

.jsonforms-antdv-button:disabled,
.jsonforms-antdv-input:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}
</style>
