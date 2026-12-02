import {
  CRYPTOS,
  EQUITIES,
  INDICES,
  yahooSymbol,
  type AssetClass,
  type Board,
  type Headline,
  type Pin,
  type Quote,
  type Series,
} from "./markets.types.ts";

const CNBC =
  "https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol";

const UA = { "user-agent": "Mozilla/5.0", accept: "application/json" };

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/,/g, "").replace(/%/g, "").trim();
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

async function getText(url: string): Promise<string> {
  const response = await fetch(url, { headers: UA, signal: AbortSignal.timeout(9000) });
  if (!response.ok) throw new Error(`${response.status}`);
  return response.text();
}

async function getJson<T>(url: string): Promise<T> {
  const text = await getText(url);
  return JSON.parse(text) as T;
}

function decode(value: string): string {
  return value
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, '"')
    .replace(/&#39;|'/g, "'")
    .trim();
}

function parseRss(xml: string): Headline[] {
  const formatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });
  return xml
    .split("<item>")
    .slice(1, 9)
    .map((block) => {
      const take = (tag: string) => {
        const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
        return match ? decode(match[1]) : "";
      };
      const title = take("title");
      const link = take("link");
      const pub = take("pubDate");
      const parsed = pub ? Date.parse(pub) : Number.NaN;
      return {
        title,
        link,
        source: "Yahoo Finance",
        time: Number.isFinite(parsed) ? formatter.format(parsed) : null,
      };
    })
    .filter((item) => item.title && item.link.startsWith("http"));
}

type CnbcQuote = {
  symbol?: string;
  name?: string;
  code?: number;
  last?: string;
  change?: string;
  change_pct?: string;
  open?: string;
  high?: string;
  low?: string;
  previous_day_closing?: string;
  volume?: string;
  mktcapView?: string;
  curmktstatus?: string;
  yrhiprice?: string;
  yrloprice?: string;
  ExtendedMktQuote?: { last?: string; change?: string; change_pct?: string };
};

async function loadCnbc(symbols: string[]): Promise<{ quotes: Quote[]; session: string }> {
  const unique = [...new Set(symbols)];
  const url = `${CNBC}?symbols=${encodeURIComponent(unique.join("|"))}&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json`;
  const payload = await getJson<{ FormattedQuoteResult?: { FormattedQuote?: CnbcQuote[] } }>(url);
  const rows = payload.FormattedQuoteResult?.FormattedQuote ?? [];
  const quotes: Quote[] = [];
  let session = "";
  for (const row of rows) {
    if (!row.symbol || !row.last) continue;
    const extended = row.curmktstatus && row.curmktstatus !== "REG_MKT" ? row.ExtendedMktQuote : undefined;
    const price = num(extended?.last ?? row.last);
    const change = num(extended?.change ?? row.change) ?? 0;
    const changePct = num(extended?.change_pct ?? row.change_pct) ?? 0;
    if (price === null) continue;
    if (!session && row.curmktstatus) session = row.curmktstatus;
    const asset: AssetClass = INDICES.includes(row.symbol as (typeof INDICES)[number])
      ? "index"
      : "equity";
    quotes.push({
      id: row.symbol,
      symbol: row.symbol,
      name: row.name || row.symbol,
      asset,
      price,
      change,
      changePct,
      open: num(row.open),
      high: num(row.high),
      low: num(row.low),
      prev: num(row.previous_day_closing),
      volume: num(row.volume),
      marketCap: row.mktcapView || null,
      bid: null,
      ask: null,
      yearHigh: num(row.yrhiprice),
      yearLow: num(row.yrloprice),
      session: row.curmktstatus ?? null,
    });
  }
  return { quotes, session };
}

