"use client";

import { useState } from "react";
import { active, PRICE_PER_IMAGE, RECIPIENT_ADDRESS } from "@/lib/tempo";
import MarketSidebar from "./MarketSidebar";

function getProvider(): any {
  if (typeof window === "undefined") return null;
  const w = window as any;
  return w.okxwallet || w.ethereum || null;
}

// ERC-20 transfer ABI (TIP-20 tuong thich).
const ERC20_ABI = [
  {
    name: "transfer",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

export default function CryptoInfo() {
  const [account, setAccount] = useState<`0x${string}` | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<string | null>(null);

  async function connect() {
    setError(null);
    const provider = getProvider();
    if (!provider) {
      setError("Khong tim thay vi. Cai OKX Wallet (hoac MetaMask) truoc.");
      return;
    }
    try {
      await provider.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: active.chainIdHex,
            chainName: active.name,
            rpcUrls: [active.rpcHttp],
            nativeCurrency: { name: "USD", symbol: "USD", decimals: 18 },
            blockExplorerUrls: [active.explorer],
          },
        ],
      });
      const accounts: string[] = await provider.request({
        method: "eth_requestAccounts",
      });
      setAccount(accounts[0] as `0x${string}`);
    } catch (e: any) {
      setError(e?.message || "Khong ket noi duoc vi.");
    }
  }

  async function run() {
    return runWith(query);
  }

  async function runWith(q: string) {
    if (!account) {
      setError("Hay ket noi vi truoc.");
      return;
    }
    if (!q.trim()) {
      setError("Hay nhap ten coin.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    setReceipt(null);
    setStatus("");

    try {
      const { createWalletClient, createPublicClient, custom, http, parseUnits } =
        await import("viem");
      const { tempoChain } = await import("@/lib/chain");
      const { active: act } = await import("@/lib/tempo");

      const provider = getProvider();

      // Dam bao dang dung dung mang Tempo.
      try {
        await provider.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: active.chainIdHex }],
        });
      } catch {
        // neu chua co mang thi them
        await provider.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: active.chainIdHex,
              chainName: active.name,
              rpcUrls: [active.rpcHttp],
              nativeCurrency: { name: "USD", symbol: "USD", decimals: 18 },
              blockExplorerUrls: [active.explorer],
            },
          ],
        });
      }

      const walletClient = createWalletClient({
        account,
        chain: tempoChain,
        transport: custom(provider),
      });

      // Doc phi tu chain de tranh loi "gas price less than basefee".
      const pub = createPublicClient({ chain: tempoChain, transport: http(act.rpcHttp) });
      let feeOverrides: any = {};
      try {
        // Doc base fee tu block moi nhat va dat maxFeePerGas cao han han (x3)
        // de tranh fail "gas price less than basefee" du vi tu chon muc thap.
        const block = await pub.getBlock();
        const base = block.baseFeePerGas ?? parseUnits("20", 9);
        const priority = parseUnits("2", 9); // 2 gwei tip
        feeOverrides = {
          maxFeePerGas: base * 3n + priority,
          maxPriorityFeePerGas: priority,
        };
      } catch {
        // fallback: mot muc cao an toan
        feeOverrides = {
          maxFeePerGas: parseUnits("80", 9),
          maxPriorityFeePerGas: parseUnits("2", 9),
        };
      }

      const amount = parseUnits(PRICE_PER_IMAGE, active.payToken.decimals);

      setStatus("Vui long xac nhan thanh toan trong vi…");
      const txHash = await walletClient.writeContract({
        address: active.payToken.address,
        abi: ERC20_ABI,
        functionName: "transfer",
        args: [RECIPIENT_ADDRESS, amount],
        gas: 120000n,
        ...feeOverrides,
      });

      setReceipt(txHash);
      setStatus("Da gui thanh toan, dang tra cuu du lieu…");

      // Gui txHash cho server de verify + tra du lieu.
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, txHash, from: account }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Co loi xay ra.");
      } else {
        setResult(data);
      }
    } catch (e: any) {
      const msg = e?.shortMessage || e?.message || "Thanh toan that bai.";
      setError(msg);
    } finally {
      setLoading(false);
      setStatus("");
    }
  }

  function pickFromSidebar(q: string) {
    setQuery(q);
    // chay ngay neu da ket noi vi
    setTimeout(() => {
      if (account) runWith(q);
    }, 0);
  }

  return (
    <div className="wrap">

      <header className="head">
        <div className="mark">B</div>
        <div>
          <h1>CoinLens</h1>
          <p className="sub">
            Tra cuu coin, giai thich tieng Viet · {PRICE_PER_IMAGE}{" "}
            {active.payToken.symbol}/lan tren {active.name}
          </p>
        </div>
        <button className="conn" onClick={connect}>
          {account
            ? account.slice(0, 6) + "…" + account.slice(-4)
            : "Ket noi vi"}
        </button>
      </header>

      <div className="layout">
      <div className="maincol">
      <div className="panel">
        <input
          className="prompt"
          placeholder="Nhap ten coin... vd: bitcoin, ethereum, solana"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && run()}
        />
        <button className="go" disabled={!account || loading} onClick={run}>
          {loading
            ? status || "Dang xu ly…"
            : `Tra cuu · ${PRICE_PER_IMAGE} ${active.payToken.symbol}`}
        </button>
        {!account && <p className="hint">Ket noi vi truoc de bat dau.</p>}
      </div>

      {error && <div className="err">{error}</div>}

      {result && (
        <div className="result">
          <pre className="data">{result.data}</pre>
          {result.smartMoney && (
            <pre className="data sm">{result.smartMoney}</pre>
          )}
          <div className="summary">
            {result.explain.split("\n").map((line: string, i: number) => {
              const t = line.trim();
              if (t.startsWith("## ")) {
                return (
                  <div key={i} className="sumh">
                    {t.replace(/^##\s+/, "")}
                  </div>
                );
              }
              if (t === "") return <div key={i} className="sumgap" />;
              return (
                <div key={i} className="sumline">
                  {t.replace(/^[-*]\s+/, "• ")}
                </div>
              );
            })}
          </div>
          {result.homepage && (
            <a className="rec" href={result.homepage} target="_blank" rel="noreferrer">
              Trang chu du an ↗
            </a>
          )}
          {receipt && (
            <a
              className="rec"
              href={`${active.explorer}/tx/${receipt}`}
              target="_blank"
              rel="noreferrer"
              style={{ marginLeft: 16 }}
            >
              Giao dich thanh toan ↗
            </a>
          )}
        </div>
      )}

      </div>
      <MarketSidebar onPick={pickFromSidebar} />
      </div>

      <footer className="foot">
        Thanh toan settle on-chain tren {active.name}. Du lieu: CoinGecko ·
        giai thich: Groq. Day la thong tin tham khao, khong phai loi khuyen dau tu.
      </footer>
    </div>
  );
}
