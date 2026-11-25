export const CPP_COURSE = 'cpp-for-beginners';
export const PYTHON_COURSE = 'python-lvl-0';

export function courseLanguage(slug: string): 'cpp' | 'python' {
  return slug === PYTHON_COURSE ? 'python' : 'cpp';
}

export function courseHref(slug: string) {
  return `/student/course?course=${encodeURIComponent(slug)}`;
}
