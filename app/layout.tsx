import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CoinLens · Tra cuu coin, tra bang USDT0 tren Tempo",
  description: "Tra cuu du lieu coin + giai thich tieng Viet, tra phi USDT0 tren Tempo.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
