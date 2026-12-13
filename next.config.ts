import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Sitio estático para AWS Amplify Hosting: "npm run build" genera la carpeta out/
  output: "export",
  // /login -> /login/index.html (lo que esperan los hostings estáticos)
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
