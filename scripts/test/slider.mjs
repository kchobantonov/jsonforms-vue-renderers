import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

const { input, expected } = behavior.find(
  ({ id }) => id === 'slider-fallback-grid-and-single-value',
);
const uischema = { type: 'Control', scope: '#/properties/value', options: { slider: true } };
const schema = (value) => ({
  type: 'object',
  properties: { value: { title: 'Quantity', ...value } },
});

async function waitForValue(page, tag, value) {
  await page.waitForFunction(
    ([tag, value]) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.value === value,
    [tag, value],
  );
}

export async function testSliderContract(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: schema({ ...input.minimumRelative, maximum: 4.3 }),
    uischema,
    // Isolate renderer writes from the extended validator's useDefaults profile.
    validationMode: 'NoValidation',
    data: { value: 0.5 },
  });
  const thumb = form.getByRole('slider', { name: 'Quantity' });
  await thumb.waitFor();
  const vuetify = tag === 'jsonforms-vue-vuetify';
  const clear = form.getByRole('button', { name: 'Clear value' });
  const unset = (
    vuetify ? form.locator('.v-messages__message') : form.locator('[data-slider-value]')
  ).filter({ hasText: /^Not set$/ });
  if (vuetify) {
    const label = thumb.locator('.v-slider-thumb__label');
    const bounds = form.locator('.v-slider-track__tick-label');
    assert.deepEqual(await bounds.allTextContents(), ['0.1', '4.1']);
    assert.equal(await clear.count(), 0);
    await label.waitFor({ state: 'hidden' });
    await thumb.hover();
    await label.waitFor();
    assert.equal(await label.textContent(), '0.5');
    await page.mouse.move(0, 0);
    await label.waitFor({ state: 'hidden' });
  }
  if (tag.endsWith('antdv')) {
    assert.deepEqual(await form.locator('.ant-slider-mark-text').allTextContents(), ['0.1', '4.1']);
    const tooltip = form.locator('.ant-slider-tooltip').filter({ hasText: /^0\.5$/ });
    await tooltip.waitFor({ state: 'hidden' });
    await thumb.hover();
    await tooltip.waitFor();
    await page.mouse.move(0, 0);
    await tooltip.waitFor({ state: 'hidden' });
  }
  assert.equal(await thumb.getAttribute('aria-valuetext'), '0.5');
  await waitForValue(page, tag, 0.5);
  await thumb.press('ArrowRight');
  await waitForValue(page, tag, 1.1);
  const rail = form.locator('.ant-slider-rail, [data-slot="slider-track"], .v-slider-track');
  const bounds = await rail.boundingBox();
  assert.ok(bounds);
  const end = { x: bounds.x + bounds.width - 1, y: bounds.y + bounds.height / 2 };
  if (vuetify) {
    const label = thumb.locator('.v-slider-thumb__label');
    await thumb.hover();
    await page.mouse.down();
    try {
      // A drag can continue after the pointer leaves the thumb. The native
      // label should follow the value until the drag ends.
      await page.mouse.move(end.x, end.y + 40, { steps: 4 });
      await label.filter({ hasText: /^4\.1$/ }).waitFor();
    } finally {
      await page.mouse.up();
    }
    await page.mouse.move(0, 0);
    await label.waitFor({ state: 'hidden' });
  } else {
    await page.mouse.click(end.x, end.y);
  }
  await waitForValue(page, tag, 4.1);

  await inspectReadonlySlider(page, form, thumb, bounds, tag);
  await inspectNativeSliderPermissions(page, form, thumb, bounds, tag);

  if (vuetify) {
    await form.evaluate((el) => (el.data = {}));
  } else {
    await clear.click();
  }
  await unset.waitFor();
  await waitForValue(page, tag, undefined);
  assert.equal(await thumb.getAttribute('aria-valuetext'), 'Not set');
  if (vuetify) {
    // The unset message can update before Vuetify finishes moving the native thumb.
    const handle = await thumb.elementHandle();
    try {
      await page.waitForFunction((el) => {
        const track = el.closest('.v-slider__container')?.querySelector('.v-slider-track');
        if (!track) return false;
        const thumb = el.getBoundingClientRect();
        return Math.abs(thumb.left + thumb.width / 2 - track.getBoundingClientRect().left) < 1;
      }, handle);
    } finally {
      await handle.dispose();
    }
  }
  await thumb.click();
  await waitForValue(page, tag, expected.minimumRelativeStepOrigin);

  await form.evaluate((el, next) => {
    el.schema = next;
    el.data = {};
  }, schema(input.singlePosition));
  await unset.waitFor();
  await thumb.click();
  await waitForValue(page, tag, expected.singlePositionCommit);
  await form.evaluate((el) => {
    el.remove();
  });
}

