// Dinh nghia Tempo chain cho viem (dung o client de switch/add network).
import { defineChain } from "viem";
import { active } from "./tempo";

export const tempoChain = defineChain({
  id: active.chainId,
  name: active.name,
  nativeCurrency: { name: "USD", symbol: "USD", decimals: 18 },
  rpcUrls: {
    default: { http: [active.rpcHttp], webSocket: [active.rpcWs] },
  },
  blockExplorers: {
    default: { name: "Tempo Explorer", url: active.explorer },
  },
  testnet: active.testnet,
});
