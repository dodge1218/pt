import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-12-12");
  return [
    { url: "https://prooft.vercel.app/", lastModified, changeFrequency: "monthly", priority: 1 },
    { url: "https://prooft.vercel.app/demo", lastModified, changeFrequency: "monthly", priority: 0.8 },
  ];
}
