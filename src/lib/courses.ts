export const CPP_COURSE = 'cpp-for-beginners';
export const PYTHON_COURSE = 'python-lvl-0';

export function courseLanguage(slug: string): 'cpp' | 'python' {
  return [PYTHON_COURSE, 'python-ilmhona-archive', 'python-stepik-58852-preview'].includes(slug) ? 'python' : 'cpp';
}

export function courseHref(slug: string) {
  return `/student/course?course=${encodeURIComponent(slug)}`;
}

export function lastLessonKey(userId: string) {
  return `ilmhona-last-lesson:${userId}`;
}
