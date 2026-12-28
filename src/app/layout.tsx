import type { Metadata, Viewport } from "next";
import { AppProvider } from "@/components/AppProvider";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "BachatBite — Deal Bandit Takeout Optimizer",
  description:
    "Find the lowest-cost takeout deal across Pakistan. Catch hidden fees, match your bank cards locally with zero card numbers, and compare pickup vs delivery.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "BachatBite",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#245746",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#eef2f0] text-[#242a28]">
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
