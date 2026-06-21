# CoinLens — Tra cuu coin, tra phi USDT0 tren Tempo

App Next.js: user nhap ten coin, tra mot khoan nho bang **USDT0 tren Tempo Mainnet** vao vi ban, server lay du lieu tu **CoinGecko** + giai thich bang **tieng Viet (Groq)**, tra ve kem receipt thanh toan on-chain.

Nham cong dong crypto Viet Nam (directory MPP hien khong co gi tieng Viet). Chi cung cap THONG TIN, khong khuyen nghi mua/ban.

## Luong

```
User nhap ten coin
  -> client goi POST /api/analyze qua mppx
  -> server tra 402 (so tien + dia chi nhan)
  -> mppx (client) tu ky + tra USDT0 + goi lai
  -> server: CoinGecko (du lieu) + Groq (giai thich tieng Viet)
  -> tra ket qua + Payment-Receipt
```

## Cai dat

```bash
npm install
cp .env.example .env
# Dien RECIPIENT_ADDRESS = vi cua ban; GROQ_API_KEY de giai thich tieng Viet
npm run dev
```

## Chi phi backend

| Viec | Ton tien? |
|---|---|
| Du lieu coin (CoinGecko public API) | Mien phi (co rate limit) |
| Giai thich tieng Viet (Groq) | Free tier / rat re |

Backend gan nhu $0 o quy mo demo.

## Cau hinh (.env)

| Bien | Bat buoc | Y nghia |
|---|---|---|
| `RECIPIENT_ADDRESS` | **Co** | Vi ban nhan USDT0 |
| `NEXT_PUBLIC_TEMPO_NETWORK` | mac dinh mainnet | `mainnet` / `testnet` |
| `NEXT_PUBLIC_PRICE_PER_IMAGE` | mac dinh 0.05 | Gia moi lan tra cuu |
| `GROQ_API_KEY` | Khong | Groq key. De trong -> chi hien du lieu, phan giai thich la placeholder |
| `FEE_PAYER_PRIVATE_KEY` | Khong | Vi tra gas ho user |
| `MPP_SECRET_KEY` | Khong | Secret ky challenge (set co dinh khi deploy) |

## Mang (da verify)

| | Mainnet | Testnet |
|---|---|---|
| Chain ID | 4217 | 42431 |
| RPC | https://rpc.tempo.xyz | https://rpc.moderato.tempo.xyz |
| Token | USDT0 0x20c0...eb73 | pathUSD 0x20c0...0000 |

## QUAN TRONG truoc khi chay that

1. **Test testnet truoc.** Doi `NEXT_PUBLIC_TEMPO_NETWORK=testnet`, lay pathUSD tu faucet, test bang 2 vi cua ban. Moi lan test mainnet ton USDT0 that.
2. **GROQ_API_KEY** lay free tai console.groq.com.
3. **CoinGecko free co rate limit** (~10-30 req/phut). Demo thi du; chay that nhieu nguoi can goi CoinGecko qua MPP (coingecko.mpp.paywithlocus.com) hoac dung key tra phi.
4. **mppx con moi** — sau npm install, doi chieu docs (docs.stripe.com/payments/machine/mpp, mpp.dev) va chinh route/component neu ten ham doi.
5. **Validate TS:** `npx tsc --noEmit` o may ban.

## Khong khuyen nghi dau tu

App chi mo ta + giai thich so lieu khach quan. Khong dua tin hieu mua/ban, khong du doan gia. Day la lua chon co y: tu van giao dich = rui ro phap ly + LLM khong du doan duoc thi truong.

## Thang than

App tao giao dich thanh toan that tren Tempo, dung de demo + hoc luong MPP + lam danh thiep. Du lieu CoinGecko la commodity (ai cung goi duoc); diem rieng duy nhat la giai thich tieng Viet cho cong dong VN. De co nguoi dung that, ban can cong dong VN that su can cong cu nay - phan do nam ngoai code.
