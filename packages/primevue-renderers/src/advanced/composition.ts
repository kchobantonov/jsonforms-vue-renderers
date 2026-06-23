import {
  getAjv,
  getCells,
  getConfig,
  getData,
  getI18nKeyPrefixBySchema,
  getRenderers,
  getTranslator,
  hasShowRule,
  isInherentlyEnabled,
  isVisible,
  type JsonFormsState,
  type OwnPropsOfRenderer,
} from '@jsonforms/core';
import { useControl, type RendererProps } from '@jsonforms/vue';
import { inject, type Ref } from 'vue';
import { FormContextKey, type ButtonElement, type FormContext } from './types';

interface OwnPropsOfButton extends OwnPropsOfRenderer {
  uischema: ButtonElement;
}

const mapStateToButtonProps = (state: JsonFormsState, ownProps: OwnPropsOfButton) => {
  const data = getData(state);
  const config = getConfig(state);
  const { uischema } = ownProps;
  const visible =
    ownProps.visible === undefined || hasShowRule(uischema)
      ? isVisible(uischema, data, ownProps.path ?? '', getAjv(state), config)
      : ownProps.visible;
  const translator = getTranslator()(state);
  const prefix = getI18nKeyPrefixBySchema(undefined, uischema);
  const key = prefix ? `${prefix}.label` : (uischema.label ?? '');

  return {
    label: translator(key, uischema.label, { uischema }),
    icon: uischema.icon,
    action: uischema.action,
    script: uischema.script,
    params: uischema.params,
    color: uischema.color,
    visible,
    enabled: isInherentlyEnabled(
      state,
      ownProps,
      uischema,
      undefined,
      data,
      config,
    ),
    config,
    renderers: ownProps.renderers || getRenderers(state),
    cells: ownProps.cells || getCells(state),
  };
};

export const useJsonFormsButton = (props: RendererProps<ButtonElement>) => {
  const { control, ...other } = useControl(props, mapStateToButtonProps);
  return { button: control, ...other };
};

export const useFormContext = (optional = false): Ref<FormContext> | undefined => {
  const context = inject(FormContextKey, undefined);
  if (!context && !optional) {
    throw new Error("'formContext' could not be injected. Use PrimeVueJsonForms.");
  }
  return context;
};
