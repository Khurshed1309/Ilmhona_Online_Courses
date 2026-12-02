/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [{
      source: '/student/lesson/stepik-58852-lesson-:number(\\d+)',
      destination: '/student/lesson/python-:number',
      permanent: true,
    }];
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Content-Security-Policy', value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none'" },
      ],
    }, {
      source: '/api/:path*',
      headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
    }, {
      source: '/:area(teacher|account|design|login|register)/:path*',
      headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
    }];
  },
  reactStrictMode: true,
  serverExternalPackages: ['@prisma/client', 'bcryptjs'],
};

export default nextConfig;
