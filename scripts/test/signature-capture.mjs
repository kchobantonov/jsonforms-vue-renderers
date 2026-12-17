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

function describedBy(locator) {
  return locator.evaluate((element) => {
    const root = element.getRootNode();
    const ids = element.getAttribute('aria-describedby')?.split(/\s+/) ?? [];
    return ids.map((id) => root.getElementById(id)?.textContent?.trim()).join(' ');
  });
}

export async function expectRequiredSignatureFeedback(field, expected = /required/i) {
  const sign = button(field, 'Tap to sign');
  await sign.and(field.locator('[aria-invalid="true"]')).waitFor();
  const description = await describedBy(sign);
  assert.match(description, expected);
  assert.equal(await describedBy(field), description);
  return sign;
}

async function previewCorner(image) {
  return image.evaluate(async (element) => {
    await element.decode();
    const canvas = element.ownerDocument.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext('2d');
    context.drawImage(element, 0, 0);
    return [...context.getImageData(0, 0, 1, 1).data];
  });
}

async function fittedPreview(image) {
  return image.evaluate(async (element) => {
    await element.decode();
    const { x, y, width, height } = element.getBoundingClientRect();
    const frame = element.parentElement.getBoundingClientRect();
    const scale = Math.min(width / element.naturalWidth, height / element.naturalHeight);
    const fittedWidth = element.naturalWidth * scale;
    const fittedHeight = element.naturalHeight * scale;
    return {
      x: x - frame.x + (width - fittedWidth) / 2,
      y: y - frame.y + (height - fittedHeight) / 2,
      width: fittedWidth,
      height: fittedHeight,
    };
  });
}

function assertSamePlacement(before, after) {
  for (const key of ['x', 'y', 'width', 'height']) {
    assert.ok(
      Math.abs(before[key] - after[key]) <= 2,
      `${key}: ${before[key]} versus ${after[key]}`,
    );
  }
}

async function expectAvailableWidth(field) {
  const { width, available } = await frame(field).evaluate((element) => ({
    width: element.getBoundingClientRect().width,
    available: element.parentElement.clientWidth,
  }));
  assert.ok(Math.abs(width - available) <= 2);
  return width;
}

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
  assert.equal(await field.getAttribute('aria-invalid'), null);
  assert.equal(await button(field, 'Sign again').getAttribute('aria-invalid'), null);
  assert.deepEqual(await previewCorner(saved), [0, 0, 0, 0]);
  const savedValue = await saved.getAttribute('src');
  assert.equal(await saved.evaluate((image) => getComputedStyle(image).mixBlendMode), 'difference');

  await form.evaluate((element) => {
    element.mode = 'light';
  });
  assert.equal(await saved.getAttribute('src'), savedValue);
  await button(field, 'Remove saved signature').click();
  await button(field, 'Tap to sign').and(page.locator(':focus')).waitFor();
}

async function testCancelKeepsHostFocus(page, field) {
  await button(field, 'Sign again').press('Enter');
  const cancel = button(field, 'Cancel');
  await cancel.and(page.locator(':focus')).waitFor();
  await cancel.evaluate((element) => {
    const target = document.createElement('button');
    target.textContent = 'Continue in host';
    document.body.append(target);
    element.click();
    target.focus();
  });
  const target = page.getByRole('button', { name: 'Continue in host', exact: true });
  try {
    await button(field, 'Sign again').waitFor();
    assert.equal(await target.evaluate((element) => element === document.activeElement), true);
  } finally {
    await target.evaluate((element) => element.remove());
  }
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

async function startPendingExport(page, form, field) {
  await button(field, 'Sign again').click();
  await draw(page, field);
  await form.evaluate((element) => {
    const encode = HTMLCanvasElement.prototype.toBlob;
    element.signatureExport = new Promise((resolve) => {
      HTMLCanvasElement.prototype.toBlob = function (callback, type) {
        HTMLCanvasElement.prototype.toBlob = encode;
        encode.call(this, (blob) => resolve({ blob, callback }), type);
      };
    });
  });
  const accept = button(field, 'Accept');
  await accept.click();
  await field.getByRole('status').filter({ hasText: 'Saving signature' }).waitFor();
  assert.ok(await accept.isDisabled());
}

async function finishPendingExport(form) {
  await form.evaluate(async (element) => {
    const { blob, callback } = await element.signatureExport;
    const read = FileReader.prototype.readAsDataURL;
    let finished;
    FileReader.prototype.readAsDataURL = function (bytes) {
      finished = new Promise((resolve) =>
        this.addEventListener('loadend', resolve, { once: true }),
      );
      read.call(this, bytes);
    };
    try {
      callback(blob);
      await Promise.resolve();
    } finally {
      FileReader.prototype.readAsDataURL = read;
    }
    await finished;
  });
}

async function testSignatureFlushAndRebind(page, tag) {
  const values = { original: data.savedSignature, other: data.readonlySignature };
  const uischema = (key) => ({
    type: 'VerticalLayout',
    elements: [
      { type: 'Control', scope: `#/properties/${key}`, options: { format: 'signature' } },
      { type: 'Button', action: 'inspect', label: 'Inspect current data' },
    ],
  });
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { original: { type: 'string' }, other: { type: 'string' } },
    },
    uischema: uischema('original'),
    data: values,
    config,
  });
  const original = form.getByRole('group', { name: 'Original', exact: true });
  await button(original, 'Sign again').click();
  await draw(page, original);
  await form.evaluate((element) => {
    element.addEventListener('handle-action', ({ detail }) => {
      element.inspectedData = (Array.isArray(detail) ? detail[0] : detail).context.data;
    });
  });
  await button(form, 'Inspect current data').click();
  assert.deepEqual(await form.evaluate((element) => element.inspectedData), values);
  assert.ok(await button(original, 'Accept').isEnabled());
  await button(original, 'Cancel').click();

  await startPendingExport(page, form, original);
  await form.evaluate((element, next) => {
    element.uischema = next;
  }, uischema('other'));
  const other = form.getByRole('group', { name: 'Other', exact: true });
  await preview(other).waitFor();
  await finishPendingExport(form);
  assert.equal(await preview(other).getAttribute('src'), values.other);
  assert.deepEqual(await form.evaluate((element) => element.latestData), values);
  await form.evaluate((element) => element.remove());
}

