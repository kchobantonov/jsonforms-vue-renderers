import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/signature-capture/schema.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/signature-capture/uischema.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/signature-capture/data.json' with { type: 'json' };
import config from '@chobantonov/jsonforms-extended-spec/examples/signature-capture/config.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

const signatureCase = (suffix) => behavior.find(({ id }) => id === `signature-capture-${suffix}`);
const vector = (suffix) => signatureCase(suffix).input;
const field = (form, id) =>
  form.getByRole('group', { name: schema.properties[id].title ?? 'New Signature', exact: true });
const frame = (field) => field.locator('[data-signature-frame]');
const button = (field, name) => field.getByRole('button', { name, exact: true });
const preview = (field) => field.getByRole('img', { name: 'Saved signature' });

async function expectInk(field, { color, nominalWidth }) {
  const ink = await field.locator('canvas').evaluate((element) => {
    const context = element.getContext('2d');
    return { color: context.strokeStyle, nominalWidth: context.lineWidth };
  });
  assert.deepEqual(ink, { color, nominalWidth });
}

async function draw(page, field) {
  const { x, y, width, height } = await field.locator('canvas').boundingBox();
  await page.mouse.move(x + width * 0.2, y + height * 0.25);
  await page.mouse.down();
  await page.mouse.move(x + width * 0.8, y + height * 0.75, { steps: 5 });
  await page.mouse.up();
}

async function testSignatureTheme(page, form, field) {
  const canvas = field.locator('canvas');
  const png = () => canvas.evaluate((element) => element.toDataURL());
  const frameColor = () =>
    frame(field).evaluate((element) => getComputedStyle(element).backgroundColor);

  await button(field, 'Tap to sign').click();
  await draw(page, field);
  const draft = await png();
  const light = await frameColor();
  await form.evaluate((element) => {
    element.mode = 'dark';
  });
  await frame(field).evaluate(async (element, light) => {
    for (
      let frame = 0;
      frame < 20 && getComputedStyle(element).backgroundColor === light;
      frame++
    ) {
      await new Promise(requestAnimationFrame);
    }
  }, light);
  assert.notEqual(await frameColor(), light);
  assert.equal(await png(), draft);
  await button(field, 'Accept').click();
  const saved = preview(field);
  await saved.waitFor();
  await saved.evaluate((image) => image.decode());
  assert.equal(await saved.getAttribute('src'), draft);
  assert.equal(await saved.evaluate((image) => getComputedStyle(image).mixBlendMode), 'difference');

  await form.evaluate((element) => {
    element.mode = 'light';
  });
  assert.equal(await saved.getAttribute('src'), draft);
  await button(field, 'Remove saved signature').click();
  await button(field, 'Tap to sign').waitFor();
}

async function testUnavailablePreviews(form, field, key, original) {
  const update = (value) =>
    form.evaluate(
      (element, { key, value, original }) => {
        element.data = { ...original, [key]: value };
      },
      { key, value, original },
    );
  const status = field.getByRole('status').filter({ hasText: 'Signature preview unavailable.' });
  const [mime, payload] = original[key].split(',');
  const oversized = Buffer.from(payload, 'base64');
  oversized.writeUInt32BE(4097, 16);
  const corrupt = Buffer.from(payload, 'base64').subarray(0, 33);
  for (const value of [
    'A. Morgan (transcribed from paper)',
    `${mime},${oversized.toString('base64')}`,
    `${mime},${corrupt.toString('base64')}`,
  ]) {
    await update(value);
    await status.waitFor();
    assert.equal(await preview(field).count(), 0);
    assert.equal(await form.evaluate((element, key) => element.latestData[key], key), value);
    // Restore a working image so each failure must produce its own status.
    await update(original[key]);
    await preview(field).evaluate((image) => image.decode());
  }
}

