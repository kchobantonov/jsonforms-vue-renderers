import {
  createLabelDescriptionFrom,
  defaultErrorTranslator,
  getCombinedErrorMessage,
  type JsonSchema7,
  type LayoutProps,
  type StatePropsOfControlWithDetail,
  type ErrorTranslator,
  type Translator,
} from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import {
  computed,
  inject,
  provide,
  type Component,
  type InjectionKey,
  type Ref,
  type VNode,
} from 'vue';
import type { ErrorObject } from 'ajv';
import {
  directValidationErrors,
  propertyNameErrors,
  rejectedPropertyErrors,
  rejectedPropertyName,
} from '@chobantonov/jsonforms-vue-renderer-common';

type LayoutIdentity = Pick<LayoutProps, 'uischema' | 'path'>;
type ObjectPresentation = {
  frame?: Component;
  additional?: () => VNode | undefined;
  hasAdditionalEditor?: () => boolean;
};
const objectControl: InjectionKey<{
  control: Ref<StatePropsOfControlWithDetail>;
  presentation: ObjectPresentation;
}> = Symbol('Object control');
const objectDetail: InjectionKey<{
  layout: () => LayoutIdentity;
  message: Readonly<Ref<string | undefined>>;
  additional?: () => VNode | undefined;
}> = Symbol('Object detail validation');

export function objectTitle({ label, schema, uischema }: StatePropsOfControlWithDetail) {
  return createLabelDescriptionFrom(uischema, schema).show ? label : '';
}
type ObjectControl = Pick<StatePropsOfControlWithDetail, 'path' | 'schema' | 'uischema'>;

export function provideObjectControl(
  control: Ref<StatePropsOfControlWithDetail>,
  presentation: ObjectPresentation,
) {
  provide(objectControl, { control, presentation });
}

export function provideObjectDetail(layout: () => LayoutIdentity) {
  const owner = inject(objectControl, undefined);
  const form = useJsonForms();
  const translate = useTranslator();
  const message = computed(() => {
    if (!owner) return;
    const control = owner.control.value;
    const { path, schema, uischema } = control;
    const t = translate.value;
    const translateError = form.i18n?.translateError ?? defaultErrorTranslator;
    const own = getCombinedErrorMessage(
      directValidationErrors(form.core, path),
      translateError,
      t,
      schema,
      uischema,
      path,
    );
    if (owner.presentation.hasAdditionalEditor?.()) return own;
    const errors = rejectedPropertyErrors(form.core, path).filter(
      ({ keyword }) => keyword === 'unevaluatedProperties',
    );
    return [own, ...formatRejectedMessages(errors, control, t, translateError)]
      .filter(Boolean)
      .join(' ');
  });
  const additional = owner?.presentation.additional;
  provide(objectDetail, { layout, message, additional });
  const frame = computed(() =>
    owner?.control.value.path && layout().uischema.type !== 'Group'
      ? owner.presentation.frame
      : undefined,
  );
  const title = computed(() =>
    frame.value && owner ? objectTitle(owner.control.value) : undefined,
  );
  return { message, additional, frame, title };
}

export function useObjectGroup(layout: () => LayoutIdentity) {
  const owner = inject(objectDetail, undefined);
  const group = computed(() => {
    if (!owner) return;
    const current = layout();
    const parent = owner.layout();
    if (current.uischema === parent.uischema && current.path === parent.path) return owner;
  });
  return {
    ownsObject: computed(() => !!group.value),
    message: computed(() => group.value?.message.value),
    additional: computed(() => group.value?.additional),
  };
}

export function useObjectDetailMessage(layout: () => LayoutIdentity) {
  return useObjectGroup(layout).message;
}

export function useRejectedPropertyMessages(control: Readonly<Ref<ObjectControl>>) {
  const form = useJsonForms();
  const translate = useTranslator();
  const errors = computed(() => rejectedPropertyErrors(form.core, control.value.path));
  return computed(() =>
    formatRejectedMessages(
      errors.value,
      control.value,
      translate.value,
      form.i18n?.translateError ?? defaultErrorTranslator,
    ),
  );
}

function formatRejectedMessages(
  errors: ErrorObject[],
  { path, schema, uischema }: ObjectControl,
  t: Translator,
  translateError: ErrorTranslator,
) {
  return errors.flatMap((error) => {
    const name = rejectedPropertyName(error);
    if (name === undefined) return [];
    const property = JSON.stringify(name);
    const message = getCombinedErrorMessage([error], translateError, t, schema, uischema, path);
    return [
      message
        ? (t('additionalProperties.rejected', `${property}: ${message}`, { property, message }) ??
          property)
        : property,
    ];
  });
}

export function usePropertyNameFeedback(control: Readonly<Ref<ObjectControl>>) {
  const form = useJsonForms();
  const translate = useTranslator();
  const errors = computed(() => propertyNameErrors(form.core, control.value.path));
  function formatNameErrors(errors: ErrorObject[]) {
    return getCombinedErrorMessage(
      errors,
      form.i18n?.translateError ?? defaultErrorTranslator,
      translate.value,
      (control.value.schema as JsonSchema7).propertyNames,
      undefined,
      control.value.path,
    );
  }
  function nameMessage(name: string) {
    const issues = errors.value.get(name);
    return issues && formatNameErrors(issues);
  }
  return { nameMessage, formatNameErrors };
}
