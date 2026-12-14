# Vue Pages shell

The landing page links to the Ant Design Vue, Shadcn Vue, and Vuetify demos.
Each demo has its own directory and keeps its example links and Web Component mode.

From the workspace root, run `pnpm pages:preview` to build and serve the combined
site. Run `pnpm build:pages` to produce the static site in
`apps/jsonforms-vue-pages-shell/dist/`.

CI builds the shell with the workspace and publishes this directory to GitHub
Pages after checks pass on `master`. Set the repository's publishing source to
**GitHub Actions** under **Settings → Pages**.
