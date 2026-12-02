//#region node_modules/.nitro/vite/services/ssr/assets/markets.types-D-B6mC4A.js
var INDICES = [
	".SPX",
	".DJI",
	".IXIC",
	".RUT"
];
var EQUITIES = [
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
	"BA"
];
var CRYPTOS = [
	{
		symbol: "BTC",
		name: "Bitcoin",
		inst: "BTC-USDT"
	},
	{
		symbol: "ETH",
		name: "Ether",
		inst: "ETH-USDT"
	},
	{
		symbol: "SOL",
		name: "Solana",
		inst: "SOL-USDT"
	},
	{
		symbol: "XRP",
		name: "XRP",
		inst: "XRP-USDT"
	},
	{
		symbol: "DOGE",
		name: "Dogecoin",
		inst: "DOGE-USDT"
	},
	{
		symbol: "ADA",
		name: "Cardano",
		inst: "ADA-USDT"
	},
	{
		symbol: "AVAX",
		name: "Avalanche",
		inst: "AVAX-USDT"
	},
	{
		symbol: "LINK",
		name: "Chainlink",
		inst: "LINK-USDT"
	},
	{
		symbol: "DOT",
		name: "Polkadot",
		inst: "DOT-USDT"
	},
	{
		symbol: "LTC",
		name: "Litecoin",
		inst: "LTC-USDT"
	},
	{
		symbol: "BCH",
		name: "Bitcoin Cash",
		inst: "BCH-USDT"
	},
	{
		symbol: "ATOM",
		name: "Cosmos",
		inst: "ATOM-USDT"
	},
	{
		symbol: "SUI",
		name: "Sui",
		inst: "SUI-USDT"
	},
	{
		symbol: "PEPE",
		name: "Pepe",
		inst: "PEPE-USDT"
	}
];
var INDEX_YAHOO = {
	".SPX": "^GSPC",
	".DJI": "^DJI",
	".IXIC": "^IXIC",
	".RUT": "^RUT"
};
function yahooSymbol(symbol, asset) {
	if (asset === "index") return INDEX_YAHOO[symbol] ?? symbol;
	if (asset === "crypto") return `${symbol}-USD`;
	return symbol.replaceAll(".", "-");
}
function formatPrice(value) {
	if (!Number.isFinite(value)) return "—";
	const abs = Math.abs(value);
	const digits = abs >= 1 ? 2 : abs >= .01 ? 4 : 6;
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: "USD",
		minimumFractionDigits: digits,
		maximumFractionDigits: digits
	}).format(value);
}
function formatPctPoints(value) {
	if (!Number.isFinite(value)) return "—";
	const rounded = Number(value.toFixed(2));
	return `${rounded > 0 ? "+" : ""}${rounded.toFixed(2)}%`;
}
function formatChange(value) {
	if (!Number.isFinite(value)) return "—";
	return `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatPrice(Math.abs(value))}`;
}
function formatVolume(value) {
	if (value === null || !Number.isFinite(value)) return "—";
	const abs = Math.abs(value);
	if (abs >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
	if (abs >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
	if (abs >= 1e3) return `${(value / 1e3).toFixed(1)}k`;
	return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
}
function sessionLabel(session) {
	if (session === "REG_MKT") return "Market open";
	if (session === "PRE_MKT") return "Pre-market";
	if (session === "POST_MKT") return "After hours";
	if (session === "CLOSED") return "Market closed";
	if (!session) return "Session unknown";
	return session.replaceAll("_", " ").toLowerCase();
}
function toneFor(value) {
	if (!Number.isFinite(value) || Math.abs(value) < 1e-7) return "muted";
	return value > 0 ? "up" : "down";
}
//#endregion
export { formatPctPoints as a, sessionLabel as c, formatChange as i, toneFor as l, EQUITIES as n, formatPrice as o, INDICES as r, formatVolume as s, CRYPTOS as t, yahooSymbol as u };
