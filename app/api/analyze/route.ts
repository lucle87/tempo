// Route phan tich coin: nhan txHash, verify giao dich da tra dung tien, roi tra data + giai thich.
// Khong dung mppx nua - verify thanh toan bang viem truc tiep cho chac chan voi vi browser.

import { NextRequest } from "next/server";
import { createPublicClient, http, parseUnits, decodeFunctionData } from "viem";
import { active, PRICE_PER_IMAGE, RECIPIENT_ADDRESS } from "@/lib/tempo";
import { tempoChain } from "@/lib/chain";
import { fetchCoin, dataLines, explainVietnamese } from "@/lib/cryptoInfo";
import { fetchSmartMoney, smartMoneyLines } from "@/lib/nansen";

const publicClient = createPublicClient({
  chain: tempoChain,
  transport: http(active.rpcHttp),
});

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

// Chong dung lai 1 txHash nhieu lan (luu tam trong RAM; production nen dung DB).
const usedTx = new Set<string>();

export async function POST(request: NextRequest) {
  let query = "";
  let txHash = "";
  try {
    const body = await request.json();
    query = (body?.query || "").toString().slice(0, 60);
    txHash = (body?.txHash || "").toString();
  } catch {
    return Response.json({ error: "Body khong hop le." }, { status: 400 });
  }

  if (!query.trim()) {
    return Response.json({ error: "Hay nhap ten coin." }, { status: 400 });
  }
  if (!txHash || !txHash.startsWith("0x")) {
    return Response.json({ error: "Thieu txHash thanh toan." }, { status: 402 });
  }
  if (usedTx.has(txHash.toLowerCase())) {
    return Response.json({ error: "Giao dich nay da duoc dung." }, { status: 409 });
  }

  // ===== Verify thanh toan =====
  try {
    const receipt = await publicClient.waitForTransactionReceipt({
      hash: txHash as `0x${string}`,
      timeout: 60_000,
    });
    if (receipt.status !== "success") {
      return Response.json({ error: "Giao dich that bai on-chain." }, { status: 402 });
    }

    const tx = await publicClient.getTransaction({ hash: txHash as `0x${string}` });

    // Phai goi dung hop dong token thu phi.
    if ((tx.to || "").toLowerCase() !== active.payToken.address.toLowerCase()) {
      return Response.json({ error: "Sai token thanh toan." }, { status: 402 });
    }

    // Giai ma input -> kiem tra to = recipient va amount >= gia.
    const decoded = decodeFunctionData({ abi: ERC20_ABI, data: tx.input });
    const toAddr = (decoded.args[0] as string).toLowerCase();
    const amount = decoded.args[1] as bigint;
    const need = parseUnits(PRICE_PER_IMAGE, active.payToken.decimals);

    if (decoded.functionName !== "transfer") {
      return Response.json({ error: "Giao dich khong phai transfer." }, { status: 402 });
    }
    if (toAddr !== RECIPIENT_ADDRESS.toLowerCase()) {
      return Response.json({ error: "Tien khong gui dung dia chi nhan." }, { status: 402 });
    }
    if (amount < need) {
      return Response.json({ error: "So tien thanh toan chua du." }, { status: 402 });
    }

    usedTx.add(txHash.toLowerCase());
  } catch (err: any) {
    return Response.json(
      { error: "Khong verify duoc thanh toan: " + (err?.shortMessage || err?.message || "") },
      { status: 402 }
    );
  }

  // ===== Da tra tien -> tra data =====
  try {
    const coin = await fetchCoin(query);
    // Lay smart money tu Nansen song song (neu co key); loi thi bo qua.
    const sm = await fetchSmartMoney(coin.symbol).catch(() => null);
    const smText = smartMoneyLines(sm);
    const data = dataLines(coin);
    const explain = await explainVietnamese(coin, smText);
    return Response.json({
      name: coin.name,
      symbol: coin.symbol,
      data,
      smartMoney: smText || null,
      explain,
      homepage: coin.homepage,
    });
  } catch (err: any) {
    return Response.json(
      { error: err?.message || "Loi lay du lieu." },
      { status: 502 }
    );
  }
}
