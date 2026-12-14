import { toValue } from 'vue';
import {
  changeLang,
  isObjectRecord,
  type DemoActionEvent,
  type DemoActionHandler,
} from '../actions';

const getStringParam = (params: Record<string, unknown>, key: string): string | undefined => {
  const value = params[key];
  return typeof value === 'string' ? value : undefined;
};

const getLocalizedMessage = (
  messages: unknown,
  locale: string | undefined,
  fallback: string,
): string => {
  if (typeof messages !== 'object' || messages === null) {
    return fallback;
  }

  const localizedMessages = messages as Record<string, unknown>;
  const exact = locale ? localizedMessages[locale] : undefined;
  if (typeof exact === 'string') {
    return exact;
  }

  const baseLocale = locale?.split('-')[0];
  const base = baseLocale ? localizedMessages[baseLocale] : undefined;
  if (typeof base === 'string') {
    return base;
  }

  const english = localizedMessages.en;
  return typeof english === 'string' ? english : fallback;
};

const getLocalizedParam = (
  params: Record<string, unknown>,
  key: string,
  locale: string | undefined,
  fallback: string,
): string => {
  const direct = getStringParam(params, key);
  if (direct) {
    return direct;
  }

  return getLocalizedMessage(params[`${key}ByLocale`], locale, fallback);
};

const applyStatus: DemoActionHandler = (event) => {
  const data: unknown = toValue(event.context.data);
  const currentData = isObjectRecord(data) ? data : {};
  const status = getLocalizedMessage(
    event.params.statusByLocale,
    toValue(event.context.locale),
    'Updated from action callback',
  );

  event.context.data = {
    ...currentData,
    status,
    lastTriggeredBy: event.action,
  };
};

export function createButtonActionHandler({ clearAfterSubmit = true, delay = 1500 } = {}) {
  const simulateHttpSubmit: DemoActionHandler = async (event) => {
    const submittingMessage = getLocalizedParam(
      event.params,
      'submittingMessage',
      toValue(event.context.locale),
      'Please wait, action in progress...',
    );
    const submittedMessage = getLocalizedParam(
      event.params,
      'submittedMessage',
      toValue(event.context.locale),
      'Action complete! Click OK to continue. Check your javascript console for the JSON data from your form.',
    );
    const complete = event.showSubmitFeedback?.(submittingMessage);

    await new Promise((resolve) => setTimeout(resolve, delay));
    if (complete?.(submittedMessage) === false) return;

    const data: unknown = toValue(event.context.data);
    console.log(data ? JSON.stringify(data) : 'Your form is blank. No JSON data.');
    if (clearAfterSubmit) event.context.data = {};
  };

  const actionHandlers: Record<string, DemoActionHandler> = {
    applyStatus,
    changeLang,
    simulateHttpSubmit,
  };
  return (event: DemoActionEvent) => {
    const handler = actionHandlers[event.action];
    if (handler) event.callback = handler;
  };
}

export const onHandleAction = createButtonActionHandler();
