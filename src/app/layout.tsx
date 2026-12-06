import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "TenderScout - win the tenders you qualify for", description: "Tender radar and bid assistant for Pakistani SMEs" };
const themeInit = `try{var t=localStorage.getItem("ts.theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t}catch(e){}`;
const toggle = `<button class="theme-t" title="Toggle dark / light" aria-label="Toggle dark or light mode" onclick="var d=document.documentElement,n=d.dataset.theme==='dark'?'light':'dark';d.dataset.theme=n;localStorage.setItem('ts.theme',n);this.textContent=n==='dark'?'☀':'☾'">◐</button>`;
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeInit }} /></head><body>{children}<div dangerouslySetInnerHTML={{ __html: toggle }} /></body></html>;
}
