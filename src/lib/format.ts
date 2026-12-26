const priceFormats = new Map<string, Intl.NumberFormat>();

export function formatPrice(cents: number, currency: string): string {
  let format = priceFormats.get(currency);
  if (!format) {
    try {
      format = new Intl.NumberFormat("en-GB", { style: "currency", currency });
    } catch {
      return `${(cents / 100).toFixed(2)} ${currency}`;
    }
    priceFormats.set(currency, format);
  }
  return format.format(cents / 100);
}

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Sofia",
});

export function formatDateTime(date: Date): string {
  return dateTime.format(date);
}
