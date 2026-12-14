// @vitest-environment jsdom
import { expect, it } from 'vitest';
import Ractive from 'ractive';
import {
  RactiveTemplateController,
  toNamedElementMap,
  type TemplateSlotPlaceholder,
} from '../src/core/template';

it('applies live changes queued while mounting and cancels stale setups', async () => {
  const first = document.createElement('div');
  const second = document.createElement('div');
  let slots: TemplateSlotPlaceholder[] = [];
  const controller = new RactiveTemplateController((next) => {
    slots = next;
  });
  const source = '<p>{{data.title}}</p>{{>item}}';
  const elements = [{ type: 'Label', name: 'item' }];
  const earlier = controller.setup(first, source, { data: { title: 'Earlier' }, elements }, true);
  const latest = controller.setup(second, source, { data: { title: 'Earlier' }, elements }, true);
  controller.updateData('data', { title: 'Latest' });
  await Promise.all([earlier, latest]);
  expect(first.childElementCount).toBe(0);
  expect(second.querySelector('p')?.textContent).toBe('Latest');
  expect(slots.map(({ name }) => name)).toEqual(['item']);
  expect(slots[0].element.parentNode).toBe(second);
  await controller.destroy();
  expect(second.childElementCount).toBe(0);
  expect(slots).toEqual([]);
});

it('keeps a hidden, replaced template from mounting its stale editor anchors', async () => {
  const container = document.createElement('div');
  let slots: TemplateSlotPlaceholder[] = [];
  const controller = new RactiveTemplateController((next) => {
    slots = next;
  });
  const initial = controller.setup(
    container,
    '<p>{{data.title}}</p>{{>item}}',
    { data: { title: 'Initial' }, elements: [{ type: 'Label', name: 'item' }] },
    true,
  );
  const hidden = controller.updateVisibility(false);
  await Promise.all([initial, hidden]);
  expect(container.childElementCount).toBe(0);
  expect(slots).toEqual([]);
  controller.updateData('data', { title: 'Updated while hidden' });
  await controller.updateVisibility(true);
  expect(container.querySelector('p')?.textContent).toBe('Updated while hidden');
  expect(slots).toHaveLength(1);
  await controller.destroy();
});

it('keeps nested template anchors with their own controller', async () => {
  const container = document.createElement('div');
  let parentSlots: TemplateSlotPlaceholder[] = [];
  let childSlots: TemplateSlotPlaceholder[] = [];
  const parent = new RactiveTemplateController((slots) => {
    parentSlots = slots;
  });
  const child = new RactiveTemplateController((slots) => {
    childSlots = slots;
  });

  await parent.setup(
    container,
    '{{>parent}}',
    { elements: [{ type: 'Label', name: 'parent' }] },
    true,
  );
  const outer = parentSlots[0].element;
  const nested = outer.ownerDocument.createElement('section');
  outer.append(nested);
  await child.setup(nested, '{{>child}}', { elements: [{ type: 'Label', name: 'child' }] }, true);
  expect(parentSlots.map(({ name }) => name)).toEqual(['parent']);
  expect(childSlots.map(({ name }) => name)).toEqual(['child']);
  expect(parentSlots[0].element).toBe(outer);
  await child.destroy();
  await parent.destroy();
});

it('resolves and caches literal partials inside the template engine only', async () => {
  const container = document.createElement('div');
  const registry = Object.getOwnPropertyDescriptors(Ractive.partials);
  let slots: TemplateSlotPlaceholder[] = [];
  const controller = new RactiveTemplateController((anchors) => (slots = anchors));
  try {
    await controller.setup(
      container,
      '{{> "__proto__"}}<div>{{>data.selected}}</div>{{#each elements}}{{>name}}{{/each}}',
      {
        data: { selected: '__proto__' },
        elements: [
          { name: '__proto__', type: 'Label' },
          { name: 'constructor', type: 'Label' },
        ],
      },
      true,
    );
    expect(slots.map(({ name }) => name)).toEqual([
      '__proto__',
      '__proto__',
      '__proto__',
      'constructor',
    ]);
    controller.updateData('data', { selected: 'constructor' });
    await Promise.resolve();
    expect(slots.map(({ name }) => name)).toEqual([
      '__proto__',
      'constructor',
      '__proto__',
      'constructor',
    ]);
    expect(Object.getOwnPropertyDescriptors(Ractive.partials)).toEqual(registry);
  } finally {
    await controller.destroy();
  }
});

it('keeps inactive prototype-like names absent from the active child dictionary', () => {
  const active = toNamedElementMap([{ name: 'constructor', type: 'Label' }]);
  expect(Object.keys(active)).toEqual(['constructor']);
  expect(active.constructor).toEqual({ name: 'constructor', type: 'Label' });
  expect(Object.getPrototypeOf(active)).toBeNull();
  expect(active.toString).toBeUndefined();
});
