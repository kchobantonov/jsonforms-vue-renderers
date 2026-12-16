import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import ts from 'typescript';
import { publicPackages, readJson } from './release-policy.mjs';

const workspace = fileURLToPath(new URL('../', import.meta.url));
const archiveDir = resolve(
  process.env.JSONFORMS_PACKED_ARTIFACTS ?? join(tmpdir(), 'jsonforms-vue-release-packs'),
);
const consumer = realpathSync(mkdtempSync(join(tmpdir(), 'jsonforms-vue-consumer-')));
const modules = join(consumer, 'node_modules');
const packages = publicPackages();
const packed = new Map(
  packages.map(({ manifest }) => [manifest.name, join(modules, manifest.name)]),
);
const headlessRendererPackage = '@chobantonov/jsonforms-vue-renderer-common';
const typesOnly = process.argv.includes('--types-only');

function write(name, content) {
  writeFileSync(join(consumer, name), content);
}

function installArchive({ directory, manifest }) {
  const target = packed.get(manifest.name);
  const archive = join(
    archiveDir,
    `${manifest.name.slice(1).replace('/', '-')}-${manifest.version}.tgz`,
  );
  mkdirSync(target, { recursive: true });
  extractArchive(archive, target);
  const published = readJson(join(target, 'package.json'));
  for (const name of Object.keys({ ...published.dependencies, ...published.peerDependencies })) {
    if (!packed.has(name)) linkDependency(name, directory);
  }
  return { directory: target, manifest: published };
}

function rendererStylesheets({ manifest }) {
  const styles = Object.keys(manifest.exports ?? {}).filter((key) => key.endsWith('.css'));
  if (manifest.name !== headlessRendererPackage) {
    assert.ok(styles.length, `${manifest.name} is missing a public stylesheet`);
  }
  return styles.map((key) => manifest.name + key.slice(1));
}

function extractArchive(archive, target) {
  const args = ['-xf', archive, '-C', target, '--strip-components', '1'];
  if (!typesOnly) {
    execFileSync('tar', ['--exclude=*.map', ...args]);
    return;
  }
  // TypeScript only needs the package metadata and the sources its declarations reference.
  const entries = execFileSync('tar', ['-tf', archive], { encoding: 'utf8' })
    .split('\n')
    .filter((entry) => /\.(?:[cm]?tsx?|json)$/.test(entry));
  write('archive-entries.txt', entries.join('\n') + '\n');
  execFileSync('tar', [...args, '-T', join(consumer, 'archive-entries.txt')]);
}

function linkDependency(name, importer) {
  const target = join(modules, name);
  if (existsSync(target)) return;
  const packageDir = join(importer, 'node_modules', name);
  assert.ok(existsSync(packageDir), `${name} is missing beside ${importer}`);
  mkdirSync(dirname(target), { recursive: true });
  symlinkSync(realpathSync(packageDir), target, 'dir');
}

