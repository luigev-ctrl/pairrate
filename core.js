// Pure logic: reading tasks and writing results. Runs in the browser and in Node (tests).
(function (root) {
  'use strict';

  const CRITERIA = ['Accuracy', 'Follows instructions', 'Helpfulness', 'Safety'];
  const ISSUES = ['Factual error', 'Made-up information', 'Ignored the request', 'Wrong language',
    'Poor grammar', 'Too long', 'Too short', 'Unsafe'];
  const PREFERENCES = ['A much better', 'A slightly better', 'Tie', 'B slightly better', 'B much better'];

  // Comma-separated text with RFC 4180 quoting.
  function parseCSV(text) {
    const rows = [];
    let row = [], field = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (c === '"') quoted = false;
        else field += c;
      } else if (c === '"' && field === '') quoted = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); rows.push(row); row = []; field = '';
      } else field += c;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows.filter(r => r.some(f => f.trim() !== ''));
  }

  function emptyRating() {
    return { scores: {}, issues: [] };
  }

  function emptyAnnotation(count) {
    return { ratings: Array.from({ length: count }, emptyRating), preference: null, comment: '' };
  }

  // A task has a prompt and either "response" or both "response_a" and "response_b".
  function toTask(record, line) {
    const has = key => typeof record[key] === 'string' && record[key].trim() !== '';
    const fail = why => { throw new Error(`Item ${line}: ${why}`); };
    if (!record || typeof record !== 'object' || Array.isArray(record)) fail('not an object.');
    if (!has('prompt')) fail('"prompt" is missing.');
    let responses;
    if (has('response_a') && has('response_b')) responses = [record.response_a, record.response_b];
    else if (has('response')) responses = [record.response];
    else fail('needs "response", or "response_a" and "response_b".');
    return { record, prompt: record.prompt, responses, annotation: emptyAnnotation(responses.length) };
  }

  // Reads JSONL, a JSON array or CSV with a header row.
  function parseTasks(text, fileName) {
    text = text.replace(/^\uFEFF/, '').trim();
    let records;
    if (/\.csv$/i.test(fileName)) {
      const [head, ...rows] = parseCSV(text);
      const keys = (head || []).map(k => k.trim().toLowerCase());
      records = rows.map(r => Object.fromEntries(keys.map((k, i) => [k, r[i] || ''])));
    } else if (text.startsWith('[')) records = JSON.parse(text);
    else records = text.split(/\r?\n/).filter(l => l.trim()).map((l, i) => {
      try { return JSON.parse(l); }
      catch { throw new Error(`Line ${i + 1} is not valid JSON.`); }
    });
    if (!records.length) throw new Error('No tasks found in this file.');
    return records.map((r, i) => toTask(r, i + 1));
  }

  // Complete means every criterion is scored, and a pair also has a preference.
  function isComplete(task) {
    const a = task.annotation;
    return a.ratings.every(r => CRITERIA.every(c => r.scores[c] >= 1))
      && (task.responses.length === 1 || a.preference !== null);
  }

  // One JSON line per task: the original fields plus "annotation".
  function toJSONL(tasks) {
    return tasks.map(t => {
      const a = t.annotation;
      return JSON.stringify({
        ...t.record,
        annotation: {
          complete: isComplete(t),
          ratings: a.ratings,
          ...(t.responses.length === 2
            ? { preference: a.preference === null ? null : PREFERENCES[a.preference] } : {}),
          comment: a.comment
        }
      });
    }).join('\n') + '\n';
  }

  const api = { CRITERIA, ISSUES, PREFERENCES, parseCSV, parseTasks, isComplete, toJSONL };
  if (typeof module !== 'undefined') module.exports = api;
  else root.PairRate = api;
})(this);
