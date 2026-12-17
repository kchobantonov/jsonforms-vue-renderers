import type { ActionEvent } from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';
import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import type { UISchemaRegistrySource } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { StateProps } from '@jsonforms/examples';
import type { ExampleLink } from '@chobantonov/jsonforms-vue-demo-common';

export type ExampleDescription = ExampleLink & {
  note?: string;
  input: ExampleInputDescription;
};

export type ExampleInputDescription = {
  schema?: JsonSchema;
  uischema?: UISchemaElement;
  uischemas?: UISchemaRegistrySource[];
  data?: any;
  i18n?: Record<string, any>;
  actions?: { label: string; apply: (props: StateProps) => StateProps }[];
  onHandleAction?: (event: ActionEvent) => void;
  config?: Record<string, any>;
};
