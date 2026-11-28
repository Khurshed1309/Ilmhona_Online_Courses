const internal = /^stepik-58852-lesson-(\d+)$/;
const publicAddress = /^python-(\d+)$/;

function publicLessonId(id) {
  return id.replace(internal, 'python-$1');
}

function storedLessonId(id) {
  return id.replace(publicAddress, 'stepik-58852-lesson-$1');
}

function lessonHref(id) {
  return '/student/lesson/' + encodeURIComponent(publicLessonId(id));
}

module.exports = { publicLessonId, storedLessonId, lessonHref };
