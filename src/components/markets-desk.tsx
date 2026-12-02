import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getBoard, getSeries, lookupSymbol } from "@/lib/markets.functions";
import {
  CRYPTOS,
  EQUITIES,
  INDICES,
  formatChange,
  formatPctPoints,
  formatPrice,
  formatVolume,
  sessionLabel,
  toneFor,
  type AssetClass,
  type Board,
  type Pin,
  type Quote,
  type Series,
} from "@/lib/markets.types";

const REFRESH_MS = 8000;

const CORE = new Set<string>([...INDICES, ...EQUITIES, ...CRYPTOS.map((coin) => coin.symbol)]);

export function MarketsDesk({ initial }: { initial: Board }) {
  const [board, setBoard] = useState(initial);
  const [pins, setPins] = useState<Pin[]>([]);
  const [pinsReady, setPinsReady] = useState(false);
  const [selectedId, setSelectedId] = useState(".SPX");
  const [query, setQuery] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [looking, setLooking] = useState(false);
  const [feedError, setFeedError] = useState("");
  const [series, setSeries] = useState<Series | null>(null);
  const [equitySort, setEquitySort] = useState<Sort | null>(null);
  const [cryptoSort, setCryptoSort] = useState<Sort | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("quay-pins");
      if (saved) {
        const parsed = JSON.parse(saved) as Pin[];
        if (Array.isArray(parsed)) setPins(parsed.slice(0, 8));
      }
    } catch {
      /* ignore broken local pins */
    }
    setPinsReady(true);
  }, []);

  useEffect(() => {
    if (pinsReady) localStorage.setItem("quay-pins", JSON.stringify(pins));
  }, [pins, pinsReady]);

  const pinKey = pins.map((pin) => `${pin.asset}:${pin.symbol}`).join("|");

  useEffect(() => {
    if (!pinsReady) return;
    let cancel = false;
    const run = async () => {
      try {
        const next = await getBoard({ data: { extra: pins } });
        if (cancel) return;
        setBoard(next);
        setFeedError("");
      } catch {
        if (!cancel) setFeedError("Feed interrupted. Retrying.");
      }
    };
    void run();
    const timer = setInterval(() => void run(), REFRESH_MS);
    return () => {
      cancel = true;
      clearInterval(timer);
    };
  }, [pinsReady, pinKey, pins]);

  const quotes = board.quotes;
  const selected = quotes.find((quote) => quote.id === selectedId) ?? quotes[0] ?? null;

  useEffect(() => {
    if (!selected) return;
    let cancel = false;
    const run = async () => {
      try {
        const next = await getSeries({ data: { symbol: selected.symbol, asset: selected.asset } });
        if (!cancel) setSeries(next);
      } catch {
        if (!cancel) setSeries({ symbol: selected.symbol, points: [] });
      }
    };
    void run();
    const timer = setInterval(() => void run(), 30000);
    return () => {
      cancel = true;
      clearInterval(timer);
    };
  }, [selected?.symbol, selected?.asset]);

  const needle = query.trim().toLowerCase();
  const matches = (quote: Quote) =>
    !needle || quote.symbol.toLowerCase().includes(needle) || quote.name.toLowerCase().includes(needle);

  const indices = quotes.filter((quote) => quote.asset === "index");
  const equities = sortQuotes(quotes.filter((quote) => quote.asset === "equity" && matches(quote)), equitySort);
  const cryptos = sortQuotes(quotes.filter((quote) => quote.asset === "crypto" && matches(quote)), cryptoSort);
  const clock = formatClock(board.fetchedAt);
  const tape = useMemo(() => [...quotes, ...quotes], [quotes]);

  async function onLookup(event: FormEvent) {
    event.preventDefault();
    const typed = query.trim().toUpperCase();
    if (!typed) return;
    const local = quotes.find(
      (quote) => quote.symbol.toUpperCase() === typed || quote.id.toUpperCase() === typed,
    );
    if (local) {
      setSelectedId(local.id);
      setLookupError("");
      return;
    }
    setLooking(true);
    setLookupError("");
    try {
      const found = await lookupSymbol({ data: { query: typed } });
      if (!found) {
        setLookupError("No listing under that symbol.");
        return;
      }
      setPins((current) =>
        current.some((pin) => pin.symbol === found.symbol) || CORE.has(found.symbol)
          ? current
          : [...current, { symbol: found.symbol, asset: found.asset }].slice(-8),
      );
      setBoard((current) => ({
        ...current,
        quotes: current.quotes.some((quote) => quote.id === found.id)
          ? current.quotes
          : [...current.quotes, found],
      }));
      setSelectedId(found.id);
      setQuery("");
    } catch {
      setLookupError("Lookup failed. Try again.");
    } finally {
      setLooking(false);
    }
  }

  function removePin(symbol: string) {
    setPins((current) => current.filter((pin) => pin.symbol !== symbol));
    setBoard((current) => ({
      ...current,
      quotes: current.quotes.filter((quote) => CORE.has(quote.symbol) || quote.symbol !== symbol),
    }));
  }

  return (
    <main className="min-h-dvh overflow-x-hidden bg-bg text-fg">
      <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-fg font-mono text-base font-medium text-bg">
              Q
            </span>
            <div>
              <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">Quay</h1>
              <p className="mt-1 text-sm text-muted">Live stocks and crypto</p>
            </div>
          </div>
          <div className="sm:text-right">
            <p className="inline-flex items-center gap-2 text-sm text-fg">
              <span className="live-dot h-2 w-2 rounded-full bg-up" aria-hidden="true" />
              {sessionLabel(board.session)}
            </p>
            <p className="mt-1 font-mono text-xs tabular-nums text-muted">
              {clock ? `${clock} ET` : "Syncing"} · refreshes every 8s
            </p>
          </div>
        </header>

        {board.errors.length > 0 || feedError ? (
          <p className="rounded-lg border border-line bg-surface px-4 py-3 text-sm text-muted">
            {feedError || board.errors.join(" · ")}
          </p>
        ) : null}

        <div className="w-full max-w-full overflow-hidden rounded-lg border border-line bg-surface" aria-hidden="true">
          <div className="tape-track flex py-2">
            {tape.map((quote, index) => (
              <span key={`${quote.id}-${index}`} className="flex shrink-0 items-baseline gap-2 px-4 text-sm">
                <span className="font-medium">{quote.symbol.replace(".", "")}</span>
                <span className="font-mono tabular-nums">{formatPrice(quote.price)}</span>
                <span className={`font-mono tabular-nums ${toneClass(toneFor(quote.changePct))}`}>
                  {formatPctPoints(quote.changePct)}
                </span>
              </span>
            ))}
          </div>
        </div>

        <section aria-label="Indices" className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
          {indices.map((quote) => (
            <button
              key={quote.id}
              type="button"
              onClick={() => setSelectedId(quote.id)}
              aria-pressed={selected?.id === quote.id}
              className={`min-w-0 rounded-xl border p-4 text-left transition-colors duration-150 ${
                selected?.id === quote.id ? "border-fg bg-surface" : "border-line bg-surface hover:bg-elevated"
              }`}
            >
              <span className="block text-xs text-muted">{quote.name}</span>
              <span className="mt-2 block truncate font-mono text-lg font-medium tabular-nums sm:text-2xl">
                {formatPrice(quote.price)}
              </span>
              <span className={`mt-1 block font-mono text-sm tabular-nums ${toneClass(toneFor(quote.changePct))}`}>
                {formatChange(quote.change)} {formatPctPoints(quote.changePct)}
              </span>
            </button>
          ))}
        </section>

        <div className="grid min-w-0 items-start gap-4 lg:grid-cols-5">
          <aside className="order-1 flex min-w-0 flex-col gap-4 lg:order-2 lg:col-span-2 lg:sticky lg:top-4">
            <article className="rounded-xl border border-line bg-surface p-4">
              {selected ? (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-medium">{selected.symbol.replace(".", "")}</h2>
                      <p className="mt-1 text-sm text-muted">{selected.name}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-2xl font-medium tabular-nums">{formatPrice(selected.price)}</p>
                      <p className={`font-mono text-sm tabular-nums ${toneClass(toneFor(selected.changePct))}`}>
                        {formatChange(selected.change)} {formatPctPoints(selected.changePct)}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-subtle">
                    {selected.asset === "crypto" ? "24 hour change" : "Session change"} ·{" "}
                    {selected.asset === "crypto" ? "USDT book" : "USD"}
                  </p>
                  <PriceChart
                    points={series?.symbol === selected.symbol ? series.points : []}
                    up={selected.changePct >= 0}
                  />
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <Stat label="Open" value={selected.open === null ? "—" : formatPrice(selected.open)} />
                    <Stat label="Previous" value={selected.prev === null ? "—" : formatPrice(selected.prev)} />
                    <Stat label="High" value={selected.high === null ? "—" : formatPrice(selected.high)} />
                    <Stat label="Low" value={selected.low === null ? "—" : formatPrice(selected.low)} />
                    <Stat label="Volume" value={formatVolume(selected.volume)} />
                    <Stat
                      label={selected.marketCap ? "Market cap" : selected.bid ? "Bid / ask" : "Year range"}
                      value={
                        selected.marketCap
                          ? selected.marketCap
                          : selected.bid && selected.ask
                            ? `${formatPrice(selected.bid)} / ${formatPrice(selected.ask)}`
                            : selected.yearLow && selected.yearHigh
                              ? `${formatPrice(selected.yearLow)} – ${formatPrice(selected.yearHigh)}`
                              : "—"
                      }
                    />
                  </dl>
                  {!CORE.has(selected.symbol) ? (
                    <button
                      type="button"
                      onClick={() => removePin(selected.symbol)}
                      className="mt-4 h-11 text-sm text-muted transition-colors duration-150 hover:text-fg"
                    >
                      Remove {selected.symbol}
                    </button>
                  ) : null}
                </>
              ) : (
                <p className="text-sm text-muted">Waiting for the first print.</p>
              )}
            </article>

            <article className="rounded-xl border border-line bg-surface p-4">
              <h2 className="text-base font-medium">New on the tape</h2>
              <ul className="mt-3 flex flex-col gap-3">
                {board.headlines.length === 0 ? (
                  <li className="text-sm text-muted">Headlines will show when the feed answers.</li>
                ) : (
                  board.headlines.map((item) => (
                    <li key={item.link} className="border-b border-line pb-3 last:border-0 last:pb-0">
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm text-fg transition-colors duration-150 hover:text-accent"
                      >
                        {item.title}
                      </a>
                      <p className="mt-1 text-xs text-subtle">
                        {item.source}
                        {item.time ? ` · ${item.time} ET` : ""}
                      </p>
                    </li>
                  ))
                )}
              </ul>
            </article>
          </aside>

          <div className="order-2 flex min-w-0 flex-col gap-4 lg:order-1 lg:col-span-3">
            <form onSubmit={onLookup} className="flex flex-col gap-2 sm:flex-row">
              <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-muted">
                Symbol
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Filter or look up PLTR, IWM, BONK"
                  className="h-11 w-full min-w-0 rounded-sm border border-line bg-surface px-3 text-base text-fg"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  suppressHydrationWarning
                />
              </label>
              <button
                type="submit"
                disabled={looking}
                className="h-11 rounded-sm bg-fg px-4 text-sm font-medium text-bg transition-colors duration-150 disabled:opacity-60 sm:mt-5"
              >
                {looking ? "Looking" : "Look up"}
              </button>
            </form>
            {lookupError ? <p className="text-sm text-down">{lookupError}</p> : null}

            <QuoteTable
              title="Equities"
              hint="US session"
              quotes={equities}
              selectedId={selected?.id ?? ""}
              sort={equitySort}
              onSort={setEquitySort}
              onSelect={setSelectedId}
            />
            <QuoteTable
              title="Crypto"
              hint="24 hour"
              quotes={cryptos}
              selectedId={selected?.id ?? ""}
              sort={cryptoSort}
              onSort={setCryptoSort}
              onSelect={setSelectedId}
            />
          </div>
        </div>

        <footer className="border-t border-line pt-4 text-xs leading-normal text-subtle">
          <p>
            Equities and indices come from the public CNBC quote feed. Crypto is the OKX spot book, quoted in
            USDT. Intraday charts and headlines come from Yahoo Finance. Feeds refresh on this page about every
            8 seconds. This is market information, not a brokerage, and a print can lag or drop out.
          </p>
        </footer>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-subtle">{label}</dt>
      <dd className="font-mono tabular-nums">{value}</dd>
    </div>
  );
}

