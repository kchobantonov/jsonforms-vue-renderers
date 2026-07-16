import type { JsonFormsUISchemaRegistryEntry, JsonSchema, UISchemaElement } from '@jsonforms/core';
import type { StateProps } from '@jsonforms/examples';
import type { DemoActionEvent } from './actions.js';

export interface LegacyExampleDescription {
  name: string;
  label: string;
  note?: string;
  input: LegacyExampleInputDescription;
}

export interface LegacyExampleInputDescription {
  schema?: JsonSchema;
  uischema?: UISchemaElement;
  uischemas?: JsonFormsUISchemaRegistryEntry[];
  data: unknown;
  i18n?: Record<string, unknown>;
  actions?: Array<{ label: string; apply: (props: StateProps) => StateProps }>;
  onHandleAction?: (event: DemoActionEvent) => void;
  config?: Record<string, unknown>;
}

export type ExampleDescription = LegacyExampleDescription;
export type ExampleInputDescription = LegacyExampleInputDescription;
