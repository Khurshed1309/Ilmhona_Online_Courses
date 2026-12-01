/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [{
      source: '/student/lesson/stepik-58852-lesson-:number(\\d+)',
      destination: '/student/lesson/python-:number',
      permanent: true,
    }];
  },
  reactStrictMode: true,
  serverExternalPackages: ['@prisma/client', 'bcryptjs'],
};

export default nextConfig;