export async function testSignatureCapture(page, tag) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 1250, height: 1050 });
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema,
    data,
    config,
    mode: 'light',
  });
  const key = vector('session').scope.split('/').at(-1);
  const ink = signatureCase('presentation-and-ink');
  const saved = field(form, key);
  const fresh = field(form, vector('layout-width').fullWidthScope.split('/').at(-1));
  const limited = field(form, vector('layout-width').limitedScope.split('/').at(-1));
  const stored = () => form.evaluate((element, key) => element.latestData[key], key);
  await preview(saved).waitFor();
  assert.equal(await preview(saved).getAttribute('src'), data[key]);
  assert.equal(
    await preview(saved).evaluate((image) => getComputedStyle(image).objectFit),
    'contain',
  );
  assert.ok((await frame(fresh).boundingBox()).width > 640);
  assert.ok((await frame(limited).boundingBox()).width <= 641);
  await testSignatureTheme(page, form, fresh);

  const start = button(saved, 'Sign again');
  const accept = button(saved, 'Accept');
  await start.click();
  await expectInk(saved, ink.expected.inkVariants[0]);
  assert.ok(await accept.isDisabled());
  const before = await frame(saved).boundingBox();
  await draw(page, saved);
  assert.ok(await accept.isEnabled());
  const originalCanvas = await saved.locator('canvas').evaluate((element) => element.toDataURL());
  const divider = form.getByRole('separator');
  await divider.press('ArrowRight');
  const widened = await frame(saved).boundingBox();
  await divider.press('ArrowLeft');
  const narrowed = await frame(saved).boundingBox();
  assert.ok(widened.width > before.width);
  assert.ok(narrowed.width < widened.width);
  assert.equal(widened.height, before.height);
  assert.equal(narrowed.height, before.height);
  await page.setViewportSize({ width: 660, height: 1050 });
  assert.equal((await frame(saved).boundingBox()).height, before.height);
  assert.equal(
    await saved.locator('canvas').evaluate((element) => element.toDataURL()),
    originalCanvas,
  );
  await button(saved, 'Clear drawing').click();
  assert.ok(await accept.isDisabled());
  await button(saved, 'Cancel').press('Escape');
  await start.waitFor();
  assert.equal(await stored(), data[key]);
  assert.ok(await start.evaluate((element) => element.getRootNode().activeElement === element));

  await start.click();
  await draw(page, saved);
  // Fail the exported canvas while leaving the editing canvas mounted.
  await form.evaluate((element) => {
    const original = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = () => {
      throw new Error('Export unavailable');
    };
    element.restoreExport = () => {
      HTMLCanvasElement.prototype.toDataURL = original;
    };
  });
  try {
    await accept.click();
    await saved.getByRole('alert').waitFor();
    assert.equal(await stored(), data[key]);
    assert.ok(await accept.isEnabled());
  } finally {
    await form.evaluate((element) => element.restoreExport());
  }
  await accept.click();
  await preview(saved).waitFor();
  const captured = await stored();
  assert.match(captured, /^data:image\/png;base64,/);
  assert.notEqual(captured, data[key]);
  assert.equal(await preview(saved).getAttribute('src'), captured);
  const paper = await preview(saved).evaluate(async (image) => {
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    return [...context.getImageData(0, 0, 1, 1).data];
  });
  const rgb = ink.expected.inkVariants[0].exportedBackground;
  assert.deepEqual(paper, [
    ...rgb
      .slice(1)
      .match(/../g)
      .map((pair) => parseInt(pair, 16)),
    255,
  ]);

  await start.click();
  await draw(page, saved);
  await form.evaluate((element, original) => {
    element.data = original;
  }, data);
  await start.waitFor();
  assert.equal(await accept.count(), 0);
  assert.equal(await preview(saved).getAttribute('src'), data[key]);
  await start.click();
  await form.evaluate((element) => {
    element.readonly = true;
  });
  await preview(saved).waitFor();
  assert.equal(await start.count(), 0);
  assert.equal(await accept.count(), 0);
  await testUnavailablePreviews(form, saved, key, data);
  await form.evaluate((element) => {
    element.config = {};
  });
  await saved.getByText('Signature preview unavailable.').waitFor();
  assert.equal(await preview(saved).count(), 0);
  assert.equal(await stored(), data[key]);

  const selection = vector('session');
  const alternate = await mountTemplateForm(page, tag, {
    data: {},
    schema: {
      type: 'object',
      properties: { signature: { $ref: '#/definitions/image' } },
      definitions: { image: selection.selectionSchema },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: selection.selectionVariants.map((options) => ({
        type: 'Control',
        scope: '#/properties/signature',
        options:
          options.format === 'signature' ? { ...options, ...ink.input.optionVariants[1] } : options,
      })),
    },
  });
  await button(alternate, 'Tap to sign').waitFor();
  assert.equal(await alternate.getByRole('textbox').count(), 1);
  assert.equal(await alternate.locator('input[type="file"]').count(), 1);
  await button(alternate, 'Tap to sign').click();
  await expectInk(alternate, ink.expected.inkVariants[1]);
  assert.equal(
    await alternate
      .locator('canvas')
      .evaluate((canvas) => getComputedStyle(canvas).backgroundColor),
    'rgba(0, 0, 0, 0)',
  );
  await alternate.evaluate((element) => element.remove());
  await form.evaluate((element) => element.remove());
  await page.setViewportSize(viewport);
}
