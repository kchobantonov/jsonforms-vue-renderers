import { access, constants, cp, mkdir, rm } from 'node:fs/promises';

const output = new URL('./dist/', import.meta.url);
const demos = [
  ['antdv', new URL('./dist/', import.meta.resolve('jsonforms-vue-antdv-demo/package.json'))],
  ['shadcn', new URL('./dist/', import.meta.resolve('jsonforms-vue-shadcn-demo/package.json'))],
  ['vuetify', new URL('./dist/', import.meta.resolve('jsonforms-vue-vuetify-demo/package.json'))],
];

for (const [name, source] of demos) {
  try {
    await access(new URL('index.html', source));
  } catch (cause) {
    throw new Error(`The ${name} demo is missing its build. Run pnpm build:pages from the root.`, {
      cause,
    });
  }
}

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(new URL('./index.html', import.meta.url), new URL('index.html', output));
for (const [name, source] of demos) {
  await cp(source, new URL(`${name}/`, output), {
    recursive: true,
    mode: constants.COPYFILE_FICLONE,
  });
}
