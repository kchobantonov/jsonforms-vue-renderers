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
build outputs, including generated declarations. Run `pnpm test:consumer
--types-only` to check downstream TypeScript resolution, or `pnpm test:packed
--tuples-only` to exercise packed tuple editing and dialog focus in Chromium.
