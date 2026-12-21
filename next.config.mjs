const baseCsp = "base-uri 'self'; object-src 'none'; frame-ancestors 'none'";
const productionCsp = [
  baseCsp, "default-src 'self'", "form-action 'self'", "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "script-src-attr 'none'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: https:",
  "font-src 'self' data:", "worker-src 'self' blob:", "connect-src 'self'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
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
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Content-Security-Policy', value: ['corporate', 'render'].includes(process.env.ILMHONA_DEPLOYMENT) ? productionCsp : baseCsp },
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
