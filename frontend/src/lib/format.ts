const numberFormat = new Intl.NumberFormat('en-US');

// "ETB 1,420,000": every amount in full, with thousands separators.
export function formatMoney(amount: number, currency = 'ETB') {
  return `${currency} ${numberFormat.format(Math.round(amount))}`;
}

// A fixed time zone keeps the date the same on the server and in the browser.
const shortDateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Africa/Addis_Ababa',
});

// "5 Dec"
export function formatShortDate(isoDate: string) {
  return shortDateFormat.format(new Date(isoDate));
}
