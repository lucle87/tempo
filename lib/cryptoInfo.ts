// Lop lay du lieu coin tu CoinGecko (free public API) + giai thich tieng Viet bang Groq.
// QUAN TRONG: chi cung cap THONG TIN. Khong dua khuyen nghi mua/ban.

type CoinData = {
  id: string;
  symbol: string;
  name: string;
  rank: number | null;
  priceUsd: number | null;
  marketCap: number | null;
  fdv: number | null;
  vol24h: number | null;
  high24h: number | null;
  low24h: number | null;
  change24h: number | null;
  change7d: number | null;
  change14d: number | null;
  change30d: number | null;
  change1y: number | null;
  ath: number | null;
  athChange: number | null;
  athDate: string | null;
  atl: number | null;
  atlChange: number | null;
  circulating: number | null;
  totalSupply: number | null;
  maxSupply: number | null;
  homepage: string | null;
  categories: string[];
  description: string | null;
};

async function resolveCoinId(query: string): Promise<string | null> {
  const res = await fetch(
    `https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(query)}`,
    { headers: { accept: "application/json" } }
  );
  if (!res.ok) return null;
  const data = await res.json();
  const first = data?.coins?.[0];
  return first?.id || null;
}

export async function fetchCoin(query: string): Promise<CoinData> {
  const id = await resolveCoinId(query.trim());
  if (!id) {
    throw new Error(`Khong tim thay coin: "${query}".`);
  }

  const res = await fetch(
    `https://api.coingecko.com/api/v3/coins/${id}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`,
    { headers: { accept: "application/json" } }
  );
  if (!res.ok) {
    throw new Error(`CoinGecko loi ${res.status}.`);
  }
  const d = await res.json();
  const m = d?.market_data || {};

  // Lay mo ta tieng Anh, cat ngan de lam ngu lieu cho Groq.
  const descRaw = (d?.description?.en || "").replace(/<[^>]*>/g, "").trim();

  return {
    id: d.id,
    symbol: (d.symbol || "").toUpperCase(),
    name: d.name || id,
    rank: d.market_cap_rank ?? null,
    priceUsd: m.current_price?.usd ?? null,
    marketCap: m.market_cap?.usd ?? null,
    fdv: m.fully_diluted_valuation?.usd ?? null,
    vol24h: m.total_volume?.usd ?? null,
    high24h: m.high_24h?.usd ?? null,
    low24h: m.low_24h?.usd ?? null,
    change24h: m.price_change_percentage_24h ?? null,
    change7d: m.price_change_percentage_7d ?? null,
    change14d: m.price_change_percentage_14d ?? null,
    change30d: m.price_change_percentage_30d ?? null,
    change1y: m.price_change_percentage_1y ?? null,
    ath: m.ath?.usd ?? null,
    athChange: m.ath_change_percentage?.usd ?? null,
    athDate: m.ath_date?.usd ? m.ath_date.usd.slice(0, 10) : null,
    atl: m.atl?.usd ?? null,
    atlChange: m.atl_change_percentage?.usd ?? null,
    circulating: m.circulating_supply ?? null,
    totalSupply: m.total_supply ?? null,
    maxSupply: m.max_supply ?? null,
    homepage: d.links?.homepage?.[0] || null,
    categories: (d.categories || []).filter(Boolean).slice(0, 5),
    description: descRaw ? descRaw.slice(0, 1500) : null,
  };
}

function fmt(n: number | null, prefix = "", digits = 2): string {
  if (n === null || n === undefined) return "N/A";
  if (Math.abs(n) >= 1e9) return prefix + (n / 1e9).toFixed(2) + "B";
  if (Math.abs(n) >= 1e6) return prefix + (n / 1e6).toFixed(2) + "M";
  if (Math.abs(n) >= 1e3) return prefix + (n / 1e3).toFixed(2) + "K";
  return prefix + n.toLocaleString("en-US", { maximumFractionDigits: digits });
}

function pct(n: number | null): string {
  if (n === null || n === undefined) return "N/A";
  const s = n >= 0 ? "+" : "";
  return s + n.toFixed(2) + "%";
}

