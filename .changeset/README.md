# Changesets

Run `pnpm changeset` for public package changes. The nine public packages release
as one fixed group. GitHub Actions opens the release pull request and publishes
the versioned packages when that pull request merges. Private demos and their
shared package are excluded.

Use `pnpm test:release` to verify the release configuration and `pnpm release:pack`
to build and inspect the public npm tarballs locally. Publishing uses the
repository's npm configuration and credentials.
