# Development checks

Use the Node and pnpm versions from the [workspace setup](../README.md#get-started).
The commands below run from the workspace root.

## Builds and tests

| Command                                                       | Purpose                                                                                                         |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `pnpm build:libs`                                             | Build workspace libraries and Web Components.                                                                   |
| `pnpm build:antdv`, `pnpm build:shadcn`, `pnpm build:vuetify` | Build one demo and its workspace dependencies.                                                                  |
| `pnpm watch:antdv:libs`                                       | Watch the Ant Design Vue renderer packages and Web Component. Use `shadcn` or `vuetify` for the other families. |
| `pnpm exec vp test run <test-file>`                           | Run an affected package test file.                                                                              |
| `pnpm test`                                                   | Run the workspace package tests.                                                                                |
| `pnpm build`                                                  | Build the workspace, including the demos and Pages selector.                                                    |
| `pnpm test:demos`                                             | Exercise the built demos in direct Vue and Web Component modes.                                                 |
| `pnpm test:standalone`                                        | Exercise the built Web Components in Chromium.                                                                  |

Use `pnpm example:<family>:dev` to start a demo or `pnpm wc:<family>:dev`
to start its Web Component dev server. Both script families provide `build`
and `preview` variants.

For a renderer change, build the affected packages and run the matching
browser checks. `pnpm test:standalone --templates-only` checks template rendering
and diagnostics. `pnpm test:demos --templates-only` checks the published example
in both host modes. The `--tables-only` option scopes either command to tables
and row details. `pnpm test:demos --job-theme-only` checks theme toggling and
switching renderers in the Job Application demo. Use `--slider-only` with
either browser command to check numeric sliders, `--schema-resources-only`
to check nested schema references, `--choice-cards-only` to check choice cards,
or `--categorization-only` to check category navigation. The standalone
`--mixed-type-only` check covers the mixed-type selector and pending drafts.
Demo-specific selectors such as `--registry-editor-only` and
`--demo-host-switch-only` select the demo suite on their own. For a selector
shared by both surfaces, use `--demos` to exercise the demo instead of the
standalone Web Component. A focused invocation without a matching suite fails
before starting Chromium.

## Formatting, lint, and types

| Command                                | Purpose                                         |
| -------------------------------------- | ----------------------------------------------- |
| `pnpm check-format`                    | Check formatting throughout the workspace.      |
| `pnpm exec vp fmt <file-or-directory>` | Format the changed files.                       |
| `pnpm lint`                            | Lint packages, apps, and scripts.               |
| `pnpm type-check`                      | Check TypeScript and Vue SFC types.             |
| `pnpm check`                           | Run formatting, lint, and type checks together. |

Use `pnpm fallow:audit --base <ref>` to review findings introduced by a change.
The CI Fallow job compares a pull request against its base revision in a
checkout without generated coverage. For a workspace-wide check, run
`pnpm fallow --fail-on-issues`. Local runs automatically use
`coverage/coverage-final.json` when present, so use current coverage when
checking complexity against test coverage.
`pnpm fallow:report` writes the workspace report to `.fallow/report.json`.

## Coverage

Install Playwright Chromium with `pnpm exec playwright install chromium`.
For combined coverage, build the demos and Web Components with `pnpm build`,
then run `pnpm test:coverage` and `pnpm test:coverage:browser`. Package coverage
is written under `coverage/`. The merge in `coverage/combined/` adds Chromium
line hits and keeps package coverage for branches and functions. CI uploads the
coverage reports as an artifact.

See the [release guide](../.changeset/README.md) for packed consumer and
Web Component checks.
