import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: 'https://ilmhona-courses.onrender.com/' },
    { url: 'https://ilmhona-courses.onrender.com/student/course?course=python-practice' },
  ];
}
