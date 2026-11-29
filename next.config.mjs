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
    return [
      { source: '/api/auth/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
      { source: '/reset-password', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] },
      { source: '/google-account', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] },
    ];
  },
  reactStrictMode: true,
  serverExternalPackages: ['@prisma/client', 'bcryptjs'],
};

export default nextConfig;
