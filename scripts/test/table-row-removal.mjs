const selectedRowsDelete = (collection) =>
  collection.getByRole('button', { name: 'Delete selected rows', exact: true });

export const isVuetifyTable = (tag) => tag === 'jsonforms-vue-vuetify';

export function tableRowDelete(collection, row, tag) {
  return isVuetifyTable(tag)
    ? selectedRowsDelete(collection)
    : row.getByRole('button', { name: /^(Remove item|Delete)/i });
}

export async function selectTableRow(row, tag, checked = true) {
  if (isVuetifyTable(tag)) {
    await row.getByRole('checkbox', { name: /^Select row / }).setChecked(checked);
  }
}
