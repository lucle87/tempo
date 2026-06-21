// Goi Nansen API token-screener de lay du lieu smart money cho 1 token.
// Dung API key (credit free de test). Endpoint: POST /api/v1/token-screener
// Spec: https://docs.nansen.ai/first-api-call

type SmartMoneyInfo = {
  chain: string;
  symbol: string;
  netflow: number | null;       // mua - ban (USD), duong = SM dang gom
  buyVolume: number | null;
  sellVolume: number | null;
  volume: number | null;
  nofTraders: number | null;
  priceChange: number | null;
};

// Cac chain Nansen ho tro (loc bot cho gon).
const SUPPORTED = [
  "ethereum", "solana", "base", "bnb", "arbitrum", "polygon",
  "optimism", "avalanche", "tron", "sui", "ton", "mantle",
];

export async function fetchSmartMoney(symbol: string): Promise<SmartMoneyInfo | null> {
  const key = process.env.NANSEN_API_KEY;
  if (!key) return null;

  const body = {
    chains: SUPPORTED.slice(0, 5), // toi da 5 chain moi request
    timeframe: "7d",
    pagination: { page: 1, per_page: 20 },
    filters: {
      token_symbol: symbol.toUpperCase(),
      trader_type: "sm", // chi smart money
      include_stablecoins: false,
    },
    order_by: [{ field: "volume", direction: "DESC" }],
  };

  let res: Response;
  try {
    res = await fetch("https://api.nansen.ai/api/v1/token-screener", {
      method: "POST",
      headers: {
        apiKey: key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch {
    return null;
  }

  if (!res.ok) {
    // 402/403/429... -> bo qua, app van chay voi data CoinGecko
    return null;
  }

  let json: any;
  try {
    json = await res.json();
  } catch {
    return null;
  }

  const rows: any[] = json?.data || [];
  if (!rows.length) return null;

  // Lay dong co volume lon nhat (token chinh).
  const r = rows[0];
  return {
    chain: r.chain || "",
    symbol: r.token_symbol || symbol.toUpperCase(),
    netflow: r.netflow ?? null,
    buyVolume: r.buy_volume ?? null,
    sellVolume: r.sell_volume ?? null,
    volume: r.volume ?? null,
    nofTraders: r.nof_traders ?? null,
    priceChange: r.price_change ?? null,
  };
}

function fmtUsd(n: number | null): string {
  if (n === null || n === undefined) return "N/A";
  const sign = n < 0 ? "-" : "";
  const a = Math.abs(n);
  if (a >= 1e9) return sign + "$" + (a / 1e9).toFixed(2) + "B";
  if (a >= 1e6) return sign + "$" + (a / 1e6).toFixed(2) + "M";
  if (a >= 1e3) return sign + "$" + (a / 1e3).toFixed(2) + "K";
  return sign + "$" + a.toFixed(0);
}

// Tao text mo ta smart money de hien + cho Groq tham khao.
export function smartMoneyLines(sm: SmartMoneyInfo | null): string {
  if (!sm) return "";
  const trend =
    sm.netflow === null ? "khong ro"
    : sm.netflow > 0 ? "DANG GOM (netflow duong)"
    : sm.netflow < 0 ? "DANG XA (netflow am)"
    : "can bang";
  return [
    `SMART MONEY (Nansen, 7 ngay, chain ${sm.chain}):`,
    `  Xu huong:    ${trend}`,
    `  Netflow:     ${fmtUsd(sm.netflow)}`,
    `  Mua / Ban:   ${fmtUsd(sm.buyVolume)} / ${fmtUsd(sm.sellVolume)}`,
    `  Tong volume: ${fmtUsd(sm.volume)}`,
    `  So trader:   ${sm.nofTraders ?? "N/A"}`,
  ].join("\n");
}
