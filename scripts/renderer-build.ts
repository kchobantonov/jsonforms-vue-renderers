export function rendererFileName(stem: string) {
  return (format: string) => {
    if (format === 'es') return `${stem}.esm.js`;
    if (format === 'cjs') return `${stem}.cjs`;
    return `${stem}.${format}.js`;
  };
}
