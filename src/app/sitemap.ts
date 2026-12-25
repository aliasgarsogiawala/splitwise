import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  // Add each public page here.
  return [{ url: site.url, lastModified: new Date() }];
}
