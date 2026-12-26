const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
let rest = html;
let count = 0;
while (true) {
  const start = rest.indexOf('<script');
  if (start < 0) break;
  const tagEnd = rest.indexOf('>', start);
  const end = rest.indexOf('</script>', tagEnd);
  assert.notEqual(tagEnd, -1, 'script tag must close');
  assert.notEqual(end, -1, 'script body must close');
  const tag = rest.slice(start, tagEnd + 1);
  const body = rest.slice(tagEnd + 1, end);
  if (!tag.includes('src=') && body.trim()) new vm.Script(body, { filename: 'index.html:inline-' + (++count) });
  rest = rest.slice(end + 9);
}
assert.ok(count > 0, 'inline application script must be validated');

function section(name, nextName) {
  const start = html.indexOf(name);
  assert.notEqual(start, -1, 'missing source marker: ' + name);
  const end = html.indexOf(nextName, start + name.length);
  assert.notEqual(end, -1, 'missing end marker: ' + nextName);
  return html.slice(start, end);
}
const actual = section('function getActualStudyMinutes(task)', 'function openPostStudyModal');
assert.match(actual, /!task\.completed/);
assert.match(actual, /task\.actualDuration == null/);
assert.match(actual, /Number\(task\.actualDuration\)/);
assert.doesNotMatch(actual, /task\.duration/);

const daily = section('function getDailyActualStudyMinutes(date)', 'function renderStudyStreak');
assert.match(daily, /getActualStudyMinutes\(task\)/);
assert.match(daily, /goal\.mode === 'manual'/);
assert.match(daily, /goal\.manualMinutes/);
assert.match(daily, /task\.duration/);
assert.match(daily, /Math\.min\(1440, planned\)/);
assert.match(daily, /Math\.min\(100/);

const save = section('function saveDailyStudyGoal()', 'function renderStudyStreak');
assert.match(save, /manualMinutes < 1/);
assert.match(save, /manualMinutes > 1440/);
assert.match(save, /persistData\(\)/);

assert.match(html, /studyGoal: \{ mode: 'auto', manualMinutes: 120 \}/);
assert.match(html, /'reviewTopics', 'reviewSessions', 'studyGoal', 'schoolSchedule'/);
assert.match(html, /function normalizeAppState\(raw\)/);
assert.match(html, /onclick="openDailyGoalModal\(\)"/);
assert.match(html, /id="daily-goal-modal"/);
assert.match(html, /function syncNativeStudyAlarms\(/);

// Premium PNG report regression checks.
const report = section('function exportStudyReport(period)', 'function renderAnalyticsCharts()');
assert.match(report, /canvas\.width = 1080/);
assert.match(report, /canvas\.height = Math\.max\(1720, footerTop \+ 95\)/);
assert.match(report, /getActualStudyMinutes\(task\)/);
assert.match(report, /getDailyStudyGoalMinutes\(iso\)/);
assert.match(report, /تحقق هدف/);
assert.match(report, /ریتم تلاش تو/);
assert.match(report, /جزئیات درس‌ها/);
assert.match(report, /saveStudyReportPng\(blob, fileName\)/);

assert.match(report, /const subjectStats = new Map\(\)/);
assert.match(report, /const planned = Math\.max\(0, Number\(task\.duration\) \|\| 0\)/);
assert.match(report, /subject\.minutes > 0 \? 'مطالعه‌شده'/);
assert.match(report, /formatMinutes\(subject\.minutes\)/);
assert.match(report, /'یادداشت‌های ثبت‌شده'/);

assert.match(report, /subject\.minutes === 0/);
assert.match(report, /مطالعه صفر/);
assert.match(report, /subject\.planned/);
assert.match(report, /reportNotes\.push/);
assert.match(report, /wrapLines\(item\.note/);
assert.match(report, /canvas\.toBlob\(async blob/);

assert.match(report, /note: task\.note/);
assert.match(report, /saveStudyReportPng\(blob, fileName\)/);
assert.match(html, /Pictures\/Study Assistant/);
assert.match(html, /Study_Report_' \+ period \+ '_' \+ today \+ '\.png'/);

assert.doesNotMatch(report, /rows\.slice\(0, 31\)/);

assert.match(html, /function openReviewCenter\(/);
console.log('Daily goal syntax, actual-time accounting, auto/manual settings, backup compatibility and regression checks passed.');
