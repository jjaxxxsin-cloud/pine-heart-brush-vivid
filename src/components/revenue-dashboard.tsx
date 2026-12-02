import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatCount,
  formatLong,
  formatMoney,
  formatPct,
  formatPp,
  formatRate,
  formatSpan,
} from "@/lib/format";
import {
  DATA_END,
  DATA_START,
  PLANS,
  PRESETS,
  breakdown,
  buildBuckets,
  clampDate,
  eventsInRange,
  formatAsOf,
  rangeForPreset,
  summarize,
  type BreakdownRow,
  type Bucket,
  type Dimension,
  type Plan,
  type PresetId,
} from "@/lib/revenue";

const initial = rangeForPreset("12M");

const axisTick = { fill: "var(--color-muted)", fontSize: 12 };

export function RevenueDashboard() {
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [plan, setPlan] = useState<Plan | "all">("all");
  const [dimension, setDimension] = useState<Dimension>("plan");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "revenue",
    dir: "desc",
  });
  const [reduceMotion, setReduceMotion] = useState(false);
  const [chartsReady, setChartsReady] = useState(false);

  useEffect(() => {
    setChartsReady(true);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduceMotion(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  const filter = useMemo(() => (plan === "all" ? {} : { plan }), [plan]);
  const summary = useMemo(() => summarize(from, to, filter), [from, to, filter]);
  const series = useMemo(() => buildBuckets(from, to, filter), [from, to, filter]);
  const rows = useMemo(
    () => sortRows(breakdown(from, to, plan, dimension), sort.key, sort.dir),
    [from, to, plan, dimension, sort],
  );
  const events = useMemo(() => eventsInRange(from, to, plan), [from, to, plan]);
  const activePreset = PRESETS.find((preset) => {
    const range = rangeForPreset(preset.id);
    return range.from === from && range.to === to;
  })?.id;

  function applyPreset(id: PresetId) {
    const range = rangeForPreset(id);
    setFrom(range.from);
    setTo(range.to);
  }

  function applyFrom(value: string) {
    if (!value) return;
    const next = clampDate(value);
    if (next > to) {
      setFrom(to);
      setTo(next);
      return;
    }
    setFrom(next);
  }

  function applyTo(value: string) {
    if (!value) return;
    const next = clampDate(value);
    if (next < from) {
      setTo(from);
      setFrom(next);
      return;
    }
    setTo(next);
  }

  function selectPlan(next: Plan | "all") {
    setPlan(next);
    setDimension(next === "all" ? "plan" : "region");
  }

  function toggleSort(key: SortKey) {
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "name" ? "asc" : "desc" },
    );
  }

  const grainLabel =
    series.grain === "day" ? "Daily" : series.grain === "week" ? "Weekly" : "Monthly";

  return (
    <main className="min-h-dvh bg-bg text-fg">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <header className="flex flex-col gap-6 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-fg font-mono text-base font-medium text-bg">
              V
            </span>
            <div>
              <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">Revenue</h1>
              <p className="mt-1 text-sm text-muted">
                Vellum · recognized subscription and usage
              </p>
            </div>
          </div>
          <div className="sm:text-right">
            <p className="text-sm text-muted">As of {formatAsOf()}</p>
            <p className="mt-1 font-mono text-sm tabular-nums text-fg">
              {formatMoney(summary.endBook)} / day
              <span className="text-muted"> · </span>
              {formatCount(summary.customers)} customers
            </p>
          </div>
        </header>

        <section aria-label="Filters" className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1" role="group" aria-label="Date presets">
              {PRESETS.map((preset) => {
                const pressed = activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => applyPreset(preset.id)}
                    className={
                      pressed
                        ? "h-11 rounded-sm bg-fg px-3 text-sm font-medium text-bg transition-colors duration-150"
                        : "h-11 rounded-sm px-3 text-sm font-medium text-muted transition-colors duration-150 hover:bg-elevated hover:text-fg"
                    }
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <label className="flex flex-col gap-1 text-xs text-muted">
                From
                <input
                  type="date"
                  value={from}
                  min={DATA_START}
                  max={DATA_END}
                  onChange={(event) => applyFrom(event.target.value)}
                  className="h-11 rounded-sm border border-line bg-bg px-3 text-base text-fg sm:w-40"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-muted">
                To
                <input
                  type="date"
                  value={to}
                  min={DATA_START}
                  max={DATA_END}
                  onChange={(event) => applyTo(event.target.value)}
                  className="h-11 rounded-sm border border-line bg-bg px-3 text-base text-fg sm:w-40"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1" role="group" aria-label="Plan">
              <PlanButton pressed={plan === "all"} onClick={() => selectPlan("all")}>
                All plans
              </PlanButton>
              {PLANS.map((item) => (
                <PlanButton
                  key={item}
                  pressed={plan === item}
                  onClick={() => selectPlan(item)}
                >
                  {item}
                </PlanButton>
              ))}
            </div>
            <p className="text-sm text-muted">
              {formatSpan(summary.from, summary.to)}
              <span className="text-subtle"> · </span>
              {summary.prior
                ? `Compared with ${formatSpan(summary.prior.from, summary.prior.to)}${summary.prior.partial ? " (partial)" : ""}`
                : "No earlier window of the same length"}
            </p>
          </div>
        </section>

        <section aria-label="Key metrics" className="grid gap-4 md:grid-cols-3">
          <Kpi
            label="Revenue"
            hint="Sum of recognized subscription and usage overage in the selected dates."
            value={formatMoney(summary.revenue)}
            valueKey={summary.revenue}
            delta={
              summary.dollarDelta === null ? "Full history" : formatMoney(summary.dollarDelta)
            }
            deltaHint={summary.dollarDelta === null ? `${formatCount(summary.days)} days` : "vs prior window"}
            tone={toneFor(summary.dollarDelta)}
          />
          <Kpi
            label="Growth"
            hint="Change in average daily revenue versus the preceding window of the same length. On the full history, this is the change in daily run-rate from the first day to the last."
            value={formatPct(summary.growth ?? summary.runRateGrowth ?? Number.NaN)}
            valueKey={`${summary.growth ?? summary.runRateGrowth}`}
            valueTone={toneFor(summary.growth ?? summary.runRateGrowth)}
            delta={
              summary.growth === null
                ? "Run-rate, start to end"
                : formatMoney(summary.dollarDelta ?? Number.NaN)
            }
            deltaHint={summary.growth === null ? "Inside this range" : "vs prior window"}
            tone={toneFor(summary.growth ?? summary.runRateGrowth)}
          />
          <Kpi
            label="Churn"
            hint="Annualized gross revenue churn: run-rate lost in the window, divided by the average daily book, then scaled to a year."
            value={formatRate(summary.churnAnnualized)}
            valueKey={summary.churnAnnualized}
            delta={summary.churnDelta === null ? "Annualized" : formatPp(summary.churnDelta)}
            deltaHint={
              summary.churnDelta === null
                ? `${formatMoney(summary.churned)} run-rate lost`
                : `vs prior · ${formatMoney(summary.churned)} lost`
            }
            tone={summary.churnDelta === null ? "muted" : toneFor(-(summary.churnDelta ?? 0))}
          />
        </section>

        <section className="grid items-start gap-4 lg:grid-cols-5">
          <article className="rounded-xl border border-line bg-surface p-4 lg:col-span-3">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-medium">Recognized revenue</h2>
                <p className="mt-1 text-xs text-muted">{grainLabel} · this window and the one before it</p>
              </div>
              <Legend />
            </div>
            <div
              className="h-64 sm:h-72"
              role="img"
              aria-label={`Recognized revenue, ${grainLabel.toLowerCase()}, ${formatSpan(from, to)}`}
            >
              {chartsReady ? (
              <ResponsiveContainer
                width="100%"
                height="100%"
                initialDimension={{ width: 720, height: 288 }}
              >
                <ComposedChart data={series.buckets} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--color-line)" />
                  <XAxis
                    dataKey="label"
                    tick={axisTick}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={28}
                    tickMargin={8}
                  />
                  <YAxis
                    tick={axisTick}
                    tickLine={false}
                    axisLine={false}
                    width={56}
                    tickFormatter={(value: number) => formatMoney(value)}
                  />
                  <Tooltip
                    content={<RevenueTip />}
                    cursor={{ stroke: "var(--color-line)" }}
                    wrapperStyle={{ outline: "none" }}
                    contentStyle={{ background: "transparent", border: "none", padding: 0 }}
                  />
                  <Area
                    type="linear"
                    dataKey="revenue"
                    name="This period"
                    stroke="var(--color-accent)"
                    fill="var(--color-accent)"
                    fillOpacity={0.16}
                    strokeWidth={1.75}
                    dot={false}
                    activeDot={{ r: 3.5, fill: "var(--color-fg)", stroke: "none" }}
                    isAnimationActive={!reduceMotion}
                    animationDuration={250}
                  />
                  <Line
                    type="linear"
                    dataKey="priorRevenue"
                    name="Prior period"
                    stroke="var(--color-subtle)"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    dot={false}
                    activeDot={false}
                    connectNulls={false}
                    isAnimationActive={!reduceMotion}
                    animationDuration={250}
                  />
                </ComposedChart>
              </ResponsiveContainer>
              ) : null}
            </div>
            {events.length > 0 ? (
              <ul className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
                {events.map((event) => (
                  <li key={event.date} className="flex gap-3 text-xs text-muted">
                    <time dateTime={event.date} className="shrink-0 font-mono text-subtle">
                      {formatLong(event.date)}
                    </time>
                    <span>{event.label}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </article>

          <article className="rounded-xl border border-line bg-surface p-4 lg:col-span-2">
            <div className="mb-4">
              <h2 className="text-base font-medium">Run-rate movement</h2>
              <p className="mt-1 text-xs text-muted">
                Added and lost daily book, summed {grainLabel.toLowerCase()}
              </p>
            </div>
            <div className="mb-3 flex flex-wrap gap-4 text-xs text-muted">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-sm bg-accent" />
                Added
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-sm bg-down" />
                Churned
              </span>
            </div>
            <div
              className="h-64 sm:h-72"
              role="img"
              aria-label={`Run-rate added and churned, ${grainLabel.toLowerCase()}, ${formatSpan(from, to)}`}
            >
              {chartsReady ? (
              <ResponsiveContainer
                width="100%"
                height="100%"
                initialDimension={{ width: 480, height: 288 }}
              >
                <BarChart data={series.buckets} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--color-line)" />
                  <XAxis
                    dataKey="label"
                    tick={axisTick}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={28}
                    tickMargin={8}
                  />
                  <YAxis
                    tick={axisTick}
                    tickLine={false}
                    axisLine={false}
                    width={52}
                    tickFormatter={(value: number) => formatMoney(value)}
                  />
                  <Tooltip
                    content={<MovementTip />}
                    cursor={{ fill: "var(--color-elevated)" }}
                    wrapperStyle={{ outline: "none" }}
                    contentStyle={{ background: "transparent", border: "none", padding: 0 }}
                  />
                  <Bar
                    dataKey="adds"
                    name="Added"
                    fill="var(--color-accent)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                    isAnimationActive={!reduceMotion}
                    animationDuration={250}
                  />
                  <Bar
                    dataKey="churned"
                    name="Churned"
                    fill="var(--color-down)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                    isAnimationActive={!reduceMotion}
                    animationDuration={250}
                  />
                </BarChart>
              </ResponsiveContainer>
              ) : null}
            </div>
          </article>
        </section>

        <section className="rounded-xl border border-line bg-surface p-4" aria-label="Breakdown">
          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-medium">Breakdown</h2>
              <p className="mt-1 text-xs text-muted sm:hidden">Scroll horizontally for every column.</p>
            </div>
            <div className="flex gap-1" role="group" aria-label="Breakdown">
              <PlanButton pressed={dimension === "plan"} onClick={() => setDimension("plan")}>
                By plan
              </PlanButton>
              <PlanButton pressed={dimension === "region"} onClick={() => setDimension("region")}>
                By region
              </PlanButton>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-sm">
              <caption className="sr-only">
                Revenue, growth, and churn by {dimension} for {formatSpan(from, to)}
              </caption>
              <thead>
                <tr className="border-b border-line text-xs text-subtle">
                  <SortHeader
                    label={dimension === "plan" ? "Plan" : "Region"}
                    sortKey="name"
                    align="left"
                    sort={sort}
                    onSort={toggleSort}
                  />
                  <SortHeader label="Revenue" sortKey="revenue" sort={sort} onSort={toggleSort} />
                  <SortHeader label="Share" sortKey="share" sort={sort} onSort={toggleSort} />
                  <SortHeader label="Growth" sortKey="growth" sort={sort} onSort={toggleSort} />
                  <SortHeader label="Churn" sortKey="churn" sort={sort} onSort={toggleSort} />
                  <SortHeader label="Customers" sortKey="customers" sort={sort} onSort={toggleSort} />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-line transition-colors duration-150 last:border-0 hover:bg-elevated">
                    <th scope="row" className="px-3 py-3 text-left font-medium">
                      {row.name}
                      <span className="mt-0.5 block text-xs font-normal text-subtle">{row.detail}</span>
                    </th>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">{formatMoney(row.revenue)}</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-muted">
                      {formatRate(row.share)}
                    </td>
                    <td className={`px-3 py-3 text-right font-mono tabular-nums ${toneClass(toneFor(row.growth))}`}>
                      {formatPct(row.growth ?? Number.NaN)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">{formatRate(row.churn)}</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">{formatCount(row.customers)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-line">
                  <th scope="row" className="px-3 py-3 text-left font-medium">
                    {plan === "all" ? "Total" : plan}
                  </th>
                  <td className="px-3 py-3 text-right font-mono font-medium tabular-nums">
                    {formatMoney(summary.revenue)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-muted">100%</td>
                  <td className={`px-3 py-3 text-right font-mono font-medium tabular-nums ${toneClass(toneFor(summary.growth ?? summary.runRateGrowth))}`}>
                    {formatPct(summary.growth ?? summary.runRateGrowth ?? Number.NaN)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono font-medium tabular-nums">
                    {formatRate(summary.churnAnnualized)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono font-medium tabular-nums">
                    {formatCount(summary.customers)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <footer className="border-t border-line pt-4 text-xs leading-normal text-subtle">
          <p>
            Vellum books from 1 Jan 2024 through {formatAsOf()}. Revenue is recognized subscription
          plus usage. Growth compares average daily revenue with the preceding window of the same
          length. Churn is annualized gross loss of daily run-rate. The ledger is stored in the app
          and recomputed on this device when the dates change.
          </p>
        </footer>
      </div>
    </main>
  );
}

function PlanButton({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={
        pressed
          ? "h-11 rounded-sm bg-elevated px-3 text-sm font-medium text-fg transition-colors duration-150"
          : "h-11 rounded-sm px-3 text-sm text-muted transition-colors duration-150 hover:text-fg"
      }
    >
      {children}
    </button>
  );
}

function Kpi({
  label,
  hint,
  value,
  valueKey,
  delta,
  deltaHint,
  tone,
  valueTone = "muted",
}: {
  label: string;
  hint: string;
  value: string;
  valueKey: string | number;
  delta: string;
  deltaHint: string;
  tone: "up" | "down" | "muted";
  valueTone?: "up" | "down" | "muted";
}) {
  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <div className="flex items-start justify-between gap-2">
        <h2 className="pt-2 text-xs font-medium text-muted">{label}</h2>
        <Hint text={hint} />
      </div>
      <p
        key={String(valueKey)}
        className={`num-in mt-2 font-mono text-3xl font-medium tabular-nums tracking-tight ${valueTone === "muted" ? "text-fg" : toneClass(valueTone)}`}
      >
        {value}
      </p>
      <p className="mt-3 text-sm">
        <span className={`font-mono tabular-nums ${toneClass(tone)}`}>{delta}</span>
        <span className="text-subtle"> {deltaHint}</span>
      </p>
    </article>
  );
}

function Hint({ text }: { text: string }) {
  return (
    <span className="group relative">
      <button
        type="button"
        className="grid h-11 w-11 place-items-center text-subtle transition-colors duration-150 hover:text-fg"
        aria-label={text}
      >
        <Info className="h-4 w-4" aria-hidden="true" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute right-0 top-full z-20 w-64 rounded-sm border border-line bg-elevated px-3 py-2 text-left text-xs font-normal leading-normal text-muted opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}

function Legend() {
  return (
    <div className="flex flex-col items-end gap-1 text-xs text-muted">
      <span className="inline-flex items-center gap-2">
        <span className="h-2 w-4 rounded-sm bg-accent" />
        This period
      </span>
      <span className="inline-flex items-center gap-2">
        <span className="h-0.5 w-4 border-t border-dashed border-subtle" />
        Prior
      </span>
    </div>
  );
}

function tipShell(title: string, rows: { label: string; value: string; tone?: "up" | "down" | "muted" | "fg" }[]) {
  return (
    <div className="rounded-sm border border-line bg-elevated px-3 py-2">
      <p className="text-xs text-muted">{title}</p>
      <dl className="mt-2 grid gap-1">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-6">
            <dt className="text-xs text-subtle">{row.label}</dt>
            <dd className={`font-mono text-sm tabular-nums ${toneClass(row.tone ?? "fg")}`}>{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function RevenueTip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: Bucket }>;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  const delta =
    row.priorRevenue && row.priorRevenue > 0
      ? (row.revenue - row.priorRevenue) / row.priorRevenue
      : null;
  return tipShell(row.rangeLabel, [
    { label: "Revenue", value: formatMoney(row.revenue) },
    {
      label: "Prior",
      value: row.priorRevenue === null ? "—" : formatMoney(row.priorRevenue),
    },
    { label: "Vs prior", value: formatPct(delta ?? Number.NaN), tone: toneFor(delta) },
  ]);
}

function MovementTip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: Bucket }>;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return tipShell(row.rangeLabel, [
    { label: "Added", value: formatMoney(row.adds), tone: "up" },
    { label: "New", value: formatMoney(row.newRevenue) },
    { label: "Expansion", value: formatMoney(row.expansion) },
    { label: "Churned", value: formatMoney(row.churned), tone: "down" },
    { label: "Net run-rate", value: formatMoney(row.net), tone: toneFor(row.net) },
  ]);
}

type SortKey = "name" | "revenue" | "share" | "growth" | "churn" | "customers";

function sortRows(rows: BreakdownRow[], key: SortKey, dir: "asc" | "desc"): BreakdownRow[] {
  const sign = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    if (av === null && bv === null) return a.name.localeCompare(b.name);
    if (av === null) return 1;
    if (bv === null) return -1;
    if (typeof av === "string" && typeof bv === "string") return av.localeCompare(bv) * sign;
    const delta = (av as number) - (bv as number);
    if (delta === 0) return a.name.localeCompare(b.name);
    return delta * sign;
  });
}

function SortHeader({
  label,
  sortKey,
  sort,
  onSort,
  align = "right",
}: {
  label: string;
  sortKey: SortKey;
  sort: { key: SortKey; dir: "asc" | "desc" };
  onSort: (key: SortKey) => void;
  align?: "left" | "right";
}) {
  const active = sort.key === sortKey;
  const ariaSort = active ? (sort.dir === "asc" ? "ascending" : "descending") : "none";
  return (
    <th scope="col" aria-sort={ariaSort} className={align === "left" ? "text-left" : "text-right"}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex h-11 items-center gap-1 px-3 text-xs font-medium text-subtle transition-colors duration-150 hover:text-fg ${align === "right" ? "ml-auto" : ""}`}
      >
        {label}
        {active ? (
          sort.dir === "asc" ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )
        ) : null}
      </button>
    </th>
  );
}

function toneFor(value: number | null): "up" | "down" | "muted" {
  if (value === null || !Number.isFinite(value) || Math.abs(value) < 1e-9) return "muted";
  return value > 0 ? "up" : "down";
}

function toneClass(tone: "up" | "down" | "muted" | "fg"): string {
  if (tone === "up") return "text-up";
  if (tone === "down") return "text-down";
  if (tone === "fg") return "text-fg";
  return "text-muted";
}
