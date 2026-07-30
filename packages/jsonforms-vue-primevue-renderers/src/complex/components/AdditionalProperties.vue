<template>
  <Card
    v-if="control.visible"
    class="jsonforms-primevue-additional-properties"
    v-bind="primevueProps('Card')"
  >
    <template #content>
      <div class="jsonforms-primevue-additional-properties-content">
        <div class="jsonforms-primevue-additional-properties-new-row">
          <div
            v-if="additionalPropertiesTitle"
            class="jsonforms-primevue-additional-properties-title"
          >
            {{ additionalPropertiesTitle }}
          </div>
          <div class="jsonforms-primevue-additional-properties-input">
            <json-forms
              :data="newPropertyName"
              :uischema="
                {
                  type: 'Control',
                  scope: '#',
                  label: propertyNameLabel,
                } as UISchemaElement
              "
              :schema="propertyNameSchema"
              :additionalErrors="additionalErrors"
              :renderers="control.renderers"
              :cells="control.cells"
              :config="control.config"
              :readonly="!isControlEditable(control)"
              :validation-mode="validationMode"
              :i18n="i18n"
              :ajv="ajv"
              :middleware="middleware"
              @change="propertyNameChange"
            />
          </div>
          <Button
            icon="pi pi-plus"
            severity="secondary"
            text
            size="small"
            :aria-label="addAriaLabel"
            :disabled="addPropertyDisabled"
            @click="addProperty"
            v-tooltip.bottom="translations.addTooltip"
          />
        </div>

        <div class="jsonforms-primevue-additional-properties-items">
          <div
            v-for="element in additionalPropertyItems"
            :key="`${element.propertyName}`"
            class="jsonforms-primevue-additional-properties-item-row"
          >
            <div class="jsonforms-primevue-additional-properties-item-content">
              <dispatch-renderer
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
            <div
              v-if="control.enabled"
              class="jsonforms-primevue-additional-properties-item-actions"
            >
              <Button
                icon="pi pi-pencil"
                severity="secondary"
                text
                size="small"
                aria-label="Rename property"
                title="Rename property"
                :disabled="!isControlEditable(control)"
                @click="openRenameDialog(element.propertyName)"
              />
              <Button
                icon="pi pi-trash"
                severity="danger"
                text
                size="small"
                :aria-label="removeAriaLabel"
                :disabled="removePropertyDisabled"
                @click="removeProperty(element.propertyName)"
                v-tooltip.bottom="translations.removeTooltip"
              />
            </div>
          </div>
        </div>
      </div>
    </template>
  </Card>

  <Dialog
    v-if="control.visible"
    v-model:visible="renameDialogVisible"
    modal
    append-to="self"
    class="jsonforms-primevue-rename-dialog"
    header="Rename property"
    @hide="cancelRename"
    @keydown.esc="cancelRename"
  >
    <div class="jsonforms-primevue-rename-dialog-content">
      <label
        class="jsonforms-primevue-rename-dialog-label"
        :for="`${control.id}-rename-property`"
      >
        Property name
      </label>
      <InputText
        :id="`${control.id}-rename-property`"
        v-model="renameValue"
        autofocus
        fluid
        :invalid="!!renameError"
        @keydown.enter.prevent="renameProperty"
      />
      <small
        v-if="renameError"
        class="jsonforms-primevue-rename-dialog-error"
        role="alert"
      >
        {{ renameError }}
      </small>
    </div>

    <template #footer>
      <div class="jsonforms-primevue-rename-dialog-footer">
        <Button
          label="Cancel"
          severity="secondary"
          text
          @click="cancelRename"
        />
        <Button
          label="Rename"
          :disabled="renamePropertyDisabled"
          @click="renameProperty"
        />
      </div>
    </template>
  </Dialog>
</template>

