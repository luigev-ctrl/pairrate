// Run with: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./core.js');

test('reads single and paired tasks from JSONL', () => {
  const t = P.parseTasks('{"prompt":"p","response":"r"}\n\n{"prompt":"p","response_a":"a","response_b":"b"}', 'x.jsonl');
  assert.deepEqual(t.map(x => x.responses.length), [1, 2]);
});

test('reads CSV with quoted line breaks and a JSON array', () => {
  assert.equal(P.parseTasks('Prompt,Response\n"a, b","x\ny"', 'x.csv')[0].responses[0], 'x\ny');
  assert.equal(P.parseTasks('\uFEFF[{"prompt":"p","response":"r"}]', 'x.json').length, 1);
});

test('explains what is wrong with a bad file', () => {
  assert.throws(() => P.parseTasks('{"prompt":"p"}', 'x.jsonl'), /Item 1: needs "response"/);
  assert.throws(() => P.parseTasks('{oops', 'x.jsonl'), /Line 1 is not valid JSON/);
  assert.throws(() => P.parseTasks('', 'x.jsonl'), /No tasks/);
});

test('exports original fields, ratings and preference', () => {
  const [t] = P.parseTasks('{"id":7,"prompt":"p","response_a":"a","response_b":"b"}', 'x.jsonl');
  assert.equal(P.isComplete(t), false);
  t.annotation.ratings.forEach(r => P.CRITERIA.forEach(c => { r.scores[c] = 4; }));
  t.annotation.preference = 0;
  const out = JSON.parse(P.toJSONL([t]));
  assert.equal(out.id, 7);
  assert.equal(out.annotation.complete, true);
  assert.equal(out.annotation.preference, 'A much better');
});
