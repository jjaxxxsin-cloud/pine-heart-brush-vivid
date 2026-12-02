import { createServerFn } from "@tanstack/react-start";
import { findSymbol, loadBoard, loadSeries } from "./markets.fetch.ts";
import type { AssetClass, Pin } from "./markets.types.ts";

function cleanPins(input: unknown): Pin[] {
  const extra = input && typeof input === "object" && "extra" in input ? input.extra : [];
  if (!Array.isArray(extra)) return [];
  const pins: Pin[] = [];
  for (const item of extra) {
    if (!item || typeof item !== "object") continue;
    const symbol = String("symbol" in item ? item.symbol : "")
      .toUpperCase()
      .replace(/[^A-Z0-9.^=-]/g, "")
      .slice(0, 12);
    const asset = "asset" in item ? item.asset : "equity";
    if (!symbol) continue;
    if (asset !== "index" && asset !== "equity" && asset !== "crypto") continue;
    pins.push({ symbol, asset });
    if (pins.length >= 8) break;
  }
  return pins;
}

export const getBoard = createServerFn({ method: "POST" })
  .validator((input: { extra?: Pin[] }) => ({ extra: cleanPins(input) }))
  .handler(async ({ data }) => loadBoard(data.extra));

export const lookupSymbol = createServerFn({ method: "POST" })
  .validator((input: { query: string }) => {
    const query = String(input?.query ?? "")
      .toUpperCase()
      .replace(/[^A-Z0-9.^=-]/g, "")
      .slice(0, 12);
    if (!query) throw new Error("Enter a symbol");
    return { query };
  })
  .handler(async ({ data }) => findSymbol(data.query));

export const getSeries = createServerFn({ method: "POST" })
  .validator((input: { symbol: string; asset: AssetClass }) => {
    const symbol = String(input?.symbol ?? "")
      .toUpperCase()
      .replace(/[^A-Z0-9.^=-]/g, "")
      .slice(0, 12);
    const asset = input?.asset;
    if (!symbol || (asset !== "index" && asset !== "equity" && asset !== "crypto")) {
      throw new Error("Unknown symbol");
    }
    return { symbol, asset };
  })
  .handler(async ({ data }) => loadSeries(data.symbol, data.asset));
