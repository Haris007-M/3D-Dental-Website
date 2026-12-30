import type { Metadata, Viewport } from "next";
import { Figtree, Quattrocento } from "next/font/google";
import "./globals.css";

const display = Quattrocento({ subsets: ["latin"], weight: ["400"], variable: "--font-quattrocento", display: "swap" });
const body = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });

export const metadata: Metadata = {
  title: "Dr Dent Clinic | Every reason to smile",
  description:
    "Check-ups, root canals, implants, braces, clear aligners, veneers and whitening at Dr Dent Clinic in F-10, Islamabad. Open 24 hours. Book a visit on WhatsApp.",
};

export const viewport: Viewport = { themeColor: "#a9dcde" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