async function loadYahooQuote(symbol: string, asset: AssetClass): Promise<Quote | null> {
  const yahoo = yahooSymbol(symbol, asset);
  const payload = await getJson<{
    chart?: {
      result?: {
        meta?: {
          symbol?: string;
          shortName?: string;
          longName?: string;
          regularMarketPrice?: number;
          chartPreviousClose?: number;
          previousClose?: number;
          regularMarketVolume?: number;
          regularMarketDayHigh?: number;
          regularMarketDayLow?: number;
        };
      }[];
    };
  }>(
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahoo)}?interval=1d&range=5d`,
  );
  const meta = payload.chart?.result?.[0]?.meta;
  if (!meta?.regularMarketPrice) return null;
  const prev = meta.chartPreviousClose ?? meta.previousClose ?? null;
  const change = prev ? meta.regularMarketPrice - prev : 0;
  const changePct = prev ? (change / prev) * 100 : 0;
  return {
    id: symbol,
    symbol,
    name: meta.shortName || meta.longName || symbol,
    asset,
    price: meta.regularMarketPrice,
    change,
    changePct,
    open: null,
    high: meta.regularMarketDayHigh ?? null,
    low: meta.regularMarketDayLow ?? null,
    prev,
    volume: meta.regularMarketVolume ?? null,
    marketCap: null,
    bid: null,
    ask: null,
    yearHigh: null,
    yearLow: null,
    session: null,
  };
}

type OkxRow = {
  instId: string;
  last: string;
  open24h: string;
  high24h: string;
  low24h: string;
  volCcy24h: string;
  bidPx: string;
  askPx: string;
};

async function loadOkx(instIds: string[]): Promise<Quote[]> {
  const wanted = new Set(instIds);
  const payload = await getJson<{ data?: OkxRow[] }>(
    "https://www.okx.com/api/v5/market/tickers?instType=SPOT",
  );
  const byInst = new Map((payload.data ?? []).filter((row) => wanted.has(row.instId)).map((row) => [row.instId, row]));
  const quotes: Quote[] = [];
  for (const coin of CRYPTOS) {
    if (!wanted.has(coin.inst)) continue;
    const row = byInst.get(coin.inst);
    if (!row) continue;
    const price = num(row.last);
    const open = num(row.open24h);
    if (price === null) continue;
    const change = open ? price - open : 0;
    const changePct = open ? (change / open) * 100 : 0;
    quotes.push({
      id: coin.symbol,
      symbol: coin.symbol,
      name: coin.name,
      asset: "crypto",
      price,
      change,
      changePct,
      open,
      high: num(row.high24h),
      low: num(row.low24h),
      prev: open,
      volume: num(row.volCcy24h),
      marketCap: null,
      bid: num(row.bidPx),
      ask: num(row.askPx),
      yearHigh: null,
      yearLow: null,
      session: "24H",
    });
  }
  for (const inst of instIds) {
    if (CRYPTOS.some((coin) => coin.inst === inst)) continue;
    const row = byInst.get(inst);
    if (!row) continue;
    const symbol = inst.replace("-USDT", "");
    const price = num(row.last);
    const open = num(row.open24h);
    if (price === null) continue;
    const change = open ? price - open : 0;
    quotes.push({
      id: symbol,
      symbol,
      name: symbol,
      asset: "crypto",
      price,
      change,
      changePct: open ? (change / open) * 100 : 0,
      open,
      high: num(row.high24h),
      low: num(row.low24h),
      prev: open,
      volume: num(row.volCcy24h),
      marketCap: null,
      bid: num(row.bidPx),
      ask: num(row.askPx),
      yearHigh: null,
      yearLow: null,
      session: "24H",
    });
  }
  return quotes;
}

async function loadOneOkx(symbol: string): Promise<Quote | null> {
  const inst = `${symbol.replace(/USDT$/, "").replace(/-USD$/, "")}-USDT`;
  const payload = await getJson<{ data?: OkxRow[] }>(
    `https://www.okx.com/api/v5/market/ticker?instId=${encodeURIComponent(inst)}`,
  );
  const row = payload.data?.[0];
  if (!row?.last) return null;
  const price = num(row.last);
  const open = num(row.open24h);
  if (price === null) return null;
  const clean = inst.replace("-USDT", "");
  const known = CRYPTOS.find((coin) => coin.inst === inst);
  const change = open ? price - open : 0;
  return {
    id: known?.symbol ?? clean,
    symbol: known?.symbol ?? clean,
    name: known?.name ?? clean,
    asset: "crypto",
    price,
    change,
    changePct: open ? (change / open) * 100 : 0,
    open,
    high: num(row.high24h),
    low: num(row.low24h),
    prev: open,
    volume: num(row.volCcy24h),
    marketCap: null,
    bid: num(row.bidPx),
    ask: num(row.askPx),
    yearHigh: null,
    yearLow: null,
    session: "24H",
  };
}

let newsCache: { at: number; items: Headline[] } | null = null;

