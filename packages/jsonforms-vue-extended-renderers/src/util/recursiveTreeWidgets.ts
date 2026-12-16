import type { Component, InjectionKey } from 'vue';
import type { RecursiveNode } from '@chobantonov/jsonforms-vue-renderer-common';

export interface RecursiveTreeItem {
  key: string;
  title: string;
  node: RecursiveNode;
  children?: RecursiveTreeItem[];
}

export interface RecursiveTreeViewProps {
  items: RecursiveTreeItem[];
  selectedKey: string;
}

export interface RecursiveTreeWidgets {
  tree?: Component;
  removeDialog?: Component;
  button: Component;
  buttonProps: Record<'action' | 'link' | 'danger' | 'submit', Record<string, unknown>>;
  input: Component;
  inputProps?: Record<string, unknown>;
  inputModel?: 'modelValue' | 'value';
}

export const recursiveTreeWidgets: InjectionKey<RecursiveTreeWidgets | undefined> =
  Symbol('Recursive tree widgets');

export function recursiveTreeKey(node: RecursiveNode) {
  return `node:${node.path}`;
}

export function recursiveTreeItems(nodes: RecursiveNode[]) {
  const byKey = new Map<string, RecursiveTreeItem>();
  const roots: RecursiveTreeItem[] = [];
  for (const node of nodes) {
    const key = recursiveTreeKey(node);
    const item = { key, title: node.label, node };
    byKey.set(key, item);
    const parent = node.parent && byKey.get(recursiveTreeKey(node.parent));
    if (parent) (parent.children ??= []).push(item);
    else roots.push(item);
  }
  return { byKey, roots };
}
