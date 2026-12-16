// @vitest-environment jsdom
import { usePendingEdits } from '@chobantonov/jsonforms-vue-renderer-common';
import { rendererProps } from '@jsonforms/vue';
import { mount } from '@vue/test-utils';
import { expect, it, vi } from 'vitest';
import { defineComponent, h, reactive, ref } from 'vue';
import type { ButtonElement, FormContext } from '../src/core/types';
import { nativeActionButtonOptions, useButtonAction } from '../src/util/useButtonAction';

const original: ButtonElement = { type: 'Button', action: 'save' };
const replacement: ButtonElement = { type: 'Button', action: 'archive', params: { id: 2 } };

it('retains native styling and accessibility options while filtering command overrides', () => {
  expect(
    nativeActionButtonOptions({
      variant: 'text',
      disabled: true,
      'aria-label': 'Run',
      HREF: '/page',
      'as-child': true,
      'form-action': '/submit',
      htmlType: 'submit',
      target: '_blank',
      role: 'link',
    }),
  ).toEqual({ variant: 'text', disabled: true, 'aria-label': 'Run' });
});

function gate() {
  let release!: () => void;
  const promise = new Promise<void>((resolve) => (release = resolve));
  return { promise, release };
}

function mountButton(uischema = original) {
  const draft = gate();
  const action = gate();
  const flush = vi.fn(() => draft.promise);
  const fireActionEvent = vi.fn(() => action.promise);
  const context = ref<FormContext>({ fireActionEvent });
  const activations: Promise<void>[] = [];
  const view = mount(
    defineComponent({
      props: rendererProps<ButtonElement>(),
      setup(props) {
        usePendingEdits().register({ flush, cancel: () => {} });
        const { click, iconActionLabel, loading } = useButtonAction(props, context);
        return () =>
          h('button', {
            'aria-busy': loading.value,
            'aria-label': iconActionLabel.value,
            onClick: (event: MouseEvent) => activations.push(click(event)),
          });
      },
    }),
    {
      props: { schema: {}, uischema, path: '' },
      global: { provide: { jsonforms: { core: {} }, dispatch: () => {} } },
    },
  );
  const button = view.get('button');
  return { view, button, draft, action, flush, fireActionEvent, activations };
}

it('names an icon-only command without an injected translator', () => {
  const { view, button } = mountButton({ type: 'Button', icon: '◐', action: 'Toggle theme' });
  try {
    expect(button.attributes('aria-label')).toBe('Toggle theme');
  } finally {
    view.unmount();
  }
});

it('cancels a pending activation when the command element is edited in place', async () => {
  const uischema = reactive({ ...original, name: 'original' });
  const { view, button, draft, fireActionEvent, activations } = mountButton(uischema);
  try {
    await button.trigger('click');
    uischema.name = 'replacement';
    draft.release();
    await activations[0];
    expect(fireActionEvent).not.toHaveBeenCalled();
    expect(button.attributes('aria-busy')).toBe('false');
  } finally {
    view.unmount();
  }
});

it('cancels an activation whose command is replaced while pending edits settle', async () => {
  const { view, button, draft, action, fireActionEvent, activations } = mountButton();
  try {
    await button.trigger('click');
    await view.setProps({ uischema: replacement });
    draft.release();
    await activations[0];
    expect(fireActionEvent).not.toHaveBeenCalled();

    await button.trigger('click');
    await vi.waitFor(() => expect(fireActionEvent).toHaveBeenCalledOnce());
    expect(fireActionEvent).toHaveBeenCalledWith('archive', { id: 2 }, button.element, replacement);
    expect(button.attributes('aria-busy')).toBe('true');
    await button.trigger('click');
    expect(fireActionEvent).toHaveBeenCalledOnce();
    action.release();
    await Promise.all(activations);
    expect(button.attributes('aria-busy')).toBe('false');
  } finally {
    view.unmount();
  }
});

it('drops an activation when its button is disposed during a pending flush', async () => {
  const { view, button, draft, flush, fireActionEvent, activations } = mountButton();
  await button.trigger('click');
  expect(flush).toHaveBeenCalledOnce();
  view.unmount();
  draft.release();
  await activations[0];
  expect(fireActionEvent).not.toHaveBeenCalled();
});