async function inspectReadonlySlider(page, form, thumb, rail, tag) {
  await form.evaluate((el) => (el.readonly = true));
  assert.ok(await thumb.isDisabled());
  await form.evaluate((el) => (el.config = { separateReadonlyFromDisabled: true }));
  assert.ok(await thumb.isEnabled());
  assert.equal(await thumb.getAttribute('aria-readonly'), 'true');
  await thumb.focus();
  assert.ok(await thumb.evaluate((el) => el.getRootNode().activeElement === el));
  const position = await thumb.getAttribute('aria-valuenow');
  for (const key of ['ArrowLeft', 'ArrowDown', 'Home', 'End', 'PageDown', 'Space']) {
    await thumb.press(key);
    assert.equal(await thumb.getAttribute('aria-valuenow'), position);
    await waitForValue(page, tag, 4.1);
  }

  const handle = await thumb.boundingBox();
  assert.ok(handle);
  const left = rail.x + 1;
  const middle = rail.y + rail.height / 2;
  await page.mouse.click(left, middle);
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(left, middle, { steps: 3 });
  await page.mouse.up();
  assert.equal(await thumb.getAttribute('aria-valuenow'), position);
  assert.equal(await thumb.getAttribute('aria-valuetext'), '4.1');
  assert.equal(await form.getByRole('button', { name: 'Clear value' }).count(), 0);
  await waitForValue(page, tag, 4.1);

  await form.evaluate((el) => (el.readonly = false));
  assert.equal(await thumb.getAttribute('aria-readonly'), null);
}

async function inspectNativeSliderPermissions(page, form, thumb, rail, tag) {
  const setPermissions = (native) =>
    form.evaluate((el, native) => {
      el.uischema = {
        ...el.uischema,
        options: {
          slider: true,
          antdv: { Slider: native },
          shadcn: { SliderRoot: native },
          vuetify: { 'v-slider': native },
        },
      };
    }, native);
  const clear = form.getByRole('button', { name: 'Clear value' });
  await setPermissions({ disabled: true });
  await thumb.and(form.locator('[aria-disabled="true"]')).waitFor({ timeout: 5000 });
  assert.equal(await clear.count(), 0);
  await waitForValue(page, tag, 4.1);

  await setPermissions({ readonly: true });
  await thumb.and(form.locator('[aria-readonly="true"]')).waitFor({ timeout: 5000 });
  assert.ok(await thumb.isEnabled());
  await thumb.press('Home');
  await page.mouse.click(rail.x + 1, rail.y + rail.height / 2);
  assert.equal(await thumb.getAttribute('aria-valuenow'), '4.1');
  assert.equal(await clear.count(), 0);
  await waitForValue(page, tag, 4.1);

  await setPermissions({ disabled: false, readonly: false });
  await form.evaluate((el) => (el.readonly = true));
  assert.equal(await thumb.getAttribute('aria-readonly'), 'true');
  await form.evaluate((el) => (el.readonly = false));
  assert.equal(await thumb.getAttribute('aria-readonly'), null);
}
