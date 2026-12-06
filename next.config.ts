import type { NextConfig } from "next";
const base = process.env.PAGES_BASE || "";
const nextConfig: NextConfig = { output: "export", basePath: base, trailingSlash: true, images: { unoptimized: true }, env: { NEXT_PUBLIC_BASE: base } };
export default nextConfig;
