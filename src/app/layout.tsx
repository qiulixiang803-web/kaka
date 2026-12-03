import type { Metadata, Viewport } from "next";
import "lxgw-wenkai-webfont/lxgwwenkai-regular.css";
import "./globals.css";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = {
  title: "咔卡 Kaka · 饮食手帐",
  description: "拍一张，贴一页。只记录，不评判的饮食手帐。",
  appleWebApp: { capable: true, title: "咔卡", statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#FFF9F2",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
