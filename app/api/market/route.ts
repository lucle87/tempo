// Du lieu thi truong chung (mien phi, khong tinh phi): trending, global, fear&greed.
// Goi server-side de tranh CORS + an key (neu sau nay dung).

import { NextRequest } from "next/server";

export const revalidate = 60; // cache 60s

async function safeJson(url: string) {
  try {
    const r = await fetch(url, { headers: { accept: "application/json" }, next: { revalidate: 60 } });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

export async function GET(_req: NextRequest) {
  const [trendingRaw, globalRaw, fngRaw] = await Promise.all([
    safeJson("https://api.coingecko.com/api/v3/search/trending"),
    safeJson("https://api.coingecko.com/api/v3/global"),
    safeJson("https://api.alternative.me/fng/?limit=1"),
  ]);

  // Trending: 7 coin
  const trending =
    trendingRaw?.coins?.slice(0, 7).map((x: any) => ({
      id: x.item?.id,
      name: x.item?.name,
      symbol: (x.item?.symbol || "").toUpperCase(),
      rank: x.item?.market_cap_rank ?? null,
      thumb: x.item?.thumb || null,
    })) || [];

  // Global
  const g = globalRaw?.data;
  const global = g
    ? {
        totalMcap: g.total_market_cap?.usd ?? null,
        mcapChange24h: g.market_cap_change_percentage_24h_usd ?? null,
        btcDom: g.market_cap_percentage?.btc ?? null,
        ethDom: g.market_cap_percentage?.eth ?? null,
        activeCoins: g.active_cryptocurrencies ?? null,
      }
    : null;

  // Fear & Greed
  const f = fngRaw?.data?.[0];
  const fng = f
    ? { value: Number(f.value), label: f.value_classification }
    : null;

  return Response.json({ trending, global, fng });
}
