# Changesets

Run `pnpm changeset` for public package changes. The public packages
release as one fixed group. Private demos and their shared package are
excluded. After a changeset reaches `master`, GitHub Actions opens or
updates the release pull request. Merging that pull request publishes the
versioned packages using the repository's npm configuration.

## Validate a release locally

- Run `pnpm test:release` to check the release configuration and spec version.
- Run `pnpm release:pack` to build the libraries and produce the public npm tarballs.
- Run `pnpm test:consumer` to check packed TypeScript declarations and build ESM and CommonJS browser consumers, including the shadcn-vue UI alias. The publish workflow runs the declaration check with `--types-only`.
- Run `pnpm test:packed` with Playwright Chromium installed to exercise the Web Components from those tarballs.

The packing and consumer scripts use a temporary artifact directory by default.
Set `JSONFORMS_PACKED_ARTIFACTS` to use a different directory for both steps.

For a focused rerun, use `node scripts/pack-release.mjs` to pack the current
build outputs. A package's `build-only` command regenerates its bundles and
styles. If a published declaration is missing, run the declaration step from
that package's `build` script before packing. Run `pnpm test:consumer --types-only`
to check downstream TypeScript resolution. For Chromium, `pnpm test:packed
--tuples-only` checks tuple editing and dialog focus, and `pnpm test:packed
--spec-1.3-only` checks sliders, signature capture, and embedded JSON.
Use `pnpm test:packed --family=shadcn` to rerun the complete suite for one
renderer after investigating a failure. The other family names are `antdv`
and `vuetify`.
