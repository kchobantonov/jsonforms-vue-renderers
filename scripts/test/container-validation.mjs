import assert from 'node:assert/strict';
import schema from '@chobantonov/jsonforms-extended-spec/examples/container-validation-indicator/schema.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/container-validation-indicator/uischema.json' with { type: 'json' };
import config from '@chobantonov/jsonforms-extended-spec/examples/container-validation-indicator/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/container-validation-indicator/data.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/container-validation-indicator/translations.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

async function mount(page, tag, tabs, vertical = false) {
  await page.evaluate(
    ({ tag, tabs, vertical, schema, uischema, config, data, translations }) => {
      const element = Object.assign(document.createElement(tag), {
        schema,
        config,
        data,
        translations,
      });
      element.uischema =
        tabs || vertical
          ? {
              ...uischema,
              elements: uischema.elements.map((entry) =>
                entry.type !== 'Categorization'
                  ? entry
                  : {
                      ...entry,
                      options: tabs ? { vertical } : { ...entry.options, vertical },
                      elements: entry.elements.map((category, index) =>
                        tabs && index === 1
                          ? {
                              ...category,
                              options: { showValidationIndicator: false },
                            }
                          : category,
                      ),
                    },
              ),
            }
          : uischema;
      document.body.append(element);
    },
    { tag, tabs, vertical, schema, uischema, config, data, translations },
  );
  return page.locator(tag).last();
}

const marker = (form, name) => form.getByRole('img', { name, exact: true });
const unmount = (form) => form.evaluate((el) => el.remove());

async function checkStepper(page, tag) {
  const form = await mount(page, tag, false);
  await marker(form, 'This section contains errors').first().waitFor();
  assert.equal(await marker(form, 'This section contains errors').count(), 4);
  const populated = marker(form, 'Section contains data');
  await populated.waitFor();
  assert.equal(await populated.getAttribute('title'), 'Section contains data');
  assert.equal(await marker(form, 'This section contains errors').first().textContent(), '!');

  await form.evaluate((el) => {
    el.config = {
      ...el.config,
      jsonformsExtended: { ...el.config.jsonformsExtended, showValidationIndicatorCount: true },
    };
    el.locale = 'bg';
  });
  const count = marker(form, '1 грешка в този раздел');
  await count.first().waitFor();
  assert.equal(await count.count(), 2);
  assert.equal(await count.first().textContent(), '1');
  assert.equal(await count.first().getAttribute('title'), '1 грешка в този раздел');
  await marker(form, 'Разделът съдържа данни').waitFor();

  await form.evaluate((el) => {
    el.locale = 'en';
    el.validationMode = 'ValidateAndHide';
    el.additionalErrors = [
      {
        instancePath: '/emergencyContact/phone',
        schemaPath: '#/phone',
        keyword: 'host',
        params: {},
        message: 'Review this contact',
      },
    ];
  });
  const hostCount = marker(form, '1 error in this section');
  await hostCount.first().waitFor();
  assert.equal(await hostCount.count(), 2);
  await form.evaluate((el) => {
    el.validationMode = 'NoValidation';
  });
  await hostCount.first().waitFor();
  assert.equal(await hostCount.count(), 2);
  await form.evaluate((el) => {
    el.additionalErrors = [];
  });
  await hostCount.first().waitFor({ state: 'hidden' });
  await unmount(form);
}

async function checkTabs(page, tag) {
  const form = await mount(page, tag, true);
  const inactive = form.getByRole('tab', { name: /^Composite cells/ });
  await inactive.getByRole('img', { name: 'This section contains errors' }).waitFor();
  assert.equal(await inactive.getAttribute('aria-selected'), 'false');
  const compliance = form.getByRole('tab', { name: 'Compliance', exact: true });
  assert.equal(await compliance.getByRole('img').count(), 0);
  await compliance.click();
  await form.getByText('Certifications', { exact: true }).first().waitFor();
  assert.equal(
    await form.locator('.jsonforms-detail-toolbar-actions [data-container-validation]').count(),
    0,
  );

  await form.evaluate((el) => {
    el.data = { ...el.data, certifications: [] };
  });
  const ownError = form.locator('.jsonforms-container-own-errors');
  await ownError.waitFor();
  assert.ok((await ownError.textContent()).trim().length);
  assert.equal(await compliance.getByRole('img').count(), 0);
  await unmount(form);
}

export async function testContainerValidation(page, tag) {
  await checkStepper(page, tag);
  await checkTabs(page, tag);
  if (tag === 'jsonforms-vue-vuetify') {
    for (const tabs of [false, true]) {
      const form = await mount(page, tag, tabs, true);
      await marker(form, 'This section contains errors').first().waitFor();
      assert.equal(await marker(form, 'This section contains errors').count(), tabs ? 3 : 4);
      await unmount(form);
    }
  }
}

export async function testValidatorLocalization(page, tag) {
  const original = { email: 'invalid', code: 'X' };
  const form = await mountTemplateForm(page, tag, {
    locale: 'en',
    schema: {
      type: 'object',
      required: ['city'],
      properties: {
        email: { type: 'string', format: 'email' },
        code: { type: 'string', minLength: 3, errorMessage: { minLength: 'Code is too short' } },
        city: { type: 'string' },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: ['email', 'code', 'city'].map((key) => ({
        type: 'Control',
        scope: `#/properties/${key}`,
      })),
    },
    translations: {
      bg: { 'error.errorMessage.Code is too short': 'Въведете поне {limit} знака.' },
    },
    data: original,
  });
  const email = form.getByRole('textbox', { name: 'Email' });
  await form.getByText(/must match format/).waitFor();
  await form.getByText('Code is too short', { exact: true }).waitFor();
  await email.focus();

  await form.evaluate((el) => {
    el.locale = 'bg-BG';
  });
  await form.getByText('трябва да съответства на формата "email"', { exact: true }).waitFor();
  await form.getByText('Въведете поне 3 знака.', { exact: true }).waitFor();
  await form.getByText('полето е задължително', { exact: true }).waitFor();
  assert.equal(await email.inputValue(), original.email);
  assert.ok(await email.evaluate((input) => input.getRootNode().activeElement === input));
  assert.deepEqual(await form.evaluate((el) => el.latestData), original);

  await form.evaluate((el) => {
    el.locale = 'en';
  });
  await form.getByText(/must match format/).waitFor();
  await form.getByText('Code is too short', { exact: true }).waitFor();
  assert.deepEqual(
    (
      await form.evaluate((el) =>
        el.latestErrors.map(({ instancePath, keyword }) => [instancePath, keyword]),
      )
    ).sort(),
    [
      ['', 'required'],
      ['/code', 'minLength'],
      ['/email', 'format'],
    ].sort(),
  );
  await unmount(form);
}