<script lang="ts">
import { AdditionalPropertiesTranslationEnum } from '../../i18n';
import { additionalPropertiesDefaultTranslations } from '../../i18n/additionalPropertiesTranslations';
import { getAdditionalPropertiesTranslations } from '../../i18n/i18nUtil';
import {
  Generate,
  Resolve,
  composePaths,
  createControlElement,
  createDefaultValue,
  getI18nKeyPrefix,
  type GroupLayout,
  type JsonSchema,
  type JsonSchema7,
  type UISchemaElement,
} from '@jsonforms/core';
import {
  DispatchRenderer,
  JsonForms,
  useAjv,
  useJsonFormsControlWithDetail,
  type JsonFormsChangeEvent,
} from '@jsonforms/vue';
import type { ErrorObject } from 'ajv';
import get from 'lodash/get';
import isEqual from 'lodash/isEqual';
import isPlainObject from 'lodash/isPlainObject';
import omit from 'lodash/omit';
import startCase from 'lodash/startCase';

import { IsDynamicPropertyContext } from '../../util/inject';
import Button from 'primevue/button';
import Card from 'primevue/card';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import Tooltip from 'primevue/tooltip';
import {
  computed,
  defineComponent,
  markRaw,
  provide,
  ref,
  unref,
  type PropType,
} from 'vue';
import { DisabledIconFocus } from '../../controls/directives';
import { useStyles } from '../../styles';
import {
  isControlEditable,
  useControlAppliedOptions,
  useJsonForms,
  useTranslator,
} from '../../util';

type Input = ReturnType<typeof useJsonFormsControlWithDetail>;
interface AdditionalPropertyType {
  propertyName: string;
  path: string;
  schema: JsonSchema | undefined;
  uischema: UISchemaElement | undefined;
}

