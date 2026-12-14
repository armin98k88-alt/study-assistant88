(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.StudySpacedRepetition = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function validDate(value) {
    if (typeof value !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
    const d = new Date(value + 'T00:00:00Z');
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
  }
  function addDays(date, days) {
    if (!validDate(date) || !Number.isInteger(days) || days < 1 || days > 365) throw new TypeError('Invalid review date or interval');
    const d = new Date(date + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }
  function initial(source, sourceDate) {
    if (!source || typeof source.id !== 'string' || !source.id || !validDate(sourceDate)) throw new TypeError('Invalid source study record');
    return { date: addDays(sourceDate, 1), stage: 1, sourceTaskId: source.id,
      subjectId: String(source.subjectId || ''), topic: String(source.topic || '').slice(0, 150),
      reviewOrigin: 'automatic', reviewAttempt: 0 };
  }
  function next(current, rating, reviewDate) {
    if (!current || typeof current.sourceTaskId !== 'string' || !current.sourceTaskId || !validDate(reviewDate)) throw new TypeError('Invalid review record');
    if (!['hard', 'normal', 'easy'].includes(rating)) throw new TypeError('Invalid review rating');
    const stage = Math.max(1, Math.min(4, Number(current.reviewStage) || 1));
    if (rating === 'easy' && stage >= 4) return null;
    let nextStage, days;
    if (rating === 'hard') {
      nextStage = stage;
      days = 1;
    } else if (rating === 'normal') {
      nextStage = Math.min(4, stage + 1);
      days = [0, 3, 7, 30][nextStage - 1] || 30;
    } else {
      nextStage = Math.min(4, stage + 1);
      days = [0, 7, 30, 30][nextStage - 1] || 30;
    }
    return { date: addDays(reviewDate, days), stage: nextStage, sourceTaskId: current.sourceTaskId,
      subjectId: String(current.subjectId || ''), topic: String(current.topic || '').replace(/^مرور فاصله‌دار:\\s*/, '').slice(0, 150),
      reviewOrigin: current.reviewOrigin === 'manual' ? 'manual' : 'automatic',
      reviewAttempt: Math.max(0, Number(current.reviewAttempt) || 0) + (rating === 'hard' ? 1 : 0) };
  }
  return { validDate, addDays, initial, next };
});
