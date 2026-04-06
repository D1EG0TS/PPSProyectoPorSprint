/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@exproof/types", "@exproof/schemas"],
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:3001/:path*",
      },
    ];
  },
};

module.exports = nextConfig;
