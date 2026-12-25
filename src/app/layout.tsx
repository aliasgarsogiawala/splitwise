import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { Providers } from "@/components/providers";
import { brand, site } from "@/lib/site";
import "./globals.css";

const body = Archivo({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description,
  manifest: "/app.webmanifest",
  appleWebApp: { title: site.name },
  // Amounts and dates aren't phone numbers.
  formatDetection: { telephone: false, date: false, address: false },
  openGraph: {
    type: "website",
    siteName: site.name,
    title: site.name,
    description: site.description,
  },
};

export const viewport: Viewport = {
  themeColor: brand.yellow,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={body.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
