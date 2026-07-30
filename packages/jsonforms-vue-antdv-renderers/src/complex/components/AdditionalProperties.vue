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
        label="Property name"
        :colon="false"
        :html-for="`${control.id}-additional-property-name`"
        :validate-status="newPropertyError ? 'error' : undefined"
        :help="newPropertyError || undefined"
      >
        <Input
          :id="`${control.id}-additional-property-name`"
          v-model:value="newPropertyName"
          :disabled="!isControlEditable(control)"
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
        aria-label="Add property"
        title="Add property"
        @click="addProperty"
      >
        <PlusOutlined />
      </Button>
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
        <Button
          v-if="control.enabled"
          danger
          html-type="button"
          shape="circle"
          class="jsonforms-antdv-additional-properties-remove"
          :disabled="removePropertyDisabled"
          aria-label="Remove property"
          title="Remove property"
          @click="removeProperty(element.propertyName)"
        >
          <DeleteOutlined />
        </Button>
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
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons-vue';
import { Button, Form, Input, theme } from 'ant-design-vue';
import omit from 'lodash/omit';
import startCase from 'lodash/startCase';
import { computed, provide, ref, watch } from 'vue';
import { IsDynamicPropertyContext, isControlEditable, useControlAppliedOptions } from '../../util';

interface AdditionalProperty {
  propertyName: string;
  path: string;
  schema: JsonSchema | undefined;
  uischema: UISchemaElement | undefined;
}

const props = defineProps<{
  input: any;
}>();

const FormItem = Form.Item;
const { token } = theme.useToken();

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

const propertyNameSchema = computed<JsonSchema7>(() => {
  let schema: JsonSchema7 = {
    type: 'string',
  };

  if (typeof (control.value.schema as any).propertyNames === 'object') {
    let propertyNames = (control.value.schema as any).propertyNames;
    if (typeof propertyNames.$ref === 'string') {
      propertyNames =
        Resolve.schema(control.value.rootSchema, propertyNames.$ref, control.value.rootSchema) ??
        propertyNames;
    }
    schema = {
      ...propertyNames,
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
  font-size: 0.875rem;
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
</style>
