import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };

const scenario = behavior.find(({ id }) => id === 'manual-custom-element-registration').input;

async function registerTags(page, defaultTag) {
  return page.evaluate(
    async ({ defaults, customTag, defaultTag }) => {
      const module = await import(new URL('./define.js', location.href));
      const definedOnImport = customElements.get(defaultTag) !== undefined;
      const register = Object.entries(module).find(([name]) =>
        name.startsWith('registerJsonForms'),
      )[1];
      const first = document.createElement(customTag);
      first.id = 'manual-first';
      first.data = { name: 'Before upgrade' };
      first.setAttribute('locale', 'en');
      const header = document.createElement('span');
      header.slot = 'form-header';
      header.textContent = 'Manual header';
      first.append(header);
      first.addEventListener('change', ({ detail: [change] }) => (first.latestData = change.data));
      document.body.append(first);

      const service = new URL('https://example.invalid/service');
      const action = () => 'callback';
      const options = {
        defaults: {
          ...defaults,
          schema: { type: 'object', properties: { name: { type: 'string' } } },
          uischema: { type: 'Control', scope: '#/properties/name', label: 'Name' },
          config: { nested: { flag: true } },
          uidata: { service, action },
        },
      };
      const primary = register(customTag, options);
      const otherTag = `${customTag}-secondary`;
      const secondary = register(otherTag, options);
      const repeat = register(customTag, { defaults: { ...defaults, locale: 'de' } });
      options.defaults.data.name = 'Mutation to original';
      options.defaults.config.nested.flag = false;

      const second = document.createElement(otherTag);
      second.id = 'manual-second';
      document.body.append(second);
      const secondDefaults = {
        name: second.data.name,
        flag: second.config.nested.flag,
        service: second.uidata.service === service,
        action: second.uidata.action === action,
      };
      second.data.name = 'Mutation to second instance';
      second.config.nested.flag = false;
      const third = document.createElement(otherTag);
      return {
        definedOnImport,
        defaultRegistered: customElements.get(defaultTag) !== undefined,
        distinct: primary !== secondary,
        firstDefinitionWins: repeat === primary,
        preUpgradeData: first.data,
        localeOverride: first.locale,
        secondDefaults,
        thirdDefaults: { name: third.data.name, flag: third.config.nested.flag },
      };
    },
    { ...scenario, defaultTag },
  );
}

export async function testManualElement(page, baseUrl, defaultTag) {
  await page.goto(`${baseUrl}manual`);
  const observed = await registerTags(page, defaultTag);
  assert.deepEqual(observed, {
    definedOnImport: false,
    defaultRegistered: false,
    distinct: true,
    firstDefinitionWins: true,
    preUpgradeData: { name: 'Before upgrade' },
    localeOverride: 'en',
    secondDefaults: { name: scenario.defaults.data.name, flag: true, service: true, action: true },
    thirdDefaults: { name: scenario.defaults.data.name, flag: true },
  });

  const first = page.locator(`${scenario.customTag}#manual-first`);
  const field = first.getByRole('textbox', { name: 'Name', exact: true });
  await field.waitFor();
  assert.equal(await field.inputValue(), 'Before upgrade');
  assert.equal(await field.isEditable(), false);
  await first.getByText('Manual header', { exact: true }).waitFor();
  assert.ok(await first.evaluate((el) => el.shadowRoot.querySelector('style')));

  await first.evaluate((el) => {
    el.data = null;
    el.readonly = false;
    el.config = { narrow: true };
    el.removeAttribute('locale');
  });
  assert.equal(await first.evaluate((el) => el.data), null);
  assert.equal(await first.evaluate((el) => el.readonly), false);
  assert.deepEqual(await first.evaluate((el) => el.config), { narrow: true });
  const element = await first.elementHandle();
  try {
    await page.waitForFunction((el) => el.locale === 'bg', element);
    await first.evaluate((el) => (el.data = undefined));
    assert.deepEqual(await first.evaluate((el) => el.data), scenario.defaults.data);
    await field.fill('Updated manual form');
    await field.press('Tab');
    await page.waitForFunction((el) => el.latestData?.name === 'Updated manual form', element);
    await first.evaluate((el) => (el.readonly = undefined));
    assert.equal(await first.evaluate((el) => el.readonly), true);
    assert.equal(await field.isEditable(), false);
  } finally {
    await element.dispose();
  }
}
