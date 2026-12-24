import type { MetadataRoute } from "next";
import { siteInfo } from "@/lib/site-info";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: siteInfo.name,
    short_name: siteInfo.name,
    description: siteInfo.description,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
