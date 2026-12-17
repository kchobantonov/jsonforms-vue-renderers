// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import actions from '../src/examples/basic/actions.js';
import jobActions from '../src/examples/job/actions.js';

describe('the Basic demo action listener', () => {
  it.each([
    ['showRequiredAsterisk', false],
    ['hideRequiredAsterisk', true],
  ])('dispatches %s through the Web Component event', (action, hidden) => {
    const config = { hideRequiredAsterisk: !hidden };
    const event = { action, context: { config }, callback: vi.fn() };
    actions.onHandleAction(new CustomEvent('handle-action', { detail: [event] }));
    expect(config.hideRequiredAsterisk).toBe(!hidden);
    event.callback(event);
    expect(config.hideRequiredAsterisk).toBe(hidden);
  });

  it.each(['unknown', 'constructor', 'toString'])('leaves the callback for %s intact', (action) => {
    const callback = vi.fn();
    const event = { action, callback };
    actions.onHandleAction(new CustomEvent('handle-action', { detail: [event] }));
    expect(event.callback).toBe(callback);
  });
});

it.each([
  ['Basic', actions],
  ['Job Application', jobActions],
])('changes the locale and theme through the %s Web Component actions', (_, example) => {
  const host = document.createElement('div');
  const button = document.createElement('button');
  host.attachShadow({ mode: 'open' }).append(button);
  const context = { vuetify: { dark: false } };

  for (const action of ['changeLang', 'toggleDarkMode']) {
    const event = { action, context, params: { lang: 'bg' }, $el: button };
    example.onHandleAction(new CustomEvent('handle-action', { detail: [event] }));
    event.callback(event);
  }

  expect(host.getAttribute('locale')).toBe('bg');
  expect(context.vuetify.dark).toBe(true);
});

it('supports Job Application actions in the direct demo host', () => {
  const context = { appStore: { jsonforms: { locale: 'en' } }, toggleDemoMode: vi.fn() };
  const change = { action: 'changeLang', context, params: { lang: 'bg' } };
  jobActions.onHandleAction(change);
  change.callback(change);
  expect(context.appStore.jsonforms.locale).toBe('bg');

  const toggle = { action: 'toggleDarkMode', context };
  jobActions.onHandleAction(toggle);
  toggle.callback(toggle);
  expect(context.toggleDemoMode).toHaveBeenCalledOnce();
});
