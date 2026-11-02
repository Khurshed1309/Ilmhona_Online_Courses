/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Support server actions and external packages
  experimental: {
    serverComponentsExternalPackages: ['@prisma/client', 'bcryptjs']
  }
};

export default nextConfig;