function writeDeclarationFixture() {
  const anchors = new Map([
    ['antdv-renderers', 'antdvRenderers'],
    ['antdv-extended-renderers', 'advancedAntdvRenderers'],
    ['shadcn-renderers', 'shadcnRenderers'],
    ['shadcn-extended-renderers', 'advancedShadcnRenderers'],
    ['vuetify-extended-renderers', 'vuetifyRenderersWithExtensions'],
  ]);
  const assertTypes = [
    "import type { JsonFormsRendererRegistryEntry } from '@jsonforms/core';",
    "import { createMixedRenderInfos, LabelInterpolationContextKey } from '@chobantonov/jsonforms-vue-extended-renderers';",
    "import { createTranslator } from '@chobantonov/jsonforms-vue-extended-renderers/i18n';",
    "import { JSON_FORMS_ANTDV_TAG } from '@chobantonov/jsonforms-vue-antdv-webcomponent';",
    "import { JSON_FORMS_SHADCN_TAG } from '@chobantonov/jsonforms-vue-shadcn-webcomponent';",
    "import * as standaloneVuetify from '@chobantonov/jsonforms-vue-vuetify-webcomponent';",
    "import { registerJsonFormsAntdv } from '@chobantonov/jsonforms-vue-antdv-webcomponent/define';",
    "import { registerJsonFormsShadcn } from '@chobantonov/jsonforms-vue-shadcn-webcomponent/define';",
    "import { registerJsonFormsVuetify } from '@chobantonov/jsonforms-vue-vuetify-webcomponent/define';",
    "import type { JsonFormsValidityEvent as AntdvValidity } from '@chobantonov/jsonforms-vue-antdv-webcomponent/define';",
    "import type { JsonFormsValidityEvent as ShadcnValidity } from '@chobantonov/jsonforms-vue-shadcn-webcomponent';",
    "import type { JsonFormsValidityEvent as VuetifyValidity } from '@chobantonov/jsonforms-vue-vuetify-webcomponent/define';",
    'type IsAny<T> = 0 extends (1 & T) ? true : false;',
    'type MustBeFalse<T extends false> = T;',
    'type SharedApi = MustBeFalse<IsAny<typeof createMixedRenderInfos>>;',
    'type InterpolationApi = MustBeFalse<IsAny<typeof LabelInterpolationContextKey>>;',
    'type TranslationApi = MustBeFalse<IsAny<typeof createTranslator>>;',
    'type VuetifyApi = MustBeFalse<IsAny<typeof standaloneVuetify>>;',
    'type ManualAntdv = MustBeFalse<IsAny<typeof registerJsonFormsAntdv>>;',
    'type ManualShadcn = MustBeFalse<IsAny<typeof registerJsonFormsShadcn>>;',
    'type ManualVuetify = MustBeFalse<IsAny<typeof registerJsonFormsVuetify>>;',
    'type ValidityFields = MustBeFalse<IsAny<(AntdvValidity | ShadcnValidity | VuetifyValidity)["pending"]>>;',
    "registerJsonFormsAntdv('manual-antd', { defaults: { readonly: true } });",
    "registerJsonFormsShadcn('manual-shadcn', { defaults: { locale: 'bg' } });",
    "registerJsonFormsVuetify('manual-vuetify', { defaults: { data: { name: 'Ada' } } });",
    "const tags: ['jsonforms-vue-antdv', 'jsonforms-vue-shadcn'] = [JSON_FORMS_ANTDV_TAG, JSON_FORMS_SHADCN_TAG];",
  ];
  for (const [family, name] of anchors) {
    assertTypes.push(`import { ${name} } from '@chobantonov/jsonforms-vue-${family}';`);
    assertTypes.push(`type ${name}Type = MustBeFalse<IsAny<typeof ${name}>>;`);
    assertTypes.push(`${name} satisfies JsonFormsRendererRegistryEntry[];`);
  }
  const entry = join(consumer, 'declarations.ts');
  write('declarations.ts', assertTypes.join('\n'));
  return entry;
}

function installedDeclarations(entry, options) {
  return [...packed].flatMap(([name, directory]) => {
    const resolved = ts.resolveModuleName(name, entry, options, ts.sys).resolvedModule
      ?.resolvedFileName;
    assert.ok(
      resolved?.startsWith(directory + '/') && resolved.endsWith('.d.ts'),
      `${name}: got ${resolved}`,
    );
    return readdirSync(dirname(resolved), { recursive: true, withFileTypes: true })
      .filter((file) => file.isFile() && /\.d\.[cm]?ts$/.test(file.name))
      .map((file) => join(file.parentPath, file.name));
  });
}

function verifyDeclarations() {
  const entry = writeDeclarationFixture();
  const options = {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
    strict: true,
    noEmit: true,
    types: [],
  };
  const program = ts.createProgram([entry, ...installedDeclarations(entry, options)], options);
  const ownedDirectories = [...packed.values()].map((path) => path + '/');
  // Check the shipped declarations even when the consumer imports no symbol from a module.
  const errors = ts
    .getPreEmitDiagnostics(program)
    .filter(
      ({ file }) =>
        !file ||
        file.fileName === entry ||
        ownedDirectories.some((path) => file.fileName.startsWith(path)),
    );
  assert.equal(
    errors.length,
    0,
    ts.formatDiagnosticsWithColorAndContext(errors, {
      getCanonicalFileName: (file) => file,
      getCurrentDirectory: () => consumer,
      getNewLine: () => '\n',
    }),
  );
}

const namesForViews = [
  'antdv-renderers',
  'antdv-extended-renderers',
  'shadcn-renderers',
  'shadcn-extended-renderers',
  'vuetify-extended-renderers',
].map((suffix) => `@chobantonov/jsonforms-vue-${suffix}`);

