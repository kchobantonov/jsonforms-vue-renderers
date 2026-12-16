export function shiftHexColor(color: string, percent: number): string {
  const parsed = Number.parseInt(color.replace('#', ''), 16);
  if (Number.isNaN(parsed)) return color;
  const offset = Math.round((percent * 255) / 100);
  const channel = (shift: number) => {
    const value = ((parsed >> shift) & 0xff) + offset;
    return Math.min(255, Math.max(0, value)).toString(16).padStart(2, '0');
  };
  return `#${channel(16)}${channel(8)}${channel(0)}`.toUpperCase();
}
