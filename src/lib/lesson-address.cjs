const internal = /^stepik-58852-lesson-(\d+)$/;
const publicAddress = /^python-(\d+)$/;

function publicLessonId(id) {
  return id.replace(internal, 'python-$1').replace(/^stepik-68343-lesson-(\d+)$/, 'python-advanced-$1');
}

function storedLessonId(id) {
  return id.replace(publicAddress, 'stepik-58852-lesson-$1').replace(/^python-advanced-(\d+)$/, 'stepik-68343-lesson-$1');
}

function lessonHref(id) {
  return '/student/lesson/' + encodeURIComponent(publicLessonId(id));
}

function publicStepId(id) {
  return id.replace(/^stepik-58852-step-(\d+)$/, 'python-step-$1').replace(/^stepik-68343-step-(\d+)$/, 'python-advanced-step-$1');
}

function storedStepId(id) {
  return id.replace(/^python-step-(\d+)$/, 'stepik-58852-step-$1').replace(/^python-advanced-step-(\d+)$/, 'stepik-68343-step-$1');
}

function lessonStepHref(lessonId, stepId) {
  return lessonHref(lessonId) + '?stepId=' + encodeURIComponent(publicStepId(stepId));
}

module.exports = { publicLessonId, storedLessonId, lessonHref, publicStepId, storedStepId, lessonStepHref };
