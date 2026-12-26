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

assert.match(html, /id="next-study-countdown-text"/);
assert.match(html, /id="daily-goal-remaining-text"/);
assert.match(html, /function updateNextStudyCountdown\(\)/);
assert.match(html, /function formatMinutesHuman\(totalMinutes\)/);
assert.match(html, /setInterval\(updateNextStudyCountdown, 30000\)/);
assert.match(html, /updateNextStudyCountdown\(\);[\s\S]{0,100}refreshNativeAlarmStatus/);
assert.match(html, /if \(typeof updateNextStudyCountdown === 'function'\) updateNextStudyCountdown\(\)/);
assert.match(html, /filter\(t => !t\.completed && t\.startTime\)/);
assert.match(html, /el\.textContent = '🔥 در حال مطالعه!'/);
assert.match(html, /تا مطالعه بعدی/);
console.log('Live next-study countdown syntax, placement, refresh lifecycle and scheduling checks passed.');
