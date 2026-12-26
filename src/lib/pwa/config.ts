import { siteInfo } from "@/lib/site-info";

// Shared by manifest, metadata and install banner.
export const PWA_CONFIG = {
  name: siteInfo.name,
  shortName: siteInfo.name,
  description: siteInfo.description,
  startUrl: "/",
  backgroundColor: "#ffffff",
  themeColor: "#ffffff",
} as const;
