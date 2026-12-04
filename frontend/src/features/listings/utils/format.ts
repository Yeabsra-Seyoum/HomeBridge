const NUMBER_FORMAT = new Intl.NumberFormat('en-US');

/** Format an ETB amount: "ETB 14,500,000" */
export function formatETB(amount: number): string {
  return `ETB ${NUMBER_FORMAT.format(Math.round(amount))}`;
}

/** Format price-per-m²: "ETB 63,000 / m²" */
export function formatPricePerSqm(price: number, sqm: number): string {
  return `${formatETB(price / sqm)} / m²`;
}
