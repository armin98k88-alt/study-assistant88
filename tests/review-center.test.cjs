const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const scripts = [...html.matchAll(/<script>([\\s\\S]*?)<\\/script>/g)].map(match => match[1]);
assert.ok(scripts.length > 0, 'index.html must contain the application script');
for (const [index, source] of scripts.entries()) {
  new vm.Script(source, { filename: 'index.html:inline-script-' + index });
}

const required = [
  'reviewTopics: []',
  'reviewSessions: []',
  'function attachStudyToReviewTopic(',
  'function addManualReviewTopic(',
  'function recordReviewResult(',
  'function renderReviewCenter(',
  'function openReviewCenter(',
  'function renderUpcomingReviews(',
  'function validateBackupData(',
  'function queueNativeStudyAlarmSync(',
  'function syncNativeStudyAlarms('
];
for (const marker of required) assert.ok(html.includes(marker), 'missing required feature: ' + marker);

assert.match(html, /onclick="openReviewCenter\(\)"/, 'home card must open the review center');
assert.match(html, /مرورهای فاصله‌دار/, 'compact review card must remain on the home screen');
assert.match(html, /reviewTopics.*reviewSessions/s, 'review data must be included in app state');
console.log('Review center syntax and integration smoke checks passed.');
