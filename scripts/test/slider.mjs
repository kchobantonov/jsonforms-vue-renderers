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
  assert.equal(await thumb.getAttribute('aria-valuetext'), '0.5');
  await waitForValue(page, tag, 0.5);
  await thumb.press('ArrowRight');
  await waitForValue(page, tag, 1.1);
  const rail = form.locator('.ant-slider-rail, [data-slot="slider-track"], .v-slider-track');
  const bounds = await rail.boundingBox();
  assert.ok(bounds);
  await page.mouse.click(bounds.x + bounds.width - 1, bounds.y + bounds.height / 2);
  await waitForValue(page, tag, 4.1);

  await form.getByRole('button', { name: 'Clear value' }).click();
  await form
    .locator('[data-slider-value]')
    .filter({ hasText: /^Not set$/ })
    .waitFor();
  await waitForValue(page, tag, undefined);
  assert.equal(await thumb.getAttribute('aria-valuetext'), 'Not set');
  if (tag === 'jsonforms-vue-vuetify') {
    // Clearing updates the field before Vuetify finishes moving the visible thumb.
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
  await form
    .locator('[data-slider-value]')
    .filter({ hasText: /^Not set$/ })
    .waitFor();
  await thumb.click();
  await waitForValue(page, tag, expected.singlePositionCommit);
  await form.evaluate((el) => {
    el.remove();
  });
}
