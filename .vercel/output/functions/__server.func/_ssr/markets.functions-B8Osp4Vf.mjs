import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
import { n as EQUITIES, r as INDICES, t as CRYPTOS, u as yahooSymbol } from "./markets.types-D-B6mC4A.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/markets.functions-B8Osp4Vf.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var CNBC = "https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol";
var UA = {
	"user-agent": "Mozilla/5.0",
	accept: "application/json"
};
function num(value) {
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value !== "string") return null;
	const cleaned = value.replace(/,/g, "").replace(/%/g, "").trim();
	if (!cleaned) return null;
	const parsed = Number(cleaned);
	return Number.isFinite(parsed) ? parsed : null;
}
async function getText(url) {
	const response = await fetch(url, {
		headers: UA,
		signal: AbortSignal.timeout(9e3)
	});
	if (!response.ok) throw new Error(`${response.status}`);
	return response.text();
}
async function getJson(url) {
	const text = await getText(url);
	return JSON.parse(text);
}
function decode(value) {
	return value.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&/g, "&").replace(/</g, "<").replace(/>/g, ">").replace(/"/g, "\"").replace(/&#39;|'/g, "'").trim();
}
function parseRss(xml) {
	const formatter = new Intl.DateTimeFormat("en-US", {
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
		timeZone: "America/New_York"
	});
	return xml.split("<item>").slice(1, 9).map((block) => {
		const take = (tag) => {
			const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
			return match ? decode(match[1]) : "";
		};
		const title = take("title");
		const link = take("link");
		const pub = take("pubDate");
		const parsed = pub ? Date.parse(pub) : NaN;
		return {
			title,
			link,
			source: "Yahoo Finance",
			time: Number.isFinite(parsed) ? formatter.format(parsed) : null
		};
	}).filter((item) => item.title && item.link.startsWith("http"));
}
async function loadCnbc(symbols) {
	const unique = [...new Set(symbols)];
	const rows = (await getJson(`${CNBC}?symbols=${encodeURIComponent(unique.join("|"))}&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json`)).FormattedQuoteResult?.FormattedQuote ?? [];
	const quotes = [];
	let session = "";
	for (const row of rows) {
		if (!row.symbol || !row.last) continue;
		const extended = row.curmktstatus && row.curmktstatus !== "REG_MKT" ? row.ExtendedMktQuote : void 0;
		const price = num(extended?.last ?? row.last);
		const change = num(extended?.change ?? row.change) ?? 0;
		const changePct = num(extended?.change_pct ?? row.change_pct) ?? 0;
		if (price === null) continue;
		if (!session && row.curmktstatus) session = row.curmktstatus;
		const asset = INDICES.includes(row.symbol) ? "index" : "equity";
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
			session: row.curmktstatus ?? null
		});
	}
	return {
		quotes,
		session
	};
}
async function loadYahooQuote(symbol, asset) {
	const yahoo = yahooSymbol(symbol, asset);
	const meta = (await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahoo)}?interval=1d&range=5d`)).chart?.result?.[0]?.meta;
	if (!meta?.regularMarketPrice) return null;
	const prev = meta.chartPreviousClose ?? meta.previousClose ?? null;
	const change = prev ? meta.regularMarketPrice - prev : 0;
	const changePct = prev ? change / prev * 100 : 0;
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
		session: null
	};
}
async function loadOkx(instIds) {
	const wanted = new Set(instIds);
	const payload = await getJson("https://www.okx.com/api/v5/market/tickers?instType=SPOT");
	const byInst = new Map((payload.data ?? []).filter((row) => wanted.has(row.instId)).map((row) => [row.instId, row]));
	const quotes = [];
	for (const coin of CRYPTOS) {
		if (!wanted.has(coin.inst)) continue;
		const row = byInst.get(coin.inst);
		if (!row) continue;
		const price = num(row.last);
		const open = num(row.open24h);
		if (price === null) continue;
		const change = open ? price - open : 0;
		const changePct = open ? change / open * 100 : 0;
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
			session: "24H"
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
			changePct: open ? change / open * 100 : 0,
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
			session: "24H"
		});
	}
	return quotes;
}
async function loadOneOkx(symbol) {
	const inst = `${symbol.replace(/USDT$/, "").replace(/-USD$/, "")}-USDT`;
	const row = (await getJson(`https://www.okx.com/api/v5/market/ticker?instId=${encodeURIComponent(inst)}`)).data?.[0];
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
		changePct: open ? change / open * 100 : 0,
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
		session: "24H"
	};
}
var newsCache = null;
async function loadNews() {
	if (newsCache && Date.now() - newsCache.at < 9e4) return newsCache.items;
	const items = parseRss(await getText("https://feeds.finance.yahoo.com/rss/2.0/headline?s=AAPL,MSFT,NVDA,TSLA,BTC-USD,ETH-USD&region=US&lang=en-US"));
	newsCache = {
		at: Date.now(),
		items
	};
	return items;
}
function orderQuotes(quotes, symbols) {
	const rank = new Map(symbols.map((symbol, index) => [symbol, index]));
	return [...quotes].sort((a, b) => (rank.get(a.symbol) ?? 999) - (rank.get(b.symbol) ?? 999));
}
async function loadBoard(extra) {
	const errors = [];
	const equitySymbols = [
		...INDICES,
		...EQUITIES,
		...extra.filter((pin) => pin.asset !== "crypto").map((pin) => pin.symbol)
	];
	const cryptoInst = [...CRYPTOS.map((coin) => coin.inst), ...extra.filter((pin) => pin.asset === "crypto").map((pin) => `${pin.symbol}-USDT`)];
	const [equityResult, cryptoResult, newsResult] = await Promise.allSettled([
		loadCnbc(equitySymbols),
		loadOkx(cryptoInst),
		loadNews()
	]);
	let equities = [];
	let session = "";
	if (equityResult.status === "fulfilled") {
		equities = equityResult.value.quotes;
		session = equityResult.value.session;
	} else {
		errors.push("Equity feed delayed");
		equities = (await Promise.allSettled([
			"SPY",
			"QQQ",
			"AAPL",
			"MSFT",
			"NVDA",
			"AMZN",
			"GOOGL",
			"META",
			"TSLA",
			"AMD"
		].map((symbol) => loadYahooQuote(symbol, "equity")))).flatMap((item) => item.status === "fulfilled" && item.value ? [item.value] : []);
	}
	let cryptos = [];
	if (cryptoResult.status === "fulfilled") cryptos = cryptoResult.value;
	else errors.push("Crypto feed delayed");
	const headlines = newsResult.status === "fulfilled" ? newsResult.value : [];
	if (newsResult.status === "rejected") errors.push("Headlines delayed");
	return {
		quotes: [
			...orderQuotes(equities.filter((quote) => quote.asset === "index"), [...INDICES]),
			...orderQuotes(equities.filter((quote) => quote.asset === "equity"), [...EQUITIES, ...extra.filter((pin) => pin.asset === "equity").map((pin) => pin.symbol)]),
			...orderQuotes(cryptos, [...CRYPTOS.map((coin) => coin.symbol), ...extra.filter((pin) => pin.asset === "crypto").map((pin) => pin.symbol)])
		],
		headlines,
		fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
		session,
		errors
	};
}
async function findSymbol(query) {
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
async function loadSeries(symbol, asset) {
	const yahoo = yahooSymbol(symbol, asset);
	const result = (await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahoo)}?interval=5m&range=1d`)).chart?.result?.[0];
	const times = result?.timestamp ?? [];
	const closes = result?.indicators?.quote?.[0]?.close ?? [];
	return {
		symbol,
		points: times.map((t, index) => ({
			t: t * 1e3,
			c: closes[index] ?? NaN
		})).filter((point) => Number.isFinite(point.c))
	};
}
function cleanPins(input) {
	const extra = input && typeof input === "object" && "extra" in input ? input.extra : [];
	if (!Array.isArray(extra)) return [];
	const pins = [];
	for (const item of extra) {
		if (!item || typeof item !== "object") continue;
		const symbol = String("symbol" in item ? item.symbol : "").toUpperCase().replace(/[^A-Z0-9.^=-]/g, "").slice(0, 12);
		const asset = "asset" in item ? item.asset : "equity";
		if (!symbol) continue;
		if (asset !== "index" && asset !== "equity" && asset !== "crypto") continue;
		pins.push({
			symbol,
			asset
		});
		if (pins.length >= 8) break;
	}
	return pins;
}
var getBoard_createServerFn_handler = createServerRpc({
	id: "38a6b82adb0f94f822ba1ae223fcb51378bac3d1c1aadebebda7dba520830d03",
	name: "getBoard",
	filename: "src/lib/markets.functions.ts"
}, (opts) => getBoard.__executeServer(opts));
var getBoard = createServerFn({ method: "POST" }).validator((input) => ({ extra: cleanPins(input) })).handler(getBoard_createServerFn_handler, async ({ data }) => loadBoard(data.extra));
var lookupSymbol_createServerFn_handler = createServerRpc({
	id: "993e5d1f549afc65515950c69896d3f43e85bf64df360823d79ceb17f3106ad0",
	name: "lookupSymbol",
	filename: "src/lib/markets.functions.ts"
}, (opts) => lookupSymbol.__executeServer(opts));
var lookupSymbol = createServerFn({ method: "POST" }).validator((input) => {
	const query = String(input?.query ?? "").toUpperCase().replace(/[^A-Z0-9.^=-]/g, "").slice(0, 12);
	if (!query) throw new Error("Enter a symbol");
	return { query };
}).handler(lookupSymbol_createServerFn_handler, async ({ data }) => findSymbol(data.query));
var getSeries_createServerFn_handler = createServerRpc({
	id: "29ab2ff41f2954d1729362acaf29456046895bcc31d1ac9c0196410209c2af5b",
	name: "getSeries",
	filename: "src/lib/markets.functions.ts"
}, (opts) => getSeries.__executeServer(opts));
var getSeries = createServerFn({ method: "POST" }).validator((input) => {
	const symbol = String(input?.symbol ?? "").toUpperCase().replace(/[^A-Z0-9.^=-]/g, "").slice(0, 12);
	const asset = input?.asset;
	if (!symbol || asset !== "index" && asset !== "equity" && asset !== "crypto") throw new Error("Unknown symbol");
	return {
		symbol,
		asset
	};
}).handler(getSeries_createServerFn_handler, async ({ data }) => loadSeries(data.symbol, data.asset));
//#endregion
export { getBoard_createServerFn_handler, getSeries_createServerFn_handler, lookupSymbol_createServerFn_handler };
