import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Universal CRM SaaS — Project Blueprint v1.1 UI",
  description:
    "Multi-tenant CRM SaaS platform with Meta Lead Ads sync, Speed-to-Lead SLAs, WhatsApp follow-up, and Super Admin module governance.",
  manifest: "/manifest.webmanifest"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
