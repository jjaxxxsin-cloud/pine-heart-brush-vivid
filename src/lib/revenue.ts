import { formatAxisDate, formatLong, formatMonthLabel, formatSpan } from "./format.ts";

export const DATA_START = "2024-01-01";
export const DATA_END = "2026-11-30";

export const PLANS = ["Atlas", "Harbor", "Drift"] as const;
export const REGIONS = ["North America", "Europe", "Asia Pacific"] as const;

export type Plan = (typeof PLANS)[number];
export type Region = (typeof REGIONS)[number];
export type PresetId = "7D" | "30D" | "90D" | "YTD" | "12M" | "ALL";
export type Dimension = "plan" | "region";

export const PRESETS: { id: PresetId; label: string }[] = [
  { id: "7D", label: "7D" },
  { id: "30D", label: "30D" },
  { id: "90D", label: "90D" },
  { id: "YTD", label: "YTD" },
  { id: "12M", label: "12M" },
  { id: "ALL", label: "All" },
];

export const PLAN_DETAIL: Record<Plan, string> = {
  Atlas: "Enterprise",
  Harbor: "Mid-market",
  Drift: "Self-serve",
};

export type LedgerEvent = {
  date: string;
  label: string;
  plans: Plan[];
};

export const EVENTS: LedgerEvent[] = [
  { date: "2024-04-16", label: "Atlas list price raised 7.5%", plans: ["Atlas"] },
  {
    date: "2026-02-11",
    label: "Europe direct sales motion",
    plans: ["Atlas", "Harbor", "Drift"],
  },
  { date: "2026-03-08", label: "Harbor billing incident", plans: ["Harbor"] },
  { date: "2026-09-22", label: "Drift annual plans launched", plans: ["Drift"] },
];

type Slice = {
  plan: Plan;
  region: Region;
  revenue: number;
  newRevenue: number;
  expansion: number;
  churned: number;
  bookStart: number;
  bookEnd: number;
  customers: number;
};

type Day = { date: string; slices: Slice[] };

const ARPU_YEAR: Record<Plan, number> = {
  Atlas: 86400,
  Harbor: 18600,
  Drift: 2400,
};

const INITIAL_BOOK: Record<string, number> = {
  "Atlas|North America": 18200,
  "Atlas|Europe": 6400,
  "Atlas|Asia Pacific": 2750,
  "Harbor|North America": 9100,
  "Harbor|Europe": 3900,
  "Harbor|Asia Pacific": 1680,
  "Drift|North America": 3600,
  "Drift|Europe": 1420,
  "Drift|Asia Pacific": 780,
};

const BASE_ANNUAL = {
  Atlas: { neu: 0.18, exp: 0.07, chu: 0.09 },
  Harbor: { neu: 0.36, exp: 0.05, chu: 0.15 },
  Drift: { neu: 0.64, exp: 0.03, chu: 0.29 },
} as const;

