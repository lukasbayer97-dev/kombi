import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { PageTransition } from "@/components/navigation/page-transition";
import { SiteHeader } from "@/components/navigation/site-header";
import { Sky } from "@/components/sky/sky";
import { Splash } from "@/components/splash/splash";
import "./globals.css";

const dmSans = localFont({
  src: "../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  weight: "100 1000",
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Kombi", template: "%s · Kombi" },
  description: "Outfits from the clothes you already own.",
};

export const viewport: Viewport = { themeColor: "#fafaf8" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={dmSans.variable} suppressHydrationWarning>
      <body className="relative isolate flex flex-col font-sans">
        <Splash />
        <Sky />
        <PageTransition header={<SiteHeader />}>{children}</PageTransition>
      </body>
    </html>
  );
}
