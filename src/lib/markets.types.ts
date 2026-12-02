export type AssetClass = "index" | "equity" | "crypto";

export type Quote = {
  id: string;
  symbol: string;
  name: string;
  asset: AssetClass;
  price: number;
  change: number;
  changePct: number;
  open: number | null;
  high: number | null;
  low: number | null;
  prev: number | null;
  volume: number | null;
  marketCap: string | null;
  bid: number | null;
  ask: number | null;
  yearHigh: number | null;
  yearLow: number | null;
  session: string | null;
};

export type Headline = {
  title: string;
  link: string;
  source: string;
  time: string | null;
};

export type Board = {
  quotes: Quote[];
  headlines: Headline[];
  fetchedAt: string;
  session: string;
  errors: string[];
};

export type Series = {
  symbol: string;
  points: { t: number; c: number }[];
};

export type Pin = { symbol: string; asset: AssetClass };

export const INDICES = [".SPX", ".DJI", ".IXIC", ".RUT"] as const;

export const EQUITIES = [
  "SPY",
  "QQQ",
  "DIA",
  "IWM",
  "GLD",
  "AAPL",
  "MSFT",
  "NVDA",
  "AMZN",
  "GOOGL",
  "META",
  "TSLA",
  "AVGO",
  "BRK.B",
  "JPM",
  "LLY",
  "V",
  "UNH",
  "XOM",
  "MA",
  "COST",
  "NFLX",
  "AMD",
  "CRM",
  "ORCL",
  "BAC",
  "WMT",
  "JNJ",
  "HD",
  "PG",
  "KO",
  "DIS",
  "GE",
  "CAT",
  "BA",
] as const;

export const CRYPTOS: { symbol: string; name: string; inst: string }[] = [
  { symbol: "BTC", name: "Bitcoin", inst: "BTC-USDT" },
  { symbol: "ETH", name: "Ether", inst: "ETH-USDT" },
  { symbol: "SOL", name: "Solana", inst: "SOL-USDT" },
  { symbol: "XRP", name: "XRP", inst: "XRP-USDT" },
  { symbol: "DOGE", name: "Dogecoin", inst: "DOGE-USDT" },
  { symbol: "ADA", name: "Cardano", inst: "ADA-USDT" },
  { symbol: "AVAX", name: "Avalanche", inst: "AVAX-USDT" },
  { symbol: "LINK", name: "Chainlink", inst: "LINK-USDT" },
  { symbol: "DOT", name: "Polkadot", inst: "DOT-USDT" },
  { symbol: "LTC", name: "Litecoin", inst: "LTC-USDT" },
  { symbol: "BCH", name: "Bitcoin Cash", inst: "BCH-USDT" },
  { symbol: "ATOM", name: "Cosmos", inst: "ATOM-USDT" },
  { symbol: "SUI", name: "Sui", inst: "SUI-USDT" },
  { symbol: "PEPE", name: "Pepe", inst: "PEPE-USDT" },
];

const INDEX_YAHOO: Record<string, string> = {
  ".SPX": "^GSPC",
  ".DJI": "^DJI",
  ".IXIC": "^IXIC",
  ".RUT": "^RUT",
};

export function yahooSymbol(symbol: string, asset: AssetClass): string {
  if (asset === "index") return INDEX_YAHOO[symbol] ?? symbol;
  if (asset === "crypto") return `${symbol}-USD`;
  return symbol.replaceAll(".", "-");
}

export function formatPrice(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const digits = abs >= 1 ? 2 : abs >= 0.01 ? 4 : 6;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatPctPoints(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const rounded = Number(value.toFixed(2));
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded.toFixed(2)}%`;
}

export function formatChange(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${formatPrice(Math.abs(value))}`;
}

export function formatVolume(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
}

export function sessionLabel(session: string): string {
  if (session === "REG_MKT") return "Market open";
  if (session === "PRE_MKT") return "Pre-market";
  if (session === "POST_MKT") return "After hours";
  if (session === "CLOSED") return "Market closed";
  if (!session) return "Session unknown";
  return session.replaceAll("_", " ").toLowerCase();
}

export function toneFor(value: number): "up" | "down" | "muted" {
  if (!Number.isFinite(value) || Math.abs(value) < 0.0000001) return "muted";
  return value > 0 ? "up" : "down";
}
