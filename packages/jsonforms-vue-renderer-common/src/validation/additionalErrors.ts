import { defaultMiddleware, type JsonFormsSubStates, type Middleware } from '@jsonforms/core';
import { useJsonForms, type JsonFormsChangeEvent } from '@jsonforms/vue';
import type { ErrorObject } from 'ajv';
import {
  computed,
  inject,
  onScopeDispose,
  provide,
  shallowReactive,
  toRaw,
  watchEffect,
  type InjectionKey,
  type Ref,
} from 'vue';

type OwnedErrorStore = {
  errors: Map<symbol, ErrorObject[]>;
  pending: Set<symbol>;
  cores: WeakSet<object>;
  hostErrors: () => ErrorObject[] | undefined;
};
const OwnedErrorsKey: InjectionKey<OwnedErrorStore> = Symbol('JSON Forms owned additional errors');
const errorOwnerCores = new WeakMap<object, () => object | undefined>();

export function shareErrorOwnership(parent: JsonFormsSubStates, presentation: object) {
  errorOwnerCores.set(presentation, errorOwnerCores.get(parent) ?? (() => parent.core));
}

export function provideAdditionalErrors(hostErrors: () => ErrorObject[] | undefined) {
  const store: OwnedErrorStore = {
    errors: shallowReactive(new Map()),
    pending: shallowReactive(new Set()),
    cores: new WeakSet(),
    hostErrors,
  };
  provide(OwnedErrorsKey, store);
  const additionalErrors = computed(() => [
    ...(hostErrors() ?? []),
    ...Array.from(store.errors.values()).flat(),
  ]);
  const pendingValidation = computed(() => store.pending.size > 0);

  function registerCore<T extends object>(core: T): T {
    store.cores.add(toRaw(core));
    return core;
  }

  function wrapMiddleware(delegate: Middleware = defaultMiddleware): Middleware {
    return (state, action, reducer) => {
      // Raw nested JsonForms instances may inherit the injection. Enroll only
      // the form whose middleware is connected to this provider.
      return registerCore(delegate(state, action, reducer));
    };
  }

  function withAdditionalErrors(event: JsonFormsChangeEvent): JsonFormsChangeEvent {
    return { ...event, errors: [...(event.errors ?? []), ...additionalErrors.value] };
  }

  return {
    additionalErrors,
    pendingValidation,
    registerCore,
    wrapMiddleware,
    withAdditionalErrors,
  };
}

function ownedCore(form: JsonFormsSubStates) {
  return errorOwnerCores.get(form)?.() ?? form.core;
}

export function provideDraftAdditionalErrors(parent: JsonFormsSubStates) {
  const inherited = inject(OwnedErrorsKey, undefined);
  const core = ownedCore(parent);
  return provideAdditionalErrors(
    inherited && core && inherited.cores.has(toRaw(core))
      ? inherited.hostErrors
      : () => parent.core?.additionalErrors,
  );
}

/** Publish one renderer's errors for its mounted lifetime to an opted-in host. */
export function useOwnedAdditionalErrors(
  errors: Readonly<Ref<ErrorObject[]>>,
  pending?: Readonly<Ref<boolean>>,
) {
  const form = useJsonForms(true);
  const store = inject(OwnedErrorsKey, undefined);
  const connected = computed(() => {
    const core = form && ownedCore(form);
    return !!core && (store?.cores.has(toRaw(core)) ?? false);
  });
  if (store) {
    const owner = Symbol();
    watchEffect(() => {
      if (connected.value && errors.value.length) store.errors.set(owner, errors.value);
      else store.errors.delete(owner);
      if (connected.value && pending?.value) store.pending.add(owner);
      else store.pending.delete(owner);
    });
    onScopeDispose(() => {
      store.errors.delete(owner);
      store.pending.delete(owner);
    });
  }
  return connected;
}
