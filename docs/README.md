# Documentation guide

This workspace uses `@chobantonov/jsonforms-extended-spec@1.3.0`. The
specification defines portable behavior and UI Schema options.
[Specification](https://github.com/kchobantonov/jsonforms-extended-spec/blob/v1.3.0/docs/spec.md)
[Implementation guide](https://github.com/kchobantonov/jsonforms-extended-spec/blob/v1.3.0/docs/implementation-guide.md)

## Use the Vue renderers

- Install the packages and configure registries, styles, validation, and Web Components. [Vue integration](vue-integration.md)
- Look up controls, tables, file handling, editor options, and renderer-specific behavior. [Renderer features](renderer-features.md)
- Compare supported controls, registry ranks, library options, and validator limits. [Runtime capabilities](runtime-capabilities.md)
- Configure sizing, Group regions, template slots, and conditional fields. [Layouts and templates](layouts-and-templates.md)
- Run the demos and share an embedded form file. [Demo examples](demo-examples.md)

## Maintain the workspace

- See how the renderer packages share behavior and keep UI components in their renderer family. [Shared renderer architecture](../packages/jsonforms-vue-renderer-common/README.md)
- Choose a build, test, or analysis command for the code you changed. [Development checks](linting-and-formatting.md)
- Validate and pack public npm packages. [Release guide](../.changeset/README.md)
- Check tested behavior and open gaps before making a conformance claim. [Verification backlog](../TODO.md)
