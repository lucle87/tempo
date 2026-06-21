// Cau hinh mang va token cho Tempo.
// Mac dinh chay mainnet. Doi NETWORK=testnet trong .env de test an toan truoc.

export type NetworkName = "mainnet" | "testnet";

export const NETWORK: NetworkName =
  (process.env.NEXT_PUBLIC_TEMPO_NETWORK as NetworkName) || "mainnet";

type NetworkConfig = {
  chainId: number;
  chainIdHex: string;
  name: string;
  rpcHttp: string;
  rpcWs: string;
  explorer: string;
  // Token dung de thu phi (currency cua MPP charge).
  // Mainnet: USDT0. Testnet: pathUSD (lay tu faucet).
  payToken: {
    symbol: string;
    address: `0x${string}`;
    decimals: number;
  };
  // Co phai testnet khong (truyen vao mppx).
  testnet: boolean;
};

// USDT0 mainnet: da verify tu Token List Registry chinh thuc (tokenlist.tempo.xyz/list/4217).
// pathUSD testnet: dia chi predeploy genesis tu docs.
export const CONFIG: Record<NetworkName, NetworkConfig> = {
  mainnet: {
    chainId: 4217,
    chainIdHex: "0x1079",
    name: "Tempo Mainnet",
    rpcHttp: "https://rpc.tempo.xyz",
    rpcWs: "wss://rpc.tempo.xyz",
    explorer: "https://explore.tempo.xyz",
    payToken: {
      symbol: "USDT0",
      address: "0x20c00000000000000000000014f22ca97301eb73",
      decimals: 6,
    },
    testnet: false,
  },
  testnet: {
    chainId: 42431,
    chainIdHex: "0xa5bf",
    name: "Tempo Testnet (Moderato)",
    rpcHttp: "https://rpc.moderato.tempo.xyz",
    rpcWs: "wss://rpc.moderato.tempo.xyz",
    explorer: "https://explore.testnet.tempo.xyz",
    payToken: {
      symbol: "pathUSD",
      address: "0x20c0000000000000000000000000000000000000",
      decimals: 6,
    },
    testnet: true,
  },
};

export const active = CONFIG[NETWORK];

// Gia ban cho moi lan gen anh (don vi: token, vd "0.05" = 5 cent).
export const PRICE_PER_IMAGE = process.env.NEXT_PUBLIC_PRICE_PER_IMAGE || "0.05";

// Vi cua ban nhan tien (recipient). PHAI dien trong .env.
// Dung NEXT_PUBLIC_ de CA client (trinh duyet) doc duoc, fallback sang ban server.
export const RECIPIENT_ADDRESS = (process.env.NEXT_PUBLIC_RECIPIENT_ADDRESS ||
  process.env.RECIPIENT_ADDRESS ||
  "0x0000000000000000000000000000000000000000") as `0x${string}`;
