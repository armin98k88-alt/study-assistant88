const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
let rest = html;
let count = 0;
while (true) {
  const start = rest.indexOf('<script>');
  if (start < 0) break;
  const bodyStart = start + '<script>'.length;
  const end = rest.indexOf('</script>', bodyStart);
  assert.notEqual(end, -1, 'script tag must be closed');
  new vm.Script(rest.slice(bodyStart, end), { filename: 'index.html:inline-script-' + (++count) });
  rest = rest.slice(end + '</script>'.length);
}
assert.ok(count > 0, 'index.html must contain the application script');

const required = [
  'reviewTopics: []',
  'reviewSessions: []',
  'function attachStudyToReviewTopic(',
  'function addManualReviewTopic(',
  'function recordReviewResult(',
  'function renderReviewCenter(',
  'function openReviewCenter(',
  'function renderUpcomingReviews(',
  'function openReviewTopicDateModal(',
  'function saveReviewTopicDate(',
  'function archiveReviewTopic(',
  'function openRescheduleReviewTask(',
  'function validateBackupData(',
  'function queueNativeStudyAlarmSync(',
  'function syncNativeStudyAlarms('
];
for (const marker of required) assert.ok(html.includes(marker), 'missing required feature: ' + marker);
assert.ok(html.includes('onclick="openReviewCenter()"'), 'home card must open the review center');
assert.ok(html.includes('مرورهای فاصله‌دار'), 'compact review card must remain on the home screen');
assert.ok(html.includes("'reviewTopics', 'reviewSessions'"), 'review data must be accepted in backups');
assert.ok(html.includes("topic.status = 'archived'"), 'removing a review must preserve it as archived');
assert.ok(html.includes('topic.nextReviewDate = newDate'), 'review date changes must update the canonical topic');
console.log('Review center syntax and integration smoke checks passed.');
