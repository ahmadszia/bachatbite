import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Matchly — Find the right person",
  description: "Enter your requirements and discover the closest people for your brief.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
