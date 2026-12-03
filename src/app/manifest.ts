import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "咔卡 Kaka · 饮食手帐",
    short_name: "咔卡",
    description: "拍一张，贴一页。只记录，不评判的饮食手帐。",
    start_url: "/",
    display: "standalone",
    background_color: "#FFF9F2",
    theme_color: "#FFF9F2",
    orientation: "portrait",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
