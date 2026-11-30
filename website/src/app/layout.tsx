import type { Metadata, Viewport } from "next";
import { Chakra_Petch, DotGothic16, Silkscreen } from "next/font/google";
import "./globals.css";
import { site } from "@/lib/site";

// pixel display face for headings, a techy sans for reading, and a pixel
// face with Japanese glyphs for the katakana accents
const display = Silkscreen({ variable: "--font-display", weight: ["400", "700"], subsets: ["latin"] });
const body = Chakra_Petch({ variable: "--font-body", weight: ["400", "500", "600", "700"], subsets: ["latin"] });
const jp = DotGothic16({ variable: "--font-jp", weight: "400", subsets: ["latin"], preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: `${site.name} — neon robot runner`,
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.author }],
  keywords: ["robot runner", "endless runner", "offline game", "neon arcade", "pixel art", "indie game", "android game", site.studio],
  icons: { icon: "/icon.png", apple: "/icon.png" },
  openGraph: {
    title: `${site.name} — neon robot runner`,
    description: site.description,
    url: site.url,
    siteName: site.name,
    images: [{ url: "/og.png", width: 1024, height: 500, alt: `${site.name}` }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — neon robot runner`,
    description: site.description,
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0f0c24",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${jp.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
