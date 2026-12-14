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

function bodyOf(name) {
  const start = html.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'missing function: ' + name);
  const open = html.indexOf('{', start);
  let depth = 0, quote = null, escaped = false;
  for (let i = open; i < html.length; i++) {
    const ch = html[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) return html.slice(open + 1, i);
  }
  throw new Error('Unclosed function body: ' + name);
}

const actualFn = bodyOf('getActualStudyMinutes');
assert.match(actualFn, /!task\.completed/);
assert.match(actualFn, /task\.actualDuration == null/);
assert.match(actualFn, /Number\(task\.actualDuration\)/);
assert.doesNotMatch(actualFn, /task\.duration/);

const dailyFn = bodyOf('getDailyActualStudyMinutes');
assert.match(dailyFn, /getActualStudyMinutes\(task\)/);

const goalFn = bodyOf('getDailyStudyGoalMinutes');
assert.match(goalFn, /goal\.mode === 'manual'/);
assert.match(goalFn, /goal\.manualMinutes/);
assert.match(goalFn, /task\.duration/);
assert.match(goalFn, /return Math\.min\(1440, planned\)/);

const renderFn = bodyOf('renderDailyStudyGoal');
assert.match(renderFn, /getDailyActualStudyMinutes\(today\)/);
assert.match(renderFn, /Math\.min\(100/);
assert.match(renderFn, /daily-study-goal-fill/);

const saveFn = bodyOf('saveDailyStudyGoal');
assert.match(saveFn, /manualMinutes < 1/);
assert.match(saveFn, /manualMinutes > 1440/);
assert.match(saveFn, /persistData\(\)/);

assert.match(html, /studyGoal: \{ mode: 'auto', manualMinutes: 120 \}/);
assert.match(html, /'reviewTopics', 'reviewSessions', 'studyGoal', 'schoolSchedule'/);
assert.match(html, /function normalizeAppState\(raw\)/);
assert.match(html, /function renderDailyStudyGoal\(\)/);
assert.match(html, /onclick="openDailyGoalModal\(\)"/);
assert.match(html, /id="daily-goal-modal"/);
assert.match(html, /function syncNativeStudyAlarms\(/);
assert.match(html, /function openReviewCenter\(/);
console.log('Daily study goal syntax, actual-time accounting, settings, backup and regression checks passed.');