// Bang du lieu goc, day du hon.
export function dataLines(c: CoinData): string {
  const lines = [
    `${c.name} (${c.symbol})  ·  hang #${c.rank ?? "N/A"}`,
    c.categories.length ? `Nhom: ${c.categories.join(", ")}` : "",
    ``,
    `Gia hien tai:   ${fmt(c.priceUsd, "$", 6)}`,
    `Cao/Thap 24h:   ${fmt(c.high24h, "$", 6)} / ${fmt(c.low24h, "$", 6)}`,
    ``,
    `Von hoa:        ${fmt(c.marketCap, "$")}  (hang #${c.rank ?? "N/A"})`,
    `FDV:            ${fmt(c.fdv, "$")}`,
    `Volume 24h:     ${fmt(c.vol24h, "$")}`,
    ``,
    `Bien dong gia:`,
    `  24h: ${pct(c.change24h)}   7d: ${pct(c.change7d)}   14d: ${pct(c.change14d)}`,
    `  30d: ${pct(c.change30d)}   1y: ${pct(c.change1y)}`,
    ``,
    `ATH: ${fmt(c.ath, "$", 6)} (${pct(c.athChange)}, ${c.athDate ?? "N/A"})`,
    `ATL: ${fmt(c.atl, "$", 8)} (${pct(c.atlChange)})`,
    ``,
    `Nguon cung:`,
    `  Luu hanh:  ${fmt(c.circulating)} ${c.symbol}`,
    `  Tong:      ${fmt(c.totalSupply)} ${c.symbol}`,
    `  Toi da:    ${c.maxSupply ? fmt(c.maxSupply) + " " + c.symbol : "Khong gioi han"}`,
  ];
  return lines.filter((l) => l !== "").join("\n");
}

export async function explainVietnamese(c: CoinData, smartMoney = ""): Promise<string> {
  const groqKey = process.env.GROQ_API_KEY;
  const facts = dataLines(c);

  if (!groqKey) {
    return `[CHE DO TEST - chua co GROQ_API_KEY]\n\nNoi giai thich tieng Viet se hien o day.\nDien GROQ_API_KEY trong .env de bat.`;
  }

  const prompt = [
    "Ban la chuyen gia phan tich du an crypto, viet cho cong dong Viet Nam.",
    "Dua tren SO LIEU va MO TA duoi day, viet mot ban phan tich CHI TIET bang TIENG VIET,",
    "co cau truc ro rang theo cac muc sau (dung dung tieu de co dau ## ):",
    "",
    "## Tong quan du an",
    "Giai thich du an la gi, ra doi khi nao, giai quyet van de gi, cong nghe/diem dac trung. Viet 3-5 cau day du.",
    "",
    "## Vi the thi truong",
    "Phan tich hang, von hoa, FDV, volume noi len dieu gi ve quy mo va thanh khoan cua du an.",
    "",
    "## Dien bien gia",
    "Doc cac muc bien dong 24h/7d/14d/30d/1y -> mo ta xu huong gan day va dai han mot cach khach quan.",
    "",
    "## ATH / ATL va nguon cung",
    "Phan tich gia hien tai so voi dinh (ATH) va day (ATL), va y nghia cua co che nguon cung (lam phat hay gioi han).",
    "",
    (smartMoney ? "## Smart Money (Nansen)\nDua tren du lieu smart money duoi day, mo ta cac trader/quy thong minh dang gom hay xa token nay, va dieu do noi len gi mot cach khach quan. KHONG suy ra khuyen nghi mua/ban.\n" : ""),
    "## Diem dang luu y",
    "3-4 gach dau dong ve cac diem khach quan dang chu y (rui ro, dac diem rieng, dieu can theo doi). KHONG khuyen nghi mua/ban.",
    "",
    "YEU CAU:",
    "- Viet day du, sau sac, KHONG tom tat qua so sai. Moi muc it nhat vai cau.",
    "- TUYET DOI KHONG khuyen nghi mua/ban/giu, khong du doan gia tuong lai.",
    "- Chi mo ta va giai thich khach quan.",
    "- Ket thuc bang dung cau: 'Day la thong tin tham khao, khong phai loi khuyen dau tu.'",
    "",
    "--- SO LIEU ---",
    facts,
    smartMoney ? "\n--- SMART MONEY (Nansen) ---\n" + smartMoney : "",
    "",
    c.description ? "--- MO TA DU AN (tieng Anh, de tham khao) ---\n" + c.description : "",
  ].join("\n");

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${groqKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
      max_tokens: 1800,
    }),
  });

  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Groq loi ${res.status}: ${t.slice(0, 150)}`);
  }
  const data = await res.json();
  const out = data?.choices?.[0]?.message?.content;
  if (!out) throw new Error("Groq khong tra ve noi dung.");
  return out.trim();
}
