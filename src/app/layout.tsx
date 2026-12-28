import type { Metadata, Viewport } from "next";
import { shareImage } from "@/lib/brand";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "FLAK.IT", template: "%s · FLAK.IT" },
  description: "Creator pages that turn a post into a sale.",
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  openGraph: { siteName: "FLAK.IT", type: "website", images: [shareImage] },
  twitter: { card: "summary", images: [shareImage] },
};

export const viewport: Viewport = { themeColor: "#0c0a11", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
