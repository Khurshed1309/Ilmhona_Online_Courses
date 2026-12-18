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
        { key: 'Content-Security-Policy', value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'" },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
        // Observe a stricter policy before enforcing it against Monaco and Next.
        ...(process.env.ILMHONA_CSP_REPORT_ONLY === '1' ? [{
          key: 'Content-Security-Policy-Report-Only',
          value: "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; font-src 'self'; media-src 'self'; worker-src 'self' blob:; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'",
        }] : []),
      ],
    }, {
      source: '/api/:path*',
      headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
    }, {
      // Do not let a shared cache retain any personal page.
      source: '/:area(teacher|account)/:path*',
      headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
    }, {
      source: '/student/:personal(progress|attempts|rating|assignments|dashboard)/:path*',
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