export async function testSignatureCapture(page, tag) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 1250, height: 1050 });
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema,
    data,
    config: { ...config, separateReadonlyFromDisabled: true, showUnfocusedDescription: true },
    mode: 'light',
  });
  const key = vector('session').scope.split('/').at(-1);
  const ink = signatureCase('presentation-and-ink');
  const saved = field(form, key);
  const fresh = field(form, vector('layout-width').fullWidthScope.split('/').at(-1));
  const limited = field(form, vector('layout-width').limitedScope.split('/').at(-1));
  const stored = () => form.evaluate((element, key) => element.latestData[key], key);
  await preview(saved).waitFor();
  await expectRequiredSignatureFeedback(fresh);
  assert.equal(await describedBy(button(saved, 'Sign again')), schema.properties[key].description);
  assert.equal(await preview(saved).getAttribute('src'), data[key]);
  assert.equal(
    await preview(saved).evaluate((image) => getComputedStyle(image).objectFit),
    'contain',
  );
  const wide = await frame(fresh).boundingBox();
  const limitedWide = await expectAvailableWidth(limited);
  assert.ok((await expectAvailableWidth(fresh)) > 640);
  assert.ok(limitedWide <= 641);
  await form.evaluate((element) => (element.locale = 'bg'));
  await frame(fresh)
    .getByRole('button', { name: 'Натиснете, за да подпишете', exact: true })
    .waitFor();
  await form.evaluate((element) => (element.locale = 'en'));
  await testSignatureTheme(page, form, fresh);

  const start = button(saved, 'Sign again');
  const accept = button(saved, 'Accept');
  const idle = await frame(saved).boundingBox();
  await start.click();
  await expectInk(saved, ink.expected.inkVariants[0]);
  assert.ok(await accept.isDisabled());
  const before = await frame(saved).boundingBox();
  assert.equal(before.height, idle.height);
  await form.evaluate((element, mode) => (element.mode = mode), ink.input.themes[1]);
  await expectInk(saved, ink.expected.inkVariants[0]);
  assert.equal(
    await saved.locator('canvas').evaluate((el) => getComputedStyle(el).backgroundColor),
    'rgb(255, 248, 225)',
  );
  await form.evaluate((element, mode) => (element.mode = mode), ink.input.themes[0]);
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
  await page.setViewportSize({ width: 620, height: 1050 });
  const narrow = await frame(fresh).boundingBox();
  assert.ok((await expectAvailableWidth(fresh)) < 640);
  assert.ok((await expectAvailableWidth(limited)) < limitedWide);
  assert.equal(narrow.height, wide.height);
  assert.equal((await frame(saved).boundingBox()).height, before.height);
  assert.equal(
    await saved.locator('canvas').evaluate((element) => element.toDataURL()),
    originalCanvas,
  );
  await button(saved, 'Clear drawing').press('Enter');
  assert.ok(await accept.isDisabled());
  await button(saved, 'Cancel').and(page.locator(':focus')).waitFor({ timeout: 5000 });
  await page.keyboard.press('Escape');
  await start.waitFor();
  assert.equal(await stored(), data[key]);
  assert.ok(await start.evaluate((element) => element.getRootNode().activeElement === element));
  await testCancelKeepsHostFocus(page, saved);
  assert.equal(await stored(), data[key]);

  await start.click();
  await draw(page, saved);
  // Fail the exported canvas while leaving the editing canvas mounted.
  await form.evaluate((element) => {
    const original = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = (callback) => callback(null);
    element.restoreExport = () => {
      HTMLCanvasElement.prototype.toBlob = original;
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
  const draftPlacement = await saved.locator('canvas').evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    const frame = element.parentElement.getBoundingClientRect();
    return { x: x - frame.x, y: y - frame.y, width, height };
  });
  await accept.click();
  await preview(saved).waitFor();
  const captured = await stored();
  assert.match(captured, /^data:image\/png;base64,/);
  assert.notEqual(captured, data[key]);
  assert.equal(await preview(saved).getAttribute('src'), captured);
  assert.equal((await frame(saved).boundingBox()).height, idle.height);
  assertSamePlacement(draftPlacement, await fittedPreview(preview(saved)));
  const paper = await previewCorner(preview(saved));
  const rgb = ink.expected.inkVariants[0].exportedBackground;
  assert.deepEqual(paper, [
    ...rgb
      .slice(1)
      .match(/../g)
      .map((pair) => parseInt(pair, 16)),
    255,
  ]);

  await startPendingExport(page, form, saved);
  await form.evaluate((element, original) => {
    element.data = original;
  }, data);
  await start.waitFor();
  await finishPendingExport(form);
  assert.equal(await accept.count(), 0);
  assert.equal(await preview(saved).getAttribute('src'), data[key]);
  assert.equal(await stored(), data[key]);

  await startPendingExport(page, form, saved);
  await button(saved, 'Cancel').click();
  await start.click();
  await draw(page, saved);
  await finishPendingExport(form);
  assert.ok(await accept.isEnabled());
  assert.equal(await stored(), data[key]);
  await button(saved, 'Cancel').click();

  await startPendingExport(page, form, saved);
  await form.evaluate((element) => {
    element.readonly = true;
  });
  await preview(saved).waitFor();
  await finishPendingExport(form);
  await saved.and(page.locator(':focus')).waitFor();
  assert.equal(await saved.getAttribute('tabindex'), '0');
  assert.ok(
    (await saved.getAttribute('aria-describedby'))
      .split(/\s+/)
      .includes(await preview(saved).getAttribute('id')),
  );
  assert.equal(await start.count(), 0);
  assert.equal(await accept.count(), 0);
  assert.equal(await stored(), data[key]);
  await testUnavailablePreviews(form, saved, key, data);
  await form.evaluate((element) => {
    element.config = { separateReadonlyFromDisabled: true };
  });
  const unavailable = saved
    .getByRole('status')
    .filter({ hasText: 'Signature preview unavailable.' });
  await unavailable.waitFor();
  assert.ok(
    (await saved.getAttribute('aria-describedby'))
      .split(/\s+/)
      .includes(await unavailable.getAttribute('id')),
  );
  assert.equal(await preview(saved).count(), 0);
  assert.equal(await stored(), data[key]);

  await form.evaluate((element, config) => {
    element.config = config;
    element.readonly = false;
  }, config);
  await startPendingExport(page, form, saved);
  const detached = await form.elementHandle();
  try {
    await detached.evaluate((element) => element.remove());
    await finishPendingExport(detached);
    assert.equal(
      await detached.evaluate((element, key) => element.latestData[key], key),
      data[key],
    );
  } finally {
    await detached.dispose();
  }

  const reloaded = await mountTemplateForm(page, tag, {
    schema,
    uischema,
    data: { ...data, [key]: captured },
    config,
    readonly: true,
  });
  const reloadedField = field(reloaded, key);
  const reloadedPreview = preview(reloadedField);
  await reloadedPreview.evaluate((image) => image.decode());
  assert.equal(await reloadedPreview.getAttribute('src'), captured);
  assert.equal(await reloadedField.getAttribute('tabindex'), '-1');
  await reloaded.evaluate((element) => element.remove());

  const selection = vector('session');
  const alternate = await mountTemplateForm(page, tag, {
    config,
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
  await button(alternate, 'Cancel').press('Escape');
  await button(alternate, 'Tap to sign').waitFor();
  const payload = data[key].split(',')[1];
  await alternate.locator('input[type="file"]').setInputFiles({
    name: 'signature.png',
    mimeType: 'image/png',
    buffer: Buffer.from(payload, 'base64'),
  });
  const uploaded = preview(alternate);
  await uploaded.waitFor({ timeout: 5000 });
  await uploaded.evaluate((image) => image.decode());
  assert.equal(await uploaded.getAttribute('src'), data[key]);
  assert.equal(await alternate.evaluate((element) => element.latestData.signature), data[key]);
  await alternate.evaluate((element) => element.remove());
  await testSignatureFlushAndRebind(page, tag);
  await page.setViewportSize(viewport);
}