const controlRenderer = defineComponent({
  name: 'additional-properties',
  components: {
    DispatchRenderer,
    Card,
    Button,
    Dialog,
    InputText,
    JsonForms,
  },
  directives: {
    DisabledIconFocus,
    Tooltip,
  },
  props: {
    input: {
      type: Object as PropType<Input>,
      required: true,
    },
  },
  setup(props) {
    // eslint-disable-next-line vue/no-setup-props-destructure
    const control = props.input.control;
    const reservedPropertyNames = computed(() =>
      Object.keys(control.value.schema.properties || {}),
    );

    const additionalKeys = computed(() =>
      Object.keys(control.value.data || {}).filter(
        (k) => !reservedPropertyNames.value.includes(k),
      ),
    );

    const toAdditionalPropertyType = (
      propName: string,
      propValue: any,
      parentSchema: JsonSchema,
      rootSchema: JsonSchema,
    ): AdditionalPropertyType => {
      let propSchema: JsonSchema | undefined = undefined;
      let propUiSchema: UISchemaElement | undefined = undefined;

      if (parentSchema.patternProperties) {
        const matchedPattern = Object.keys(parentSchema.patternProperties).find(
          (pattern) => new RegExp(pattern).test(propName),
        );
        if (matchedPattern) {
          propSchema = parentSchema.patternProperties[matchedPattern];
        }
      }

      if (
        (!propSchema &&
          typeof parentSchema.additionalProperties === 'object') ||
        parentSchema.additionalProperties === true
      ) {
        propSchema =
          parentSchema.additionalProperties === true
            ? { additionalProperties: true }
            : parentSchema.additionalProperties;
      }

      if (typeof propSchema?.$ref === 'string') {
        propSchema = Resolve.schema(rootSchema, propSchema.$ref, rootSchema);
      }

      propSchema = propSchema ?? {};

      if (propSchema.type === undefined) {
        propSchema = {
          ...propSchema,
          type: [
            'array',
            'boolean',
            'integer',
            'null',
            'number',
            'object',
            'string',
          ],
        };
      }

      if (propSchema.type === 'array') {
        propUiSchema = Generate.uiSchema(
          propSchema,
          'Group',
          undefined,
          control.value.rootSchema,
        );
        (propUiSchema as GroupLayout).label =
          propSchema.title ?? startCase(propName);
      } else {
        propUiSchema = createControlElement('#');
      }

      propSchema = {
        ...propSchema,
        title: propName,
      };
      if (propSchema.type === 'object') {
        propSchema.additionalProperties =
          propSchema.additionalProperties !== false
            ? (propSchema.additionalProperties ?? true)
            : false;
      } else if (propSchema.type === 'array') {
        propSchema.items = propSchema.items ?? {};
      }

      return {
        propertyName: propName,
        path: composePaths(control.value.path, propName),
        schema: propSchema,
        uischema: propUiSchema,
      };
    };

    const appliedOptions = useControlAppliedOptions(props.input);
    const additionalPropertyItems = ref<AdditionalPropertyType[]>(
      additionalKeys.value.map((propName) =>
        toAdditionalPropertyType(
          propName,
          control.value.data[propName],
          control.value.schema,
          control.value.rootSchema,
        ),
      ),
    );

    const styles = useStyles(control.value.uischema);
    const newPropertyName = ref<string | null>('');
    const newPropertyErrors = ref<ErrorObject[] | undefined>(undefined);
    const additionalErrors = ref<ErrorObject[]>([]);
    const renameDialogVisible = ref(false);
    const renamingPropertyName = ref<string | null>(null);
    const renameValue = ref('');

    const propertyNameSchema = computed<JsonSchema7>(() => {
      let result: JsonSchema7 = {
        type: 'string',
      };
      // TODO: create issue against jsonforms to add propertyNames into the JsonSchema interface
      // propertyNames exist in draft-6 but not defined in the JsonSchema
      if (typeof (control.value.schema as any).propertyNames === 'object') {
        let propertyNames = (control.value.schema as any).propertyNames;
        if (typeof propertyNames.$ref === 'string') {
          propertyNames =
            Resolve.schema(
              control.value.rootSchema,
              propertyNames.$ref,
              control.value.rootSchema,
            ) ?? propertyNames;
        }
        result = {
          ...propertyNames,
          ...result,
        };
      } else if (
        (control.value.schema as any).additionalProperties === false &&
        typeof (control.value.schema as any).patternProperties === 'object'
      ) {
        // check if additionalProperties explicitly set to false then the only valid property names will be derived from patternProperties

        const patterns = Object.keys(
          (control.value.schema as any).patternProperties,
        );
        if (patterns.length > 0) {
          result = {
            pattern: patterns.join('|'),
            ...result,
          };
        }
      }
      return result;
    });

    const propertyNameChange = (event: JsonFormsChangeEvent) => {
      newPropertyName.value = typeof event.data === 'string' ? event.data : '';
      let newAdditionalErrors: ErrorObject[] = [];

      if (
        typeof control.value.data === 'object' &&
        control.value.data &&
        Object.keys(control.value.data).find((e) => e === newPropertyName.value)
      ) {
        newAdditionalErrors = [
          {
            data: newPropertyName.value,
            instancePath: '',
            keyword: '',
            message: unref(
              translations[
                AdditionalPropertiesTranslationEnum.propertyAlreadyDefined
              ],
            )!,
            params: { propertyName: newPropertyName.value },
            schemaPath: '',
          },
        ];
      }

      // JSONForms has special means for "[]." chars - those are part of the path composition so for not we can't support those without special handling
      if (
        newPropertyName.value.includes('[') ||
        newPropertyName.value.includes(']') ||
        newPropertyName.value.includes('.')
      ) {
        newAdditionalErrors = [
          {
            data: newPropertyName.value,
            instancePath: '',
            keyword: '',
            message: unref(
              translations[
                AdditionalPropertiesTranslationEnum.propertyNameInvalid
              ],
            )!,
            params: { propertyName: newPropertyName.value },
            schemaPath: '',
          },
        ];
      }

      if (!isEqual(additionalErrors.value, newAdditionalErrors)) {
        // only change the additional errors if different to prevent recursive calls
        additionalErrors.value = newAdditionalErrors;
      }
      newPropertyErrors.value = [...(event.errors ?? [])];
    };

    const primevueProps = (path: string) => {
      const props = get(appliedOptions.value?.primevue, path);

      return props && isPlainObject(props) ? props : {};
    };

    const t = useTranslator();

    const i18nAdditionalPropertiesPrefix = getI18nKeyPrefix(
      control.value.schema,
      control.value.uischema,
      control.value.path + '.additionalProperties',
    );

    const translations = getAdditionalPropertiesTranslations(
      t.value,
      additionalPropertiesDefaultTranslations,
      i18nAdditionalPropertiesPrefix,
      control.value.label,
      newPropertyName,
    );

    const propertyNameLabel =
      translations[AdditionalPropertiesTranslationEnum.propertyNameLabel];

    const {
      validationMode: parentValidationMode,
      i18n,
      middleware,
    } = useJsonForms();
    const ajv = useAjv();

    const renameError = computed(() => {
      const propertyName = renameValue.value.trim();
      if (!propertyName || propertyName === renamingPropertyName.value) {
        return '';
      }

      if (
        Object.prototype.hasOwnProperty.call(
          control.value.data ?? {},
          propertyName,
        )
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

      if (!ajv) {
        return '';
      }

      const validate = ajv.compile(propertyNameSchema.value);
      return validate(propertyName)
        ? ''
        : (validate.errors?.[0]?.message ?? 'Property name is invalid');
    });

    // if the new property name is not specified then hide any errors
    const validationMode = computed(() =>
      newPropertyName.value ? parentValidationMode : 'ValidateAndHide',
    );

    // use the default value since all properties are dynamic so preserve the property key
    provide(IsDynamicPropertyContext, true);

    const addAriaLabel = computed(() => {
      const label = unref(translations.addAriaLabel); // unwrap if it's a ComputedRef
      return label ?? ''; // fallback to empty string if null/undefined
    });

    const removeAriaLabel = computed(() => {
      const label = unref(translations.removeAriaLabel);
      return label ?? '';
    });

    return {
      validationMode: validationMode,
      i18n: i18n ? markRaw(i18n) : i18n,
      middleware: middleware ? markRaw(middleware) : middleware,
      t,
      primevueProps,
      ajv: ajv ? markRaw(ajv) : ajv,
      isControlEditable,
      control,
      styles,
      appliedOptions,
      additionalPropertyItems,
      reservedPropertyNames,
      toAdditionalPropertyType,
      additionalKeys,
      newPropertyName,
      propertyNameLabel,
      propertyNameChange,
      newPropertyErrors,
      additionalErrors,
      propertyNameSchema,
      renameDialogVisible,
      renamingPropertyName,
      renameValue,
      renameError,
      translations,
      addAriaLabel,
      removeAriaLabel,
    };
  },
  computed: {
    addPropertyDisabled(): boolean {
      return (
        // add is disabled because the overall control is disabled
        !this.isControlEditable(this.control) ||
        // add is disabled because of contraints
        (this.appliedOptions.restrict && this.maxPropertiesReached) ||
        // add is disabled because there are errors for the new property name or it is not specified
        (this.newPropertyErrors && this.newPropertyErrors.length > 0) ||
        (this.additionalErrors && this.additionalErrors.length > 0) ||
        !this.newPropertyName
      );
    },
    maxPropertiesReached(): boolean {
      return (
        this.control.schema.maxProperties !== undefined && // we have maxProperties constraint
        this.control.data && // we have data to check
        // the current number of properties in the object is greater or equals to the maxProperties
        Object.keys(this.control.data).length >=
          this.control.schema.maxProperties
      );
    },
    removePropertyDisabled(): boolean {
      return (
        // add is disabled because the overall control is disabled
        !this.isControlEditable(this.control) ||
        // add is disabled because of contraints
        (this.appliedOptions.restrict && this.minPropertiesReached)
      );
    },
    renamePropertyDisabled(): boolean {
      return (
        !this.isControlEditable(this.control) ||
        !this.renameValue.trim() ||
        !!this.renameError
      );
    },
    minPropertiesReached(): boolean {
      return (
        this.control.schema.minProperties !== undefined && // we have minProperties constraint
        this.control.data && // we have data to check
        // the current number of properties in the object is less or equals to the minProperties
        Object.keys(this.control.data).length <=
          this.control.schema.minProperties
      );
    },
    additionalPropertiesTitle(): string | undefined {
      const title = (this.control.schema.additionalProperties as JsonSchema7)
        ?.title;
      return title ? this.t(title, title) : title;
    },
  },
  watch: {
    'control.data': {
      handler(newData, oldData) {
        function isEqualIgnoringKeys(
          obj1: Record<string, any>,
          obj2: Record<string, any>,
          keysToIgnore: string[],
        ) {
          // Omit the specified keys from both objects
          const filteredObj1 = omit(obj1, keysToIgnore);
          const filteredObj2 = omit(obj2, keysToIgnore);

          // Perform a deep comparison
          // return isEqual(filteredObj1, filteredObj2);

          // compare with property order as well
          return JSON.stringify(filteredObj1) === JSON.stringify(filteredObj2);
        }

        if (
          !isEqualIgnoringKeys(newData, oldData, this.reservedPropertyNames)
        ) {
          this.additionalPropertyItems = this.additionalKeys.map((propName) =>
            this.toAdditionalPropertyType(
              propName,
              newData[propName],
              this.control.schema,
              this.control.rootSchema,
            ),
          );
        }
      },
      deep: true,
    },
  },
  methods: {
    composePaths,
    addProperty() {
      if (this.newPropertyName) {
        const additionalProperty = this.toAdditionalPropertyType(
          this.newPropertyName,
          undefined,
          this.control.schema,
          this.control.rootSchema,
        );
        if (additionalProperty) {
          this.additionalPropertyItems = [
            ...this.additionalPropertyItems,
            additionalProperty,
          ];
        }

        if (
          typeof this.control.data === 'object' &&
          additionalProperty.schema
        ) {
          const updatedData = { ...this.control.data };

          updatedData[this.newPropertyName] = createDefaultValue(
            additionalProperty.schema,
            this.control.rootSchema,
          );

          // we need always to preserve the key even when the value is "empty"
          this.input.handleChange(this.control.path, updatedData);
        }
      }
      this.newPropertyName = '';
    },
    removeProperty(propName: string): void {
      this.additionalPropertyItems = this.additionalPropertyItems.filter(
        (d) => d.propertyName !== propName,
      );
      if (typeof this.control.data === 'object') {
        const updatedData = { ...this.control.data };
        delete updatedData[propName];
        this.input.handleChange(this.control.path, updatedData);
      }
    },
    openRenameDialog(propName: string): void {
      this.renamingPropertyName = propName;
      this.renameValue = propName;
      this.renameDialogVisible = true;
    },
    cancelRename(): void {
      this.renameDialogVisible = false;
      this.renamingPropertyName = null;
      this.renameValue = '';
    },
    renameProperty(): void {
      const from = this.renamingPropertyName;
      const to = this.renameValue.trim();
      if (!from || !to || this.renameError) {
        return;
      }

      if (from === to) {
        this.cancelRename();
        return;
      }

      const updatedData = Object.fromEntries(
        Object.entries(this.control.data ?? {}).map(([key, value]) => [
          key === from ? to : key,
          value,
        ]),
      );
      this.input.handleChange(this.control.path, updatedData);
      this.cancelRename();
    },
  },
});

export default controlRenderer;
</script>

<style scoped>
.jsonforms-primevue-additional-properties {
  border: 0;
  background: var(--p-content-background);
  color: var(--p-content-color);
  box-shadow: none;
}

.jsonforms-primevue-additional-properties-content {
  padding: 0;
}

.jsonforms-primevue-additional-properties-new-row {
  display: flex;
  flex-wrap: nowrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.jsonforms-primevue-additional-properties-title {
  font-size: 0.875rem;
  font-weight: 500;
}

.jsonforms-primevue-additional-properties-input,
.jsonforms-primevue-additional-properties-item-content {
  flex: 1 1 auto;
  min-width: 0;
}

.jsonforms-primevue-additional-properties-items {
  display: grid;
  gap: 0.5rem;
}

.jsonforms-primevue-additional-properties-item-row {
  align-items: flex-start;
  display: flex;
  gap: 0.5rem;
}

.jsonforms-primevue-additional-properties-item-actions {
  display: flex;
  align-items: center;
  gap: 0.125rem;
  flex-shrink: 0;
}

.jsonforms-primevue-rename-dialog-content {
  display: grid;
  gap: 0.5rem;
  min-width: min(24rem, 80vw);
}

.jsonforms-primevue-rename-dialog-label {
  color: var(--p-text-color);
  font-size: 0.875rem;
  font-weight: 500;
}

.jsonforms-primevue-rename-dialog-error {
  color: var(--p-inputtext-invalid-border-color);
}

.jsonforms-primevue-rename-dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
</style>