function writeConsumer(mode, stylesheetImports) {
  const requireEntry = mode === 'cjs';
  const source = `consumer.${mode === 'esm' ? 'mjs' : 'cjs'}`;
  const imports = [
    'vue',
    '@jsonforms/vue',
    'vuetify',
    '@jsonforms/vue-vuetify',
    '@chobantonov/jsonforms-vue-extended-renderers',
    ...namesForViews,
    '@chobantonov/jsonforms-vue-extended-renderers/i18n',
    'monaco-editor',
    'monaco-editor/esm/vs/editor/editor.worker?worker',
  ].map((name, index) =>
    requireEntry
      ? `const module${index} = require('${name}');`
      : `import * as module${index} from '${name}';`,
  );
  write(
    `${mode}.html`,
    `<!doctype html><div id="app"></div><div id="host-monaco" style="width: 240px; height: 80px"></div><script type="module" src="/${source}"></script>`,
  );
  write(
    source,
    `
${imports.join('\n')}
${stylesheetImports.map((file) => (requireEntry ? `require('${file}');` : `import '${file}';`)).join('\n')}
const { createApp, defineAsyncComponent, h, markRaw, ref } = module0;
const { JsonForms } = module1;
const { createVuetify } = module2;
const { extendedVuetifyRenderers, mixedRendererEntry, stringMaskControlRendererEntry } = module3;
const { createAjv, createMixedRenderInfos, withConditionalFields } = module4;
if (typeof createMixedRenderInfos !== 'function') throw new Error('Missing shared renderer helper');
const translate = module10.createTranslator('en', { en: { minimum: 'Minimum {limit}' } });
if (translate('minimum', undefined, { error: { params: { limit: 0 } } }) !== 'Minimum 0') {
  throw new Error('The shared translation entry did not resolve the validation parameter');
}
const vuetifyRenderers = module9.vuetifyRenderersWithExtensions;
const inherited = vuetifyRenderers.filter((entry) => extendedVuetifyRenderers.includes(entry));
const expected = extendedVuetifyRenderers.filter(
  (entry) => entry !== mixedRendererEntry && entry !== stringMaskControlRendererEntry,
);
if (inherited.length !== expected.length || inherited.some((entry, index) => entry !== expected[index])) {
  throw new Error('The Vuetify registry must preserve upstream order with local mixed and masked string rendering');
}
const families = [
  ['antdv', [...module5.antdvRenderers, ...module6.advancedAntdvRenderers], module5.antdvCells],
  ['shadcn', [...module7.shadcnRenderers, ...module8.advancedShadcnRenderers], module7.shadcnCells],
  ['vuetify', vuetifyRenderers, module9.vuetifyExtendedCells],
];
const custom = {
  tester: (ui) => ui.type === 'CustomNotice' ? 10 : -1,
  renderer: { render: () => h('em', { class: 'custom-notice' }, 'A registered element') },
};
const schema = {
  type: ['object', 'null'],
  properties: { name: { type: 'string' } },
  if: { properties: { name: { const: 'Before' } }, required: ['name'] },
  then: { required: ['name'] },
};
const ajv = createAjv();
ajv.addSchema({ const: 'host resource' }, '/');
const hostResource = ajv.getSchema('/');
const mode = ${JSON.stringify(mode)};
const schemaFor = (name) => ({ ...schema, $id: 'https://example.invalid/shared-form', $defs: { name: { const: name } } });
const uischema = {
  type: 'VerticalLayout',
  elements: [
    { type: 'Control', scope: '#/properties/name' },
    { type: 'Label', text: 'Current: **{name}**', options: {
      markup: 'markdown', interpolate: true, textParamSpans: true, textParams: { name: '{data.name}' },
    } },
    {
      type: 'TemplateLayout',
      lang: 'vue',
      template: '<section><p :data-compiled-name="data.name">{{ data.name }}</p><slot name="constructor" /></section>',
      elements: [{ type: 'Label', name: 'constructor', text: 'Vue literal child' }],
    },
    {
      type: 'TemplateLayout',
      lang: 'ractive',
      template: '<section><p data-ractive-name>{{data.name}}</p>{{> "__proto__"}}</section>',
      elements: [{ type: 'Label', name: '__proto__', text: 'Ractive literal child' }],
    },
    { type: 'CustomNotice', options: { part: 'host-slot' } },
    { type: 'Label', text: 'Schema-scoped match', rule: {
      effect: 'SHOW', condition: { scope: '#/properties/name', schema: { $ref: '/#/$defs/name' } },
    } },
  ],
};
const config = { jsonformsExtended: { conditionalFields: true, dynamicValues: { enabled: true }, security: { allowScriptEvaluation: true } } };
const vuetify = createVuetify();
const VuetifyCode = defineAsyncComponent(module9.VMonacoEditor);
module11.editor.defineTheme('host-sentinel', { base: 'vs', inherit: true, rules: [], colors: { 'editor.background': '#123456' } });
const HostWorker = typeof module12 === 'function' ? module12 : module12.default;
const hostWorker = () => new HostWorker();
window.MonacoEnvironment = { getWorker: hostWorker };
window.hostWorkerPreserved = () => window.MonacoEnvironment.getWorker === hostWorker;
module11.editor.create(document.querySelector('#host-monaco'), { theme: 'host-sentinel', language: 'plaintext', value: 'Host-owned editor' });
createApp({
  setup() {
    const dark = ref(false);
    const state = families.map(() => ref({ name: 'Before' }));
    const schemas = families.map(([family]) => ref(schemaFor(mode + '-' + family)));
    const registries = families.map(([, renderers]) => markRaw(withConditionalFields([...renderers, custom])));
    window.hostRuleResourcePreserved = () => ajv.getSchema('/') === hostResource;
    return () => [...families.map(([family, , cells], index) => h('section', { id: family }, [
      h(JsonForms, {
        schema: schemas[index].value, ajv, uischema, config, data: state[index].value, renderers: registries[index], cells: markRaw(cells),
        onChange: ({ data }) => { state[index].value = data; },
      }),
      h('button', { onClick: () => { schemas[index].value = schemaFor('Replacement'); } }, 'Replace schema'),
      h('output', state[index].value.name),
    ])), h('section', { id: 'embedded-palettes', style: { colorScheme: dark.value ? 'dark' : 'light' } }, [
      h('button', { onClick: () => { dark.value = !dark.value; vuetify.theme.change(dark.value ? 'dark' : 'light'); } }, 'Toggle embedded palette'),
      h(module4.MonacoEditor, { modelValue: 'Shared editor', language: 'plaintext', rows: 3 }),
      h(VuetifyCode, { modelValue: 'Vuetify editor', language: 'plaintext', label: 'Vuetify editor', rows: 3 }),
    ])];
  },
}).use(vuetify).mount('#app');
`,
  );
}

