const NUMBER_FORMAT = new Intl.NumberFormat('en-US');

/** Format an ETB amount: "ETB 14,500,000" */
export function formatETB(amount: number): string {
  return `ETB ${NUMBER_FORMAT.format(Math.round(amount))}`;
}

const RATE_FORMAT = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format price per m² with two decimals (FR-021): "ETB 63,000.00 / m²" */
export function formatPricePerSqm(pricePerSqm: number): string {
  return `ETB ${RATE_FORMAT.format(pricePerSqm)} / m²`;
}
