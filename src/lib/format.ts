const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

const longDate = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const shortDate = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

export function formatLong(iso: string): string {
  return longDate.format(parseISO(iso));
}

export function formatAxisDate(iso: string, withYear: boolean): string {
  const date = parseISO(iso);
  return withYear ? longDate.format(date) : shortDate.format(date);
}

export function formatMonthLabel(iso: string, withYear: boolean): string {
  const [year, month] = iso.split("-").map(Number);
  const name = MONTHS[month - 1] ?? "";
  if (!withYear) return name;
  return `${name} ’${String(year).slice(2)}`;
}

export function formatSpan(start: string, end: string): string {
  if (start === end) return formatLong(start);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  if (sameYear) return `${shortDate.format(parseISO(start))} – ${formatLong(end)}`;
  return `${formatLong(start)} – ${formatLong(end)}`;
}

export function formatCount(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(
    Math.round(value),
  );
}

export function formatMoney(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const sign = value < 0 ? "−" : "";
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    const digits = abs >= 10_000_000 ? 1 : 2;
    return `${sign}$${(abs / 1_000_000).toFixed(digits)}M`;
  }
  if (abs >= 10_000) {
    const digits = abs >= 100_000 ? 0 : 1;
    return `${sign}$${(abs / 1_000).toFixed(digits)}k`;
  }
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(2)}k`;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPct(rate: number, digits = 1): string {
  if (!Number.isFinite(rate)) return "—";
  const rounded = Number((rate * 100).toFixed(digits));
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded.toFixed(digits)}%`;
}

export function formatRate(rate: number, digits = 1): string {
  if (!Number.isFinite(rate)) return "—";
  return `${(rate * 100).toFixed(digits)}%`;
}

export function formatPp(delta: number, digits = 1): string {
  if (!Number.isFinite(delta)) return "—";
  const rounded = Number((delta * 100).toFixed(digits));
  const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "";
  return `${sign}${Math.abs(rounded).toFixed(digits)} pp`;
}