async function verifyBrowser(renderers, stylesheetImports) {
  const ui = join(consumer, 'ui');
  cpSync(join(workspace, 'apps/jsonforms-vue-shadcn-demo/src/components/ui'), ui, {
    recursive: true,
  });
  const web = packages.find(({ manifest }) => manifest.name.endsWith('vuetify-webcomponent'));
  linkDependency('vite-plugin-node-polyfills', web.directory);
  const requireFromWeb = createRequire(join(web.directory, 'package.json'));
  const { nodePolyfills } = await import(requireFromWeb.resolve('vite-plugin-node-polyfills'));
  const browser = await chromium.launch();
  try {
    for (const mode of ['esm', 'cjs']) {
      writeConsumer(mode, stylesheetImports);
      const entry = mode === 'esm' ? 'module' : 'main';
      const paths = renderers.map(({ directory, manifest }) => join(directory, manifest[entry]));
      await verifyBrowserMode(mode, paths, ui, nodePolyfills, browser);
      rmSync(join(consumer, `dist-${mode}`), { force: true, recursive: true });
    }
  } finally {
    await browser.close();
  }
}

async function verifyBrowserMode(mode, expectedEntries, ui, nodePolyfills, browser) {
  let loaded = new Set();
  const config = {
    configFile: false,
    logLevel: 'error',
    root: consumer,
    base: './',
    plugins: [
      vue(),
      nodePolyfills({
        include: ['path', 'querystring'],
        globals: { global: true, process: true, Buffer: true },
      }),
      {
        name: 'verify-packed-entries',
        generateBundle() {
          loaded = new Set(this.getModuleIds());
        },
      },
    ],
    resolve: { alias: { '@jsonforms-vue-shadcn-ui': ui }, dedupe: ['vue', 'monaco-editor'] },
    build: {
      outDir: `dist-${mode}`,
      commonjsOptions: { include: [/node_modules/, /consumer\.cjs$/] },
      rollupOptions: { input: join(consumer, `${mode}.html`) },
    },
  };
  await build(config);
  assert.deepEqual(
    expectedEntries.filter((entry) => loaded.has(entry)),
    expectedEntries,
    `Expected packed ${mode} entry files`,
  );
  const { httpServer, resolvedUrls } = await preview({
    ...config,
    preview: { host: '127.0.0.1', port: 0 },
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.goto(new URL(`${mode}.html`, resolvedUrls.local[0]).href);
    for (const family of ['antdv', 'shadcn', 'vuetify']) {
      const form = page.locator(`#${family}`);
      const field = form.getByRole('textbox');
      assert.equal(await field.inputValue({ timeout: 10000 }), 'Before');
      const scoped = form.getByText('Schema-scoped match', { exact: true });
      assert.equal(await scoped.count(), 0);
      await field.fill(`${mode}-${family}`);
      await field.press('Tab');
      await form.locator('output').getByText(`${mode}-${family}`, { exact: true }).waitFor();
      await form
        .locator('strong [data-text-param="name"]')
        .getByText(`${mode}-${family}`, { exact: true })
        .waitFor();
      await form
        .locator(`[data-compiled-name="${mode}-${family}"]`)
        .getByText(`${mode}-${family}`, { exact: true })
        .waitFor();
      await form
        .locator('[data-ractive-name]')
        .getByText(`${mode}-${family}`, { exact: true })
        .waitFor();
      await form.getByText('Vue literal child', { exact: true }).waitFor();
      await form.getByText('Ractive literal child', { exact: true }).waitFor();
      await form.locator('[data-part="host-slot"] > .custom-notice').waitFor();
      assert.equal(await form.locator('.custom-notice[data-part]').count(), 0);
      await scoped.waitFor();
    }
    await page.locator('#antdv').getByRole('button', { name: 'Replace schema' }).click();
    const scopedMatch = (family) =>
      page.locator(`#${family}`).getByText('Schema-scoped match', { exact: true });
    await scopedMatch('antdv').waitFor({ state: 'hidden' });
    assert.equal(await scopedMatch('shadcn').isVisible(), true);
    assert.equal(await scopedMatch('vuetify').isVisible(), true);
    assert.ok(await page.evaluate(() => window.hostRuleResourcePreserved()));
    const embedded = page.locator('#embedded-palettes');
    await embedded.locator('.monaco-editor').nth(1).waitFor();
    await embedded.getByRole('textbox', { name: 'Code editor', exact: true }).waitFor();
    await embedded.getByRole('textbox', { name: 'Vuetify editor', exact: true }).waitFor();
    const hostBackground = page.locator('#host-monaco .monaco-editor-background').first();
    const hostColor = () => hostBackground.evaluate((el) => getComputedStyle(el).backgroundColor);
    assert.equal(await hostColor(), 'rgb(18, 52, 86)');
    await embedded.getByRole('button', { name: 'Toggle embedded palette' }).click();
    await page.waitForFunction(() => {
      const editors = [...document.querySelectorAll('#embedded-palettes .monaco-editor')];
      return (
        editors.length === 2 &&
        editors.every(
          (editor) => editor.style.getPropertyValue('--vscode-editor-background') === '#1e1e1e',
        )
      );
    });
    assert.equal(await hostColor(), 'rgb(18, 52, 86)');
    assert.ok(await page.evaluate(() => window.hostWorkerPreserved()));
    assert.deepEqual(errors, []);
  } catch (error) {
    if (errors.length) {
      throw new Error(`Packed ${mode.toUpperCase()} page errors\n${errors.join('\n')}`, {
        cause: error,
      });
    }
    throw error;
  } finally {
    await page.close();
    httpServer.close();
  }
  console.log(
    `Verified packed ${mode.toUpperCase()} editing, templates, scoped rules, isolated Monaco palettes, and stylesheet imports`,
  );
}

try {
  write('package.json', JSON.stringify({ private: true, type: 'module' }));
  const renderers = packages.map(installArchive).filter(({ manifest }) => manifest.main);
  const stylesheetImports = renderers.flatMap(rendererStylesheets);
  if (!process.argv.includes('--browser-only')) {
    verifyDeclarations();
    console.log('Verified downstream declarations for all public packages');
  }
  if (!typesOnly) await verifyBrowser(renderers, stylesheetImports);
} finally {
  rmSync(consumer, { force: true, recursive: true });
}
