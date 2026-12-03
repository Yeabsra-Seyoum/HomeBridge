const numberFormat = new Intl.NumberFormat('en-US');

export function formatHomes(count: number) {
  return `${numberFormat.format(count)} verified home${count === 1 ? '' : 's'}`;
}

export function formatPrice(amount: number, currency = 'ETB') {
  return `${currency} ${numberFormat.format(Math.round(amount))}`;
}

// "Studio", "2 beds", "2–3 beds", "Studio, 2 or 4+ beds".
export function formatBedrooms(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return '';
  const label = (value: number) =>
    value === 0 ? 'Studio' : value >= 4 ? '4+' : String(value);
  if (sorted.length === 1)
    return sorted[0] === 0 ? 'Studio' : `${label(sorted[0])} beds`;
  const contiguous = sorted.every(
    (value, index) => index === 0 || value === sorted[index - 1] + 1,
  );
  if (contiguous && sorted[0] > 0)
    return `${label(sorted[0])}–${label(sorted.at(-1)!)} beds`;
  const labels = sorted.map(label);
  return `${labels.slice(0, -1).join(', ')} or ${labels.at(-1)} beds`;
}
