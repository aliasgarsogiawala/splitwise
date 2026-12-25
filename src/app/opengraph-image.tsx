import { ImageResponse } from "next/og";
import { brand, site } from "@/lib/site";

export const alt = site.name;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        padding: 80,
        background: brand.yellow,
        color: brand.ink,
      }}
    >
      <div style={{ fontSize: 200, letterSpacing: -8, lineHeight: 1 }}>
        {site.name}
      </div>
      <div style={{ fontSize: 44, marginTop: 24 }}>{site.description}</div>
    </div>,
    size,
  );
}
