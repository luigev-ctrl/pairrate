(function () {
  'use strict';
  const P = window.PairRate;
  const STORE = 'pairrate-project';
  const $ = id => document.getElementById(id);

  let project = { name: '', tasks: [], index: 0 };

  function el(tag, props, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  function say(text) {
    $('message').textContent = text;
    $('message').hidden = !text;
  }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(project)); }
    catch { say('Autosave failed (file too large for browser storage). Export before closing.'); }
  }

  function radio(name, label, checked, onchange) {
    const input = el('input', { type: 'radio', name, checked });
    input.onchange = () => { onchange(); save(); showProgress(); };
    return el('label', { className: 'choice' }, input, el('span', { textContent: label }));
  }

  function renderResponse(task, i) {
    const rating = task.annotation.ratings[i];
    const title = task.responses.length === 1 ? 'Response' : 'Response ' + 'AB'[i];
    const card = el('section', {},
      el('h2', { textContent: title }),
      el('div', { className: 'text', dir: 'auto', textContent: task.responses[i] }));
    for (const c of P.CRITERIA) {
      card.append(el('fieldset', {}, el('legend', { textContent: c }),
        ...[1, 2, 3, 4, 5].map(n =>
          radio(`${i}-${c}`, n, rating.scores[c] === n, () => { rating.scores[c] = n; }))));
    }
    const issues = el('fieldset', {}, el('legend', { textContent: 'Issues' }));
    for (const issue of P.ISSUES) {
      const box = el('input', { type: 'checkbox', checked: rating.issues.includes(issue) });
      box.onchange = () => {
        rating.issues = rating.issues.filter(x => x !== issue).concat(box.checked ? [issue] : []);
        save();
      };
      issues.append(el('label', { className: 'choice' }, box, el('span', { textContent: issue })));
    }
    card.append(issues);
    return card;
  }

  function showProgress() {
    const done = project.tasks.filter(P.isComplete).length;
    $('progress').textContent = `${done} of ${project.tasks.length} complete`;
    const task = project.tasks[project.index];
    $('position').textContent =
      `Task ${project.index + 1} of ${project.tasks.length}${P.isComplete(task) ? ' ✓' : ''}`;
  }

  function render() {
    const task = project.tasks[project.index];
    $('empty').hidden = true;
    $('task').hidden = false;
    $('export').disabled = false;
    $('prompt').textContent = task.prompt;
    $('responses').replaceChildren(...task.responses.map((_, i) => renderResponse(task, i)));
    const pair = task.responses.length === 2;
    $('preference').hidden = !pair;
    $('preference').replaceChildren($('preference').firstElementChild,
      ...(pair ? P.PREFERENCES.map((p, i) =>
        radio('preference', p, task.annotation.preference === i, () => { task.annotation.preference = i; })) : []));
    $('comment').value = task.annotation.comment;
    $('previous').disabled = project.index === 0;
    $('next').disabled = project.index === project.tasks.length - 1;
    showProgress();
  }

  function go(index) {
    if (index < 0 || index >= project.tasks.length) return;
    project.index = index;
    document.activeElement.blur();
    render(); save();
    scrollTo(0, 0);
  }

  function load(name, text) {
    const tasks = P.parseTasks(text, name);
    if (project.tasks.length && !confirm('Replace the current tasks and ratings? Export first if you need them.')) return;
    project = { name: name.replace(/\.[^.]+$/, ''), tasks, index: 0 };
    say('');
    render(); save();
  }

  $('file').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try { load(file.name, await file.text()); }
    catch (err) { say('Could not open the file: ' + err.message); }
  };

  $('sample').onclick = () => load('sample.jsonl', [
    { prompt: 'What is the capital of Australia?',
      response_a: 'The capital of Australia is Sydney.',
      response_b: 'The capital of Australia is Canberra.' },
    { prompt: 'Explain what a no-break space is in one sentence.',
      response: 'A no-break space is a space that stops a line from breaking between the words on either side of it.' }
  ].map(t => JSON.stringify(t)).join('\n'));

  $('previous').onclick = () => go(project.index - 1);
  $('next').onclick = () => go(project.index + 1);
  $('unfinished').onclick = () => {
    const n = project.tasks.length;
    for (let step = 1; step <= n; step++) {
      const i = (project.index + step) % n;
      if (!P.isComplete(project.tasks[i])) return go(i);
    }
    say('All tasks are complete. Export the results.');
  };
  $('comment').oninput = () => { project.tasks[project.index].annotation.comment = $('comment').value; save(); };

  $('export').onclick = () => {
    const blob = new Blob([P.toJSONL(project.tasks)], { type: 'application/x-ndjson' });
    const a = el('a', { href: URL.createObjectURL(blob), download: project.name + '-rated.jsonl' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  document.addEventListener('keydown', e => {
    if (!project.tasks.length || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.matches('textarea, input')) return; // arrows already move between radio buttons
    const digit = /^(?:Digit|Numpad)([1-5])$/.exec(e.code);
    if (e.code === 'ArrowLeft') go(project.index - 1);
    else if (e.code === 'ArrowRight') go(project.index + 1);
    else if (digit && !$('preference').hidden) {
      $('preference').querySelectorAll('input')[digit[1] - 1].click();
      document.activeElement.blur();
    } else return;
    e.preventDefault();
  });

  try {
    const stored = JSON.parse(localStorage.getItem(STORE));
    if (stored && stored.tasks.length && stored.tasks[stored.index]) { project = stored; render(); }
  } catch { /* nothing to restore */ }
})();
