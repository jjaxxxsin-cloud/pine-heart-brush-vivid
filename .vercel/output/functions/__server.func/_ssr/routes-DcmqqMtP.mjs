import { i as __toESM } from "../_runtime.mjs";
import { b as require_jsx_runtime, q as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as formatPctPoints, c as sessionLabel, i as formatChange, l as toneFor, n as EQUITIES, o as formatPrice, r as INDICES, s as formatVolume, t as CRYPTOS } from "./markets.types-D-B6mC4A.mjs";
import { a as lookupSymbol, i as getSeries, n as Route, r as getBoard } from "./router-Cd6sza_E.mjs";
import { a as ResponsiveContainer, i as Area, n as YAxis, o as Tooltip, r as XAxis, t as AreaChart } from "../_libs/recharts+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-DcmqqMtP.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var REFRESH_MS = 8e3;
var CORE = /* @__PURE__ */ new Set([
	...INDICES,
	...EQUITIES,
	...CRYPTOS.map((coin) => coin.symbol)
]);
function MarketsDesk({ initial }) {
	const [board, setBoard] = (0, import_react.useState)(initial);
	const [pins, setPins] = (0, import_react.useState)([]);
	const [pinsReady, setPinsReady] = (0, import_react.useState)(false);
	const [selectedId, setSelectedId] = (0, import_react.useState)(".SPX");
	const [query, setQuery] = (0, import_react.useState)("");
	const [lookupError, setLookupError] = (0, import_react.useState)("");
	const [looking, setLooking] = (0, import_react.useState)(false);
	const [feedError, setFeedError] = (0, import_react.useState)("");
	const [series, setSeries] = (0, import_react.useState)(null);
	const [equitySort, setEquitySort] = (0, import_react.useState)(null);
	const [cryptoSort, setCryptoSort] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		try {
			const saved = localStorage.getItem("quay-pins");
			if (saved) {
				const parsed = JSON.parse(saved);
				if (Array.isArray(parsed)) setPins(parsed.slice(0, 8));
			}
		} catch {}
		setPinsReady(true);
	}, []);
	(0, import_react.useEffect)(() => {
		if (pinsReady) localStorage.setItem("quay-pins", JSON.stringify(pins));
	}, [pins, pinsReady]);
	const pinKey = pins.map((pin) => `${pin.asset}:${pin.symbol}`).join("|");
	(0, import_react.useEffect)(() => {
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
		run();
		const timer = setInterval(() => void run(), REFRESH_MS);
		return () => {
			cancel = true;
			clearInterval(timer);
		};
	}, [
		pinsReady,
		pinKey,
		pins
	]);
	const quotes = board.quotes;
	const selected = quotes.find((quote) => quote.id === selectedId) ?? quotes[0] ?? null;
	(0, import_react.useEffect)(() => {
		if (!selected) return;
		let cancel = false;
		const run = async () => {
			try {
				const next = await getSeries({ data: {
					symbol: selected.symbol,
					asset: selected.asset
				} });
				if (!cancel) setSeries(next);
			} catch {
				if (!cancel) setSeries({
					symbol: selected.symbol,
					points: []
				});
			}
		};
		run();
		const timer = setInterval(() => void run(), 3e4);
		return () => {
			cancel = true;
			clearInterval(timer);
		};
	}, [selected?.symbol, selected?.asset]);
	const needle = query.trim().toLowerCase();
	const matches = (quote) => !needle || quote.symbol.toLowerCase().includes(needle) || quote.name.toLowerCase().includes(needle);
	const indices = quotes.filter((quote) => quote.asset === "index");
	const equities = sortQuotes(quotes.filter((quote) => quote.asset === "equity" && matches(quote)), equitySort);
	const cryptos = sortQuotes(quotes.filter((quote) => quote.asset === "crypto" && matches(quote)), cryptoSort);
	const clock = formatClock(board.fetchedAt);
	const tape = (0, import_react.useMemo)(() => [...quotes, ...quotes], [quotes]);
	async function onLookup(event) {
		event.preventDefault();
		const typed = query.trim().toUpperCase();
		if (!typed) return;
		const local = quotes.find((quote) => quote.symbol.toUpperCase() === typed || quote.id.toUpperCase() === typed);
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
			setPins((current) => current.some((pin) => pin.symbol === found.symbol) || CORE.has(found.symbol) ? current : [...current, {
				symbol: found.symbol,
				asset: found.asset
			}].slice(-8));
			setBoard((current) => ({
				...current,
				quotes: current.quotes.some((quote) => quote.id === found.id) ? current.quotes : [...current.quotes, found]
			}));
			setSelectedId(found.id);
			setQuery("");
		} catch {
			setLookupError("Lookup failed. Try again.");
		} finally {
			setLooking(false);
		}
	}
	function removePin(symbol) {
		setPins((current) => current.filter((pin) => pin.symbol !== symbol));
		setBoard((current) => ({
			...current,
			quotes: current.quotes.filter((quote) => CORE.has(quote.symbol) || quote.symbol !== symbol)
		}));
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "min-h-dvh overflow-x-hidden bg-bg text-fg",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-fg font-mono text-base font-medium text-bg",
							children: "Q"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-3xl font-medium tracking-tight sm:text-4xl",
							children: "Quay"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-sm text-muted",
							children: "Live stocks and crypto"
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "sm:text-right",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "inline-flex items-center gap-2 text-sm text-fg",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "live-dot h-2 w-2 rounded-full bg-up",
								"aria-hidden": "true"
							}), sessionLabel(board.session)]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 font-mono text-xs tabular-nums text-muted",
							children: [clock ? `${clock} ET` : "Syncing", " · refreshes every 8s"]
						})]
					})]
				}),
				board.errors.length > 0 || feedError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "rounded-lg border border-line bg-surface px-4 py-3 text-sm text-muted",
					children: feedError || board.errors.join(" · ")
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "w-full max-w-full overflow-hidden rounded-lg border border-line bg-surface",
					"aria-hidden": "true",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "tape-track flex py-2",
						children: tape.map((quote, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex shrink-0 items-baseline gap-2 px-4 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium",
									children: quote.symbol.replace(".", "")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono tabular-nums",
									children: formatPrice(quote.price)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `font-mono tabular-nums ${toneClass(toneFor(quote.changePct))}`,
									children: formatPctPoints(quote.changePct)
								})
							]
						}, `${quote.id}-${index}`))
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
					"aria-label": "Indices",
					className: "grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4",
					children: indices.map((quote) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setSelectedId(quote.id),
						"aria-pressed": selected?.id === quote.id,
						className: `min-w-0 rounded-xl border p-4 text-left transition-colors duration-150 ${selected?.id === quote.id ? "border-fg bg-surface" : "border-line bg-surface hover:bg-elevated"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block text-xs text-muted",
								children: quote.name
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-2 block truncate font-mono text-lg font-medium tabular-nums sm:text-2xl",
								children: formatPrice(quote.price)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `mt-1 block font-mono text-sm tabular-nums ${toneClass(toneFor(quote.changePct))}`,
								children: [
									formatChange(quote.change),
									" ",
									formatPctPoints(quote.changePct)
								]
							})
						]
					}, quote.id))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid min-w-0 items-start gap-4 lg:grid-cols-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
						className: "order-1 flex min-w-0 flex-col gap-4 lg:order-2 lg:col-span-2 lg:sticky lg:top-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("article", {
							className: "rounded-xl border border-line bg-surface p-4",
							children: selected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-lg font-medium",
										children: selected.symbol.replace(".", "")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-sm text-muted",
										children: selected.name
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-right",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-2xl font-medium tabular-nums",
											children: formatPrice(selected.price)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: `font-mono text-sm tabular-nums ${toneClass(toneFor(selected.changePct))}`,
											children: [
												formatChange(selected.change),
												" ",
												formatPctPoints(selected.changePct)
											]
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-2 text-xs text-subtle",
									children: [
										selected.asset === "crypto" ? "24 hour change" : "Session change",
										" ·",
										" ",
										selected.asset === "crypto" ? "USDT book" : "USD"
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceChart, {
									points: series?.symbol === selected.symbol ? series.points : [],
									up: selected.changePct >= 0
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
									className: "mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
											label: "Open",
											value: selected.open === null ? "—" : formatPrice(selected.open)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
											label: "Previous",
											value: selected.prev === null ? "—" : formatPrice(selected.prev)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
											label: "High",
											value: selected.high === null ? "—" : formatPrice(selected.high)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
											label: "Low",
											value: selected.low === null ? "—" : formatPrice(selected.low)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
											label: "Volume",
											value: formatVolume(selected.volume)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
											label: selected.marketCap ? "Market cap" : selected.bid ? "Bid / ask" : "Year range",
											value: selected.marketCap ? selected.marketCap : selected.bid && selected.ask ? `${formatPrice(selected.bid)} / ${formatPrice(selected.ask)}` : selected.yearLow && selected.yearHigh ? `${formatPrice(selected.yearLow)} – ${formatPrice(selected.yearHigh)}` : "—"
										})
									]
								}),
								!CORE.has(selected.symbol) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => removePin(selected.symbol),
									className: "mt-4 h-11 text-sm text-muted transition-colors duration-150 hover:text-fg",
									children: ["Remove ", selected.symbol]
								}) : null
							] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: "Waiting for the first print."
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "rounded-xl border border-line bg-surface p-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-medium",
								children: "New on the tape"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
								className: "mt-3 flex flex-col gap-3",
								children: board.headlines.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
									className: "text-sm text-muted",
									children: "Headlines will show when the feed answers."
								}) : board.headlines.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "border-b border-line pb-3 last:border-0 last:pb-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
										href: item.link,
										target: "_blank",
										rel: "noreferrer",
										className: "text-sm text-fg transition-colors duration-150 hover:text-accent",
										children: item.title
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-xs text-subtle",
										children: [item.source, item.time ? ` · ${item.time} ET` : ""]
									})]
								}, item.link))
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "order-2 flex min-w-0 flex-col gap-4 lg:order-1 lg:col-span-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								onSubmit: onLookup,
								className: "flex flex-col gap-2 sm:flex-row",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex min-w-0 flex-1 flex-col gap-1 text-xs text-muted",
									children: ["Symbol", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										value: query,
										onChange: (event) => setQuery(event.target.value),
										placeholder: "Filter or look up PLTR, IWM, BONK",
										className: "h-11 w-full min-w-0 rounded-sm border border-line bg-surface px-3 text-base text-fg",
										autoCapitalize: "characters",
										autoCorrect: "off",
										spellCheck: false,
										suppressHydrationWarning: true
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									disabled: looking,
									className: "h-11 rounded-sm bg-fg px-4 text-sm font-medium text-bg transition-colors duration-150 disabled:opacity-60 sm:mt-5",
									children: looking ? "Looking" : "Look up"
								})]
							}),
							lookupError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-down",
								children: lookupError
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuoteTable, {
								title: "Equities",
								hint: "US session",
								quotes: equities,
								selectedId: selected?.id ?? "",
								sort: equitySort,
								onSort: setEquitySort,
								onSelect: setSelectedId
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuoteTable, {
								title: "Crypto",
								hint: "24 hour",
								quotes: cryptos,
								selectedId: selected?.id ?? "",
								sort: cryptoSort,
								onSort: setCryptoSort,
								onSelect: setSelectedId
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
					className: "border-t border-line pt-4 text-xs leading-normal text-subtle",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Equities and indices come from the public CNBC quote feed. Crypto is the OKX spot book, quoted in USDT. Intraday charts and headlines come from Yahoo Finance. Feeds refresh on this page about every 8 seconds. This is market information, not a brokerage, and a print can lag or drop out." })
				})
			]
		})
	});
}
function Stat({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
		className: "text-xs text-subtle",
		children: label
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
		className: "font-mono tabular-nums",
		children: value
	})] });
}
function sortQuotes(quotes, sort) {
	if (!sort) return quotes;
	const sign = sort.dir === "asc" ? 1 : -1;
	return [...quotes].sort((a, b) => {
		const av = a[sort.key];
		const bv = b[sort.key];
		if (typeof av === "string" && typeof bv === "string") return av.localeCompare(bv) * sign;
		return ((Number(av) || 0) - (Number(bv) || 0)) * sign;
	});
}
function QuoteTable({ title, hint, quotes, selectedId, sort, onSort, onSelect }) {
	function toggle(key) {
		if (!sort || sort.key !== key) onSort({
			key,
			dir: key === "symbol" ? "asc" : "desc"
		});
		else if (sort.dir === "desc") onSort({
			key,
			dir: "asc"
		});
		else onSort(null);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "min-w-0 rounded-xl border border-line bg-surface p-4",
		"aria-label": title,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-2 flex items-baseline justify-between gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-base font-medium",
				children: title
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-subtle",
				children: hint
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "overflow-x-auto",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
				className: "w-full min-w-[36rem] border-collapse text-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("caption", {
						className: "sr-only",
						children: title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-line text-xs text-subtle",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SortHead, {
								label: "Symbol",
								sortKey: "symbol",
								sort,
								onToggle: toggle,
								align: "left"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SortHead, {
								label: "Last",
								sortKey: "price",
								sort,
								onToggle: toggle
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SortHead, {
								label: "Change",
								sortKey: "changePct",
								sort,
								onToggle: toggle
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SortHead, {
								label: "Volume",
								sortKey: "volume",
								sort,
								onToggle: toggle
							})
						]
					}) }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: quotes.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						colSpan: 4,
						className: "px-3 py-6 text-sm text-muted",
						children: "Nothing matches that filter."
					}) }) : quotes.map((quote) => {
						const active = quote.id === selectedId;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							onClick: () => onSelect(quote.id),
							className: `cursor-pointer border-b border-line transition-colors duration-150 last:border-0 ${active ? "bg-elevated" : "hover:bg-elevated"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("th", {
									scope: "row",
									className: "px-3 py-3 text-left font-medium",
									children: [quote.symbol, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mt-0.5 block text-xs font-normal text-subtle",
										children: quote.name
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-3 text-right font-mono tabular-nums",
									children: formatPrice(quote.price)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: `px-3 py-3 text-right font-mono tabular-nums ${toneClass(toneFor(quote.changePct))}`,
									children: formatPctPoints(quote.changePct)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-3 text-right font-mono tabular-nums text-muted",
									children: formatVolume(quote.volume)
								})
							]
						}, quote.id);
					}) })
				]
			})
		})]
	});
}
function SortHead({ label, sortKey, sort, onToggle, align = "right" }) {
	const active = sort?.key === sortKey;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
		scope: "col",
		className: align === "left" ? "text-left" : "text-right",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: () => onToggle(sortKey),
			className: `inline-flex h-11 items-center px-3 text-xs font-medium text-subtle transition-colors duration-150 hover:text-fg ${align === "right" ? "ml-auto" : ""}`,
			children: [label, active ? sort.dir === "asc" ? " ↑" : " ↓" : ""]
		})
	});
}
function PriceChart({ points, up }) {
	const [ready, setReady] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => setReady(true), []);
	if (!ready) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-56" });
	if (points.length < 2) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "flex h-56 items-center text-sm text-muted",
		children: "No intraday prints yet."
	});
	const color = up ? "var(--color-up)" : "var(--color-down)";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "mt-3 h-56",
		role: "img",
		"aria-label": "Intraday price",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
			width: "100%",
			height: "100%",
			initialDimension: {
				width: 480,
				height: 224
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AreaChart, {
				data: points,
				margin: {
					top: 8,
					right: 4,
					left: 0,
					bottom: 0
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
						dataKey: "t",
						tickFormatter: (value) => new Intl.DateTimeFormat("en-US", {
							hour: "numeric",
							minute: "2-digit",
							timeZone: "America/New_York"
						}).format(value),
						tick: {
							fill: "var(--color-muted)",
							fontSize: 12
						},
						tickLine: false,
						axisLine: false,
						minTickGap: 28
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
						domain: ["dataMin", "dataMax"],
						tickFormatter: (value) => formatPrice(value),
						tick: {
							fill: "var(--color-muted)",
							fontSize: 12
						},
						tickLine: false,
						axisLine: false,
						width: 72
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {
						content: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartTip, {}),
						wrapperStyle: { outline: "none" },
						contentStyle: {
							background: "transparent",
							border: "none",
							padding: 0
						}
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Area, {
						type: "linear",
						dataKey: "c",
						stroke: color,
						fill: color,
						fillOpacity: .16,
						strokeWidth: 1.75,
						dot: false,
						isAnimationActive: false
					})
				]
			})
		})
	});
}
function ChartTip({ active, payload }) {
	const point = payload?.[0]?.payload;
	if (!active || !point) return null;
	const when = new Intl.DateTimeFormat("en-US", {
		hour: "numeric",
		minute: "2-digit",
		timeZone: "America/New_York"
	}).format(point.t);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-sm border border-line bg-elevated px-3 py-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "text-xs text-muted",
			children: [when, " ET"]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "font-mono text-sm tabular-nums text-fg",
			children: formatPrice(point.c)
		})]
	});
}
function formatClock(iso) {
	const time = Date.parse(iso);
	if (!Number.isFinite(time)) return "";
	return new Intl.DateTimeFormat("en-US", {
		hour: "numeric",
		minute: "2-digit",
		second: "2-digit",
		timeZone: "America/New_York"
	}).format(time);
}
function toneClass(tone) {
	if (tone === "up") return "text-up";
	if (tone === "down") return "text-down";
	return "text-muted";
}
function Home() {
	const initial = Route.useLoaderData();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MarketsDesk, { initial });
}
//#endregion
export { Home as component };