async function loadNews(): Promise<Headline[]> {
  if (newsCache && Date.now() - newsCache.at < 90_000) return newsCache.items;
  const xml = await getText(
    "https://feeds.finance.yahoo.com/rss/2.0/headline?s=AAPL,MSFT,NVDA,TSLA,BTC-USD,ETH-USD&region=US&lang=en-US",
  );
  const items = parseRss(xml);
  newsCache = { at: Date.now(), items };
  return items;
}

function orderQuotes(quotes: Quote[], symbols: string[]): Quote[] {
  const rank = new Map(symbols.map((symbol, index) => [symbol, index]));
  return [...quotes].sort((a, b) => (rank.get(a.symbol) ?? 999) - (rank.get(b.symbol) ?? 999));
}

export async function loadBoard(extra: Pin[]): Promise<Board> {
  const errors: string[] = [];
  const equitySymbols = [
    ...INDICES,
    ...EQUITIES,
    ...extra.filter((pin) => pin.asset !== "crypto").map((pin) => pin.symbol),
  ];
  const cryptoInst = [
    ...CRYPTOS.map((coin) => coin.inst),
    ...extra
      .filter((pin) => pin.asset === "crypto")
      .map((pin) => `${pin.symbol}-USDT`),
  ];

  const [equityResult, cryptoResult, newsResult] = await Promise.allSettled([
    loadCnbc(equitySymbols),
    loadOkx(cryptoInst),
    loadNews(),
  ]);

  let equities: Quote[] = [];
  let session = "";
  if (equityResult.status === "fulfilled") {
    equities = equityResult.value.quotes;
    session = equityResult.value.session;
  } else {
    errors.push("Equity feed delayed");
    const fallback = await Promise.allSettled(
      ["SPY", "QQQ", "AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "META", "TSLA", "AMD"].map((symbol) =>
        loadYahooQuote(symbol, "equity"),
      ),
    );
    equities = fallback.flatMap((item) => (item.status === "fulfilled" && item.value ? [item.value] : []));
  }

  let cryptos: Quote[] = [];
  if (cryptoResult.status === "fulfilled") cryptos = cryptoResult.value;
  else errors.push("Crypto feed delayed");

  const headlines = newsResult.status === "fulfilled" ? newsResult.value : [];
  if (newsResult.status === "rejected") errors.push("Headlines delayed");

  const quotes = [
    ...orderQuotes(
      equities.filter((quote) => quote.asset === "index"),
      [...INDICES],
    ),
    ...orderQuotes(
      equities.filter((quote) => quote.asset === "equity"),
      [...EQUITIES, ...extra.filter((pin) => pin.asset === "equity").map((pin) => pin.symbol)],
    ),
    ...orderQuotes(cryptos, [
      ...CRYPTOS.map((coin) => coin.symbol),
      ...extra.filter((pin) => pin.asset === "crypto").map((pin) => pin.symbol),
    ]),
  ];

  return {
    quotes,
    headlines,
    fetchedAt: new Date().toISOString(),
    session,
    errors,
  };
}

export async function findSymbol(query: string): Promise<Quote | null> {
  const symbol = query.trim().toUpperCase().replace(/[^A-Z0-9.^=-]/g, "").slice(0, 12);
  if (!symbol) return null;
  const known = CRYPTOS.find((coin) => coin.symbol === symbol || coin.inst.startsWith(`${symbol}-`));
  if (known || symbol.endsWith("USDT")) {
    const found = await loadOneOkx(known?.symbol ?? symbol.replace("USDT", ""));
    if (found) return found;
  }
  try {
    const { quotes } = await loadCnbc([symbol]);
    if (quotes[0]) return quotes[0];
  } catch {
    const yahoo = await loadYahooQuote(symbol, "equity").catch(() => null);
    if (yahoo) return yahoo;
  }
  return loadOneOkx(symbol).catch(() => null);
}

export async function loadSeries(symbol: string, asset: AssetClass): Promise<Series> {
  const yahoo = yahooSymbol(symbol, asset);
  const payload = await getJson<{
    chart?: {
      result?: {
        timestamp?: number[];
        indicators?: { quote?: { close?: (number | null)[] }[] };
      }[];
    };
  }>(
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahoo)}?interval=5m&range=1d`,
  );
  const result = payload.chart?.result?.[0];
  const times = result?.timestamp ?? [];
  const closes = result?.indicators?.quote?.[0]?.close ?? [];
  const points = times
    .map((t, index) => ({ t: t * 1000, c: closes[index] ?? Number.NaN }))
    .filter((point) => Number.isFinite(point.c));
  return { symbol, points };
}