function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function diffDays(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

function noise01(seed: number): number {
  let a = seed >>> 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function cents(n: number): number {
  return Math.round(n * 100) / 100;
}

function buildDates(start: string, end: string): string[] {
  const out: string[] = [];
  let cursor = start;
  while (cursor <= end) {
    out.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return out;
}

function buildLedger(): Day[] {
  const dates = buildDates(DATA_START, DATA_END);
  const state = new Map<string, { book: number; customers: number }>();
  for (const plan of PLANS) {
    for (const region of REGIONS) {
      const key = `${plan}|${region}`;
      const book = INITIAL_BOOK[key] ?? 0;
      const customers = book / (ARPU_YEAR[plan] / 365);
      state.set(key, { book, customers });
    }
  }

  const days: Day[] = [];
  dates.forEach((date, dayIndex) => {
    const month = Number(date.slice(5, 7));
    const [y, m, d] = date.split("-").map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const slices: Slice[] = [];
    let sliceIndex = 0;

    for (const plan of PLANS) {
      for (const region of REGIONS) {
        const key = `${plan}|${region}`;
        const current = state.get(key)!;
        const bookStart = current.book;
        const base = BASE_ANNUAL[plan];
        let neu = base.neu;
        let exp = base.exp;
        let chu = base.chu;

        if (month >= 10) neu *= 1.18;
        if (month === 7 || month === 8) neu *= 0.82;
        if (month === 1) neu *= 0.88;
        if (month === 1 || month === 6) exp *= 1.35;
        if (region === "Asia Pacific") neu *= 1.2;
        if (region === "North America" && plan === "Atlas") neu *= 0.9;

        if (region === "Europe" && date >= "2026-02-11" && date <= "2026-06-10") neu *= 1.9;
        else if (region === "Europe" && date > "2026-06-10") neu *= 1.14;

        if (plan === "Harbor" && date >= "2026-03-08" && date <= "2026-04-04") {
          chu *= 3.6;
          neu *= 0.5;
        }
        if (plan === "Drift" && date >= "2026-09-22" && date <= "2026-11-30") {
          neu *= 1.85;
          chu *= 0.9;
        }
        if (plan === "Atlas" && date >= "2024-04-16" && date <= "2024-05-31") {
          chu *= 1.28;
          neu *= 0.94;
        }

        neu *= 0.94 + 0.12 * noise01(dayIndex * 17 + sliceIndex * 3);
        chu *= 0.94 + 0.12 * noise01(dayIndex * 29 + sliceIndex * 5 + 11);

        const dayFrac = 1 / 365;
        const newRevenue = bookStart * neu * dayFrac;
        let expansion = bookStart * exp * dayFrac;
        if (plan === "Atlas" && date === "2024-04-16") expansion += bookStart * 0.075;
        let churned = Math.min(bookStart * chu * dayFrac, bookStart * 0.02);

        const arpuNow =
          current.customers > 1 ? bookStart / current.customers : ARPU_YEAR[plan] / 365;
        const logoNew = newRevenue / arpuNow;
        const logoChurn = Math.min(current.customers, churned / arpuNow);
        const bookEnd = Math.max(0, bookStart + newRevenue + expansion - churned);
        const customers = Math.max(0, current.customers + logoNew - logoChurn);

        let usage = 0.14 + (noise01(dayIndex * 13 + sliceIndex) - 0.5) * 0.04;
        if (month === 11 || month === 12) usage += 0.04;
        if (month === 7) usage -= 0.015;
        if (dow === 0 || dow === 6) usage *= 0.42;
        const revenue = bookStart * (1 + usage);

        current.book = bookEnd;
        current.customers = customers;
        slices.push({
          plan,
          region,
          revenue: cents(revenue),
          newRevenue: cents(newRevenue),
          expansion: cents(expansion),
          churned: cents(churned),
          bookStart: cents(bookStart),
          bookEnd: cents(bookEnd),
          customers,
        });
        sliceIndex += 1;
      }
    }
    days.push({ date, slices });
  });

  return days;
}

const DAYS = buildLedger();
const INDEX = new Map<string, number>(DAYS.map((day, i) => [day.date, i]));

export type SliceFilter = { plan?: Plan; region?: Region };

export type Summary = {
  from: string;
  to: string;
  days: number;
  revenue: number;
  churned: number;
  adds: number;
  newRevenue: number;
  expansion: number;
  startBook: number;
  endBook: number;
  customers: number;
  churnAnnualized: number;
  runRateGrowth: number | null;
  prior: null | {
    from: string;
    to: string;
    partial: boolean;
    days: number;
    revenue: number;
    churnAnnualized: number;
  };
  growth: number | null;
  dollarDelta: number | null;
  churnDelta: number | null;
};

export type Bucket = {
  id: string;
  label: string;
  rangeLabel: string;
  revenue: number;
  priorRevenue: number | null;
  adds: number;
  newRevenue: number;
  expansion: number;
  churned: number;
  net: number;
};

export type BreakdownRow = {
  id: string;
  name: string;
  detail: string;
  revenue: number;
  share: number;
  growth: number | null;
  churn: number;
  customers: number;
};

type Totals = {
  days: number;
  revenue: number;
  churned: number;
  newRevenue: number;
  expansion: number;
  startBook: number;
  endBook: number;
  bookSum: number;
  customers: number;
};

function emptyTotals(): Totals {
  return {
    days: 0,
    revenue: 0,
    churned: 0,
    newRevenue: 0,
    expansion: 0,
    startBook: 0,
    endBook: 0,
    bookSum: 0,
    customers: 0,
  };
}

function matches(slice: Slice, filter: SliceFilter): boolean {
  if (filter.plan && slice.plan !== filter.plan) return false;
  if (filter.region && slice.region !== filter.region) return false;
  return true;
}

export function clampDate(iso: string): string {
  if (iso < DATA_START) return DATA_START;
  if (iso > DATA_END) return DATA_END;
  return INDEX.has(iso) ? iso : DATA_END;
}

export function rangeForPreset(id: PresetId): { from: string; to: string } {
  const to = DATA_END;
  if (id === "7D") return { from: addDays(to, -6), to };
  if (id === "30D") return { from: addDays(to, -29), to };
  if (id === "90D") return { from: addDays(to, -89), to };
  if (id === "YTD") return { from: `${to.slice(0, 4)}-01-01`, to };
  if (id === "12M") return { from: addDays(to, -364), to };
  return { from: DATA_START, to };
}

export function priorWindow(
  from: string,
  to: string,
): { from: string; to: string; partial: boolean } | null {
  const span = diffDays(from, to) + 1;
  const priorTo = addDays(from, -1);
  if (priorTo < DATA_START) return null;
  let priorFrom = addDays(priorTo, -(span - 1));
  let partial = false;
  if (priorFrom < DATA_START) {
    priorFrom = DATA_START;
    partial = true;
  }
  return { from: priorFrom, to: priorTo, partial };
}

function accumulate(from: string, to: string, filter: SliceFilter): Totals {
  const start = INDEX.get(from);
  const end = INDEX.get(to);
  const totals = emptyTotals();
  if (start === undefined || end === undefined || start > end) return totals;

  for (let i = start; i <= end; i += 1) {
    let dayBookStart = 0;
    let dayBookEnd = 0;
    let dayCustomers = 0;
    for (const slice of DAYS[i].slices) {
      if (!matches(slice, filter)) continue;
      totals.revenue += slice.revenue;
      totals.churned += slice.churned;
      totals.newRevenue += slice.newRevenue;
      totals.expansion += slice.expansion;
      dayBookStart += slice.bookStart;
      dayBookEnd += slice.bookEnd;
      dayCustomers += slice.customers;
    }
    if (totals.days === 0) totals.startBook = dayBookStart;
    totals.endBook = dayBookEnd;
    totals.customers = dayCustomers;
    totals.bookSum += dayBookEnd;
    totals.days += 1;
  }
  return totals;
}

function annualizedChurn(churned: number, bookSum: number, days: number): number {
  if (days <= 0 || bookSum <= 0) return 0;
  const avgBook = bookSum / days;
  const monthly = churned / (days / 30.4375) / avgBook;
  const capped = Math.min(Math.max(monthly, 0), 0.8);
  return 1 - (1 - capped) ** 12;
}

function toSummary(from: string, to: string, filter: SliceFilter, totals: Totals): Summary {
  const churnAnnualized = annualizedChurn(totals.churned, totals.bookSum, totals.days);
  const runRateGrowth =
    totals.startBook > 0 ? (totals.endBook - totals.startBook) / totals.startBook : null;
  const window = priorWindow(from, to);
  const priorTotals = window ? accumulate(window.from, window.to, filter) : null;
  const prior =
    window && priorTotals && priorTotals.days > 0
      ? {
          from: window.from,
          to: window.to,
          partial: window.partial,
          days: priorTotals.days,
          revenue: priorTotals.revenue,
          churnAnnualized: annualizedChurn(
            priorTotals.churned,
            priorTotals.bookSum,
            priorTotals.days,
          ),
        }
      : null;

  const growth =
    prior && prior.revenue > 0 && prior.days > 0 && totals.days > 0
      ? (totals.revenue / totals.days - prior.revenue / prior.days) / (prior.revenue / prior.days)
      : null;
  const dollarDelta =
    prior && prior.days > 0 && totals.days > 0
      ? totals.revenue - (prior.revenue / prior.days) * totals.days
      : null;

  return {
    from,
    to,
    days: totals.days,
    revenue: totals.revenue,
    churned: totals.churned,
    adds: totals.newRevenue + totals.expansion,
    newRevenue: totals.newRevenue,
    expansion: totals.expansion,
    startBook: totals.startBook,
    endBook: totals.endBook,
    customers: totals.customers,
    churnAnnualized,
    runRateGrowth,
    prior,
    growth,
    dollarDelta,
    churnDelta: prior ? churnAnnualized - prior.churnAnnualized : null,
  };
}

export function summarize(from: string, to: string, filter: SliceFilter = {}): Summary {
  return toSummary(from, to, filter, accumulate(from, to, filter));
}

function dayRevenue(index: number, filter: SliceFilter): number {
  let revenue = 0;
  for (const slice of DAYS[index].slices) {
    if (matches(slice, filter)) revenue += slice.revenue;
  }
  return revenue;
}

function dayFlows(index: number, filter: SliceFilter) {
  let revenue = 0;
  let newRevenue = 0;
  let expansion = 0;
  let churned = 0;
  for (const slice of DAYS[index].slices) {
    if (!matches(slice, filter)) continue;
    revenue += slice.revenue;
    newRevenue += slice.newRevenue;
    expansion += slice.expansion;
    churned += slice.churned;
  }
  return { revenue, newRevenue, expansion, churned };
}

type Grain = "day" | "week" | "month";

function grainFor(days: number): Grain {
  if (days <= 45) return "day";
  if (days <= 150) return "week";
  return "month";
}

function bucketKey(date: string, grain: Grain): string {
  if (grain === "day") return date;
  if (grain === "month") return date.slice(0, 7);
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = dt.getUTCDay();
  const offset = dow === 0 ? -6 : 1 - dow;
  dt.setUTCDate(dt.getUTCDate() + offset);
  return dt.toISOString().slice(0, 10);
}

export function buildBuckets(
  from: string,
  to: string,
  filter: SliceFilter = {},
): { grain: Grain; buckets: Bucket[] } {
  const start = INDEX.get(from);
  const end = INDEX.get(to);
  if (start === undefined || end === undefined || start > end) {
    return { grain: "day", buckets: [] };
  }
  const span = end - start + 1;
  const grain = grainFor(span);
  const multiYear = from.slice(0, 4) !== to.slice(0, 4);
  const groups = new Map<
    string,
    {
      start: string;
      end: string;
      revenue: number;
      priorRevenue: number;
      priorDays: number;
      days: number;
      newRevenue: number;
      expansion: number;
      churned: number;
    }
  >();

  for (let i = start; i <= end; i += 1) {
    const date = DAYS[i].date;
    const id = bucketKey(date, grain);
    let group = groups.get(id);
    if (!group) {
      group = {
        start: date,
        end: date,
        revenue: 0,
        priorRevenue: 0,
        priorDays: 0,
        days: 0,
        newRevenue: 0,
        expansion: 0,
        churned: 0,
      };
      groups.set(id, group);
    }
    const flows = dayFlows(i, filter);
    group.end = date;
    group.days += 1;
    group.revenue += flows.revenue;
    group.newRevenue += flows.newRevenue;
    group.expansion += flows.expansion;
    group.churned += flows.churned;
    const priorIndex = i - span;
    if (priorIndex >= 0) {
      group.priorRevenue += dayRevenue(priorIndex, filter);
      group.priorDays += 1;
    }
  }

  const buckets: Bucket[] = [];
  for (const [id, group] of groups) {
    const labelDate = grain === "month" ? `${id}-01` : group.start;
    const label =
      grain === "month"
        ? formatMonthLabel(labelDate, multiYear)
        : formatAxisDate(group.start, multiYear);
    const adds = group.newRevenue + group.expansion;
    buckets.push({
      id,
      label,
      rangeLabel: formatSpan(group.start, group.end),
      revenue: group.revenue,
      priorRevenue: group.priorDays === group.days ? group.priorRevenue : null,
      adds,
      newRevenue: group.newRevenue,
      expansion: group.expansion,
      churned: group.churned,
      net: adds - group.churned,
    });
  }
  return { grain, buckets };
}

export function breakdown(
  from: string,
  to: string,
  plan: Plan | "all",
  dimension: Dimension,
): BreakdownRow[] {
  const totalFilter: SliceFilter = plan === "all" ? {} : { plan };
  const total = accumulate(from, to, totalFilter);
  const groups: { id: string; name: string; detail: string; filter: SliceFilter }[] =
    dimension === "plan"
      ? PLANS.filter((item) => plan === "all" || item === plan).map((item) => ({
          id: item,
          name: item,
          detail: PLAN_DETAIL[item],
          filter: { plan: item },
        }))
      : REGIONS.map((region) => ({
          id: region,
          name: region,
          detail: plan === "all" ? "All plans" : plan,
          filter: plan === "all" ? { region } : { plan, region },
        }));

  return groups.map((group) => {
    const row = toSummary(from, to, group.filter, accumulate(from, to, group.filter));
    return {
      id: group.id,
      name: group.name,
      detail: group.detail,
      revenue: row.revenue,
      share: total.revenue > 0 ? row.revenue / total.revenue : 0,
      growth: row.growth,
      churn: row.churnAnnualized,
      customers: row.customers,
    };
  });
}

export function eventsInRange(from: string, to: string, plan: Plan | "all"): LedgerEvent[] {
  return EVENTS.filter(
    (event) => event.date >= from && event.date <= to && (plan === "all" || event.plans.includes(plan)),
  );
}

export function formatAsOf(): string {
  return formatLong(DATA_END);
}
