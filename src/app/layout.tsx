import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "TenderScout - win the tenders you qualify for", description: "Tender radar and bid assistant for Pakistani SMEs" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
