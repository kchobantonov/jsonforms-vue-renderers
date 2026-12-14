import {
  createDefaultValue,
  type ControlElement,
  type JsonSchema,
  type UISchemaElement,
} from '@jsonforms/core';
import { rendererProps, useDispatch, useJsonFormsControl } from '@jsonforms/vue';
import isEqual from 'lodash/isEqual';
import {
  computed,
  defineComponent,
  h,
  inject,
  provide,
  toRaw,
  type Component,
  type InjectionKey,
} from 'vue';
import RecursiveObjectPlaceholder from '../components/RecursiveObjectPlaceholder.vue';

type Location = { schema: JsonSchema; path: string; uischema: UISchemaElement };
type Boundary = {
  form: ReturnType<typeof useDispatch>;
  location: () => Location;
  parent?: Boundary;
};

const objectBoundary: InjectionKey<Boundary> = Symbol('recursive object boundary');

function repeatedObject(previous: Boundary | undefined, current: Boundary) {
  const { schema, path, uischema } = current.location();
  let nested = false;
  for (let entry = previous; entry && entry.form === current.form; entry = entry.parent) {
    const ancestor = entry.location();
    if (toRaw(ancestor.schema) !== toRaw(schema)) continue;
    if (ancestor.path !== path) nested = true;
    else if (isEqual(ancestor.uischema, uischema)) return 'cycle';
  }
  return nested ? 'nested' : undefined;
}

export function withRecursiveObject<T extends Component>(renderer: T): T {
  return defineComponent({
    name: 'RecursiveObjectBoundary',
    inheritAttrs: false,
    props: rendererProps<ControlElement>(),
    setup(props, { attrs }) {
      const { control, handleChange } = useJsonFormsControl(props);
      const parent = inject(objectBoundary, undefined);
      const boundary = { form: useDispatch(), location: () => control.value, parent };
      provide(objectBoundary, boundary);
      const repetition = computed(() => repeatedObject(parent, boundary));
      const disabled = computed(() => !control.value.enabled || control.value.readonly);

      function create() {
        const { visible, path, data, schema, rootSchema } = control.value;
        if (!visible || disabled.value || data !== undefined || repetition.value !== 'nested')
          return;
        handleChange(path, createDefaultValue(schema, rootSchema));
      }

      return () => {
        if (
          !repetition.value ||
          (repetition.value === 'nested' && control.value.data !== undefined)
        )
          return h(renderer, { ...attrs, ...props });
        const { visible, label, description, errors } = control.value;
        return visible
          ? h(RecursiveObjectPlaceholder, {
              ...attrs,
              label,
              description,
              errors,
              cycle: repetition.value === 'cycle',
              disabled: disabled.value,
              onCreate: create,
            })
          : null;
      };
    },
  }) as unknown as T;
}
