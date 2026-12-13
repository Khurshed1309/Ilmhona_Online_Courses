export const CPP_COURSE = 'cpp-for-beginners';
export const PYTHON_COURSE = 'python-lvl-0';
export const PRACTICE_PYTHON_COURSE = 'python-practice';
export const ADVANCED_PYTHON_COURSE = 'python-advanced';
export const OOP_PYTHON_COURSE = 'stepik-python-272786';
export const DEFAULT_COURSE = PRACTICE_PYTHON_COURSE;

// Legacy course-specific awards stay stored while C++ is unpublished.
export const CPP_ACHIEVEMENT_CODES = [
  'FIRST_CODE', 'VARS_MASTER', 'IF_MASTER', 'LOOP_MASTER',
  'FUNC_ARCHITECT', 'ARRAY_LORD', 'STRING_EXPERT', 'GRADUATE_LVL0',
];

export function courseLanguage(slug: string): 'cpp' | 'python' {
  return slug.startsWith('studio-python-') || slug.startsWith('stepik-python-') || [PYTHON_COURSE, PRACTICE_PYTHON_COURSE, ADVANCED_PYTHON_COURSE, 'python-ilmhona-archive', 'python-stepik-58852-preview'].includes(slug) ? 'python' : 'cpp';
}

export function courseHref(slug: string) {
  return `/student/course?course=${encodeURIComponent(slug)}`;
}

export function lastLessonKey(userId: string) {
  return `ilmhona-last-lesson:${userId}`;
}
