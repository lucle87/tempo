"use client";

import { useEffect, useState } from "react";

function fmtBig(n: number | null): string {
  if (n === null || n === undefined) return "N/A";
  if (Math.abs(n) >= 1e12) return "$" + (n / 1e12).toFixed(2) + "T";
  if (Math.abs(n) >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
  if (Math.abs(n) >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
  return "$" + n.toLocaleString("en-US");
}

function fngColor(v: number): string {
  if (v >= 75) return "#6cf0c2";
  if (v >= 55) return "#9be36a";
  if (v >= 45) return "#e3d56a";
  if (v >= 25) return "#e3a36a";
  return "#ff7a7a";
}

export default function MarketSidebar({
  onPick,
}: {
  onPick: (q: string) => void;
}) {
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    fetch("/api/market")
      .then((r) => r.json())
      .then(setData)
      .catch(() => setErr(true));
  }, []);

  if (err) return null;

  return (
    <div className="side">
      {/* Trending */}
      <div className="card">
        <div className="cardh">🔥 Trending</div>
        {!data ? (
          <div className="muted">Dang tai…</div>
        ) : (
          data.trending.map((c: any) => (
            <button key={c.id} className="trow" onClick={() => onPick(c.id)}>
              {c.thumb && <img src={c.thumb} alt="" className="ticon" />}
              <span className="tname">{c.name}</span>
              <span className="tsym">{c.symbol}</span>
              {c.rank && <span className="trank">#{c.rank}</span>}
            </button>
          ))
        )}
      </div>

      {/* Global */}
      {data?.global && (
        <div className="card">
          <div className="cardh">🌐 Thi truong</div>
          <div className="grow">
            <span>Tong von hoa</span>
            <span className="gval">{fmtBig(data.global.totalMcap)}</span>
          </div>
          <div className="grow">
            <span>Doi 24h</span>
            <span
              className="gval"
              style={{
                color:
                  data.global.mcapChange24h >= 0 ? "#6cf0c2" : "#ff7a7a",
              }}
            >
              {data.global.mcapChange24h?.toFixed(2)}%
            </span>
          </div>
          <div className="grow">
            <span>BTC dominance</span>
            <span className="gval">{data.global.btcDom?.toFixed(1)}%</span>
          </div>
          <div className="grow">
            <span>ETH dominance</span>
            <span className="gval">{data.global.ethDom?.toFixed(1)}%</span>
          </div>
        </div>
      )}

      {/* Fear & Greed */}
      {data?.fng && (
        <div className="card">
          <div className="cardh">😱 Fear &amp; Greed</div>
          <div className="fng">
            <div
              className="fngnum"
              style={{ color: fngColor(data.fng.value) }}
            >
              {data.fng.value}
            </div>
            <div className="fnglabel">{data.fng.label}</div>
          </div>
        </div>
      )}
    </div>
  );
}
