/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  // Photo and logo uploads go through server actions (images are capped at 3 MB in src/lib/images.ts).
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
};

export default nextConfig;