type Sort = { key: "symbol" | "price" | "changePct" | "volume"; dir: "asc" | "desc" };

function sortQuotes(quotes: Quote[], sort: Sort | null): Quote[] {
  if (!sort) return quotes;
  const sign = sort.dir === "asc" ? 1 : -1;
  return [...quotes].sort((a, b) => {
    const av = a[sort.key];
    const bv = b[sort.key];
    if (typeof av === "string" && typeof bv === "string") return av.localeCompare(bv) * sign;
    return ((Number(av) || 0) - (Number(bv) || 0)) * sign;
  });
}

function QuoteTable({
  title,
  hint,
  quotes,
  selectedId,
  sort,
  onSort,
  onSelect,
}: {
  title: string;
  hint: string;
  quotes: Quote[];
  selectedId: string;
  sort: Sort | null;
  onSort: (sort: Sort | null) => void;
  onSelect: (id: string) => void;
}) {
  function toggle(key: Sort["key"]) {
    if (!sort || sort.key !== key) onSort({ key, dir: key === "symbol" ? "asc" : "desc" });
    else if (sort.dir === "desc") onSort({ key, dir: "asc" });
    else onSort(null);
  }

  return (
    <section className="min-w-0 rounded-xl border border-line bg-surface p-4" aria-label={title}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="text-base font-medium">{title}</h2>
        <p className="text-xs text-subtle">{hint}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] border-collapse text-sm">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="border-b border-line text-xs text-subtle">
              <SortHead label="Symbol" sortKey="symbol" sort={sort} onToggle={toggle} align="left" />
              <SortHead label="Last" sortKey="price" sort={sort} onToggle={toggle} />
              <SortHead label="Change" sortKey="changePct" sort={sort} onToggle={toggle} />
              <SortHead label="Volume" sortKey="volume" sort={sort} onToggle={toggle} />
            </tr>
          </thead>
          <tbody>
            {quotes.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-sm text-muted">
                  Nothing matches that filter.
                </td>
              </tr>
            ) : (
              quotes.map((quote) => {
                const active = quote.id === selectedId;
                return (
                  <tr
                    key={quote.id}
                    onClick={() => onSelect(quote.id)}
                    className={`cursor-pointer border-b border-line transition-colors duration-150 last:border-0 ${
                      active ? "bg-elevated" : "hover:bg-elevated"
                    }`}
                  >
                    <th scope="row" className="px-3 py-3 text-left font-medium">
                      {quote.symbol}
                      <span className="mt-0.5 block text-xs font-normal text-subtle">{quote.name}</span>
                    </th>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">{formatPrice(quote.price)}</td>
                    <td className={`px-3 py-3 text-right font-mono tabular-nums ${toneClass(toneFor(quote.changePct))}`}>
                      {formatPctPoints(quote.changePct)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-muted">
                      {formatVolume(quote.volume)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SortHead({
  label,
  sortKey,
  sort,
  onToggle,
  align = "right",
}: {
  label: string;
  sortKey: Sort["key"];
  sort: Sort | null;
  onToggle: (key: Sort["key"]) => void;
  align?: "left" | "right";
}) {
  const active = sort?.key === sortKey;
  return (
    <th scope="col" className={align === "left" ? "text-left" : "text-right"}>
      <button
        type="button"
        onClick={() => onToggle(sortKey)}
        className={`inline-flex h-11 items-center px-3 text-xs font-medium text-subtle transition-colors duration-150 hover:text-fg ${
          align === "right" ? "ml-auto" : ""
        }`}
      >
        {label}
        {active ? (sort.dir === "asc" ? " ↑" : " ↓") : ""}
      </button>
    </th>
  );
}

function PriceChart({ points, up }: { points: { t: number; c: number }[]; up: boolean }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return <div className="h-56" />;
  if (points.length < 2) {
    return <p className="flex h-56 items-center text-sm text-muted">No intraday prints yet.</p>;
  }
  const color = up ? "var(--color-up)" : "var(--color-down)";
  return (
    <div className="mt-3 h-56" role="img" aria-label="Intraday price">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 480, height: 224 }}>
        <AreaChart data={points} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <XAxis
            dataKey="t"
            tickFormatter={(value: number) =>
              new Intl.DateTimeFormat("en-US", {
                hour: "numeric",
                minute: "2-digit",
                timeZone: "America/New_York",
              }).format(value)
            }
            tick={{ fill: "var(--color-muted)", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            minTickGap={28}
          />
          <YAxis
            domain={["dataMin", "dataMax"]}
            tickFormatter={(value: number) => formatPrice(value)}
            tick={{ fill: "var(--color-muted)", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={72}
          />
          <Tooltip
            content={<ChartTip />}
            wrapperStyle={{ outline: "none" }}
            contentStyle={{ background: "transparent", border: "none", padding: 0 }}
          />
          <Area
            type="linear"
            dataKey="c"
            stroke={color}
            fill={color}
            fillOpacity={0.16}
            strokeWidth={1.75}
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function ChartTip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: { t: number; c: number } }>;
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  const when = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  }).format(point.t);
  return (
    <div className="rounded-sm border border-line bg-elevated px-3 py-2">
      <p className="text-xs text-muted">{when} ET</p>
      <p className="font-mono text-sm tabular-nums text-fg">{formatPrice(point.c)}</p>
    </div>
  );
}

function formatClock(iso: string): string {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return "";
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "America/New_York",
  }).format(time);
}

function toneClass(tone: "up" | "down" | "muted"): string {
  if (tone === "up") return "text-up";
  if (tone === "down") return "text-down";
  return "text-muted";
}
