/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@exproof/types", "@exproof/schemas", "@exproof/ui"],
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
};

module.exports = nextConfig;
