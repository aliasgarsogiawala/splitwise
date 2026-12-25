import type { MetadataRoute } from "next";
import { brand, site } from "./site";

export function manifest(
  name: string,
  startUrl: string,
): MetadataRoute.Manifest {
  return {
    id: startUrl,
    name,
    short_name: name,
    description: site.description,
    start_url: startUrl,
    scope: "/",
    display: "standalone",
    background_color: brand.yellow,
    theme_color: brand.yellow,
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

export function manifestResponse(name: string, startUrl: string) {
  return Response.json(manifest(name, startUrl), {
    headers: { "Content-Type": "application/manifest+json" },
  });
}
