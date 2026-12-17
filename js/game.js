/* Screens, scoring and saved progress. Level words and tasks live in /levels. */
(function () {
  'use strict';

  const app = document.getElementById('app');
  const SAVE_KEY = 'excelQuest.v1';
  const HINT_COSTS = [10, 20, 30];
  const EXPLAIN_COST = 30; // in the timed challenge, Pip explaining a task counts like a big hint
  const TRACK_KEY = 'excelQuest.track';
  let clock = null;
  function savedTrack() {
    try { return XQ_TRACKS.find(t => t.id === localStorage.getItem(TRACK_KEY)) || XQ_TRACKS[0]; } catch (e) { return XQ_TRACKS[0]; }
  }
  let track = savedTrack();

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const stars = n => [0, 1, 2].map(i => `<span class="star${i < n ? ' on' : ''}">★</span>`).join('');
  const examTags = list => list.map(e => `<span class="tag">${esc(e)}</span>`).join('');

  /* ---------- saved progress ---------- */
  let canSave = true;
  let save = { streak: 0, bestStreak: 0, levels: {} };
  try {
    const stored = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (stored && stored.levels) save = stored;
  } catch (e) { canSave = false; }
  // Skills finished before the daily review existed are ready for it straight away.
  if (!save.review) XQReview.note(save, XQReview.today(), 0);
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { canSave = false; }
  }
  function progress(level) {
    return save.levels[level.id] = save.levels[level.id] || { stars: 0, best: 0, bestTime: null, guidedPoints: 0, guidedDone: false, guided: null, challenge: null };
  }
  const totalPoints = () => Object.values(save.levels).reduce((s, l) => s + l.best + l.guidedPoints, 0);

  const newAttempt = () => ({ seed: 1000 + Math.floor(Math.random() * 9000), startedAt: null, hints: {}, uploads: 0, passed: {}, explained: {}, streakBonus: 0, result: null });

  /* ---------- screen helpers ---------- */
  function show(html) {
    clearInterval(clock);
    XQTour.stop();
    XQPractice.stop();
    XQCf.stop();
    XQPivot.stop();
    XQChart.stop();
    XQTools.stop();
    XQSound.stop();
    document.body.classList.remove('split', 'map');
    app.innerHTML = html;
    document.getElementById('hud-points').textContent = totalPoints();
    document.getElementById('hud-streak').textContent = save.streak;
    window.scrollTo(0, 0);
  }
  function on(selector, event, handler) {
    app.querySelectorAll(selector).forEach(el => el.addEventListener(event, e => handler(el, e)));
  }

  /* ---------- choosing screens ---------- */
  const mapData = () => ({
    levels: XQ_LEVELS, roadmap: XQ_ROADMAP, progressOf: progress,
    skillsOf: level => XQReview.summary(save, level),
    warning: canSave ? '' : '<p class="warn">This browser is blocking storage, so progress will not be saved.</p>'
  });
  const finePrint = `<p class="fine">Exam labels follow the skills outlines published for MO-210 and MO-211. These are original practice tasks, not exam questions, and this game is not affiliated with Microsoft. <button class="link" id="backup">Save my progress to a file</button> · <label class="link restore">Restore from a file<input type="file" id="restore" accept=".json" hidden></label> · <button class="link" id="reset">Erase my progress</button></p>`;
  function wireReset(again) {
    // Progress lives in this browser only, and a work computer may clear it, so it can be saved to a file and brought back.
    on('#backup', 'click', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(save)], { type: 'application/json' }));
      a.download = `deadline-progress-${XQReview.today()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    on('#restore', 'change', input => {
      const file = input.files[0];
      if (!file) return;
      file.text().then(text => {
        let stored = null;
        try { stored = JSON.parse(text); } catch (e) { /* not a progress file */ }
        if (!stored || !stored.levels || typeof stored.levels !== 'object') return alert('That is not a Deadline progress file.');
        if (!confirm('Replace the progress in this browser with the progress in this file?')) return;
        save = { streak: 0, bestStreak: 0, review: {}, ...stored };
        persist();
        again();
      });
    });
    on('#reset', 'click', () => {
      if (!confirm('Erase all points, stars and streaks saved in this browser?')) return;
      save = { streak: 0, bestStreak: 0, levels: {}, review: {} };
      persist();
      again();
    });
  }

  const wireReview = () => {
    on('#review-start', 'click', () => XQReview.start({ save, persist, show, home }));
    on('#skills-open', 'click', () => XQReview.skills({ save, show, home }));
  };

  function home() {
    if (track.id === 'plan') track = savedTrack();
    const paths = XQMap.tracks({ ...mapData(), tracks: XQ_TRACKS });
    const guide = XQPlanner.card(save);
    const at = paths.indexOf('<div class="paths">');
    const fun = XQFun.home(save);
    show(XQReview.card(save) + paths.slice(0, at) + fun + guide + XQChat.card() + paths.slice(at) + finePrint);
    XQFun.wire(app, { save, persist, show, home });
    document.body.classList.add('map');
    XQPlanner.wire(app, { save, persist, view: planMap, refresh: home });
    XQChat.wire(app, { open: openMission });
    wireReset(home);
    wireReview();
    on('[data-track]', 'click', el => {
      track = XQ_TRACKS.find(t => t.id === el.dataset.track);
      try { localStorage.setItem(TRACK_KEY, track.id); } catch (e) { /* storage blocked */ }
      map();
    });
  }

  // The guide can send the player to any mission, so first pick a path that has it.
  function openMission(id) {
    const level = XQ_LEVELS.find(l => l.id === id);
    if (!level) return;
    const has = t => XQMap.stopsOf(t, XQ_LEVELS, XQ_ROADMAP).some(m => m.id === id);
    if (!has(track)) track = XQ_TRACKS.find(has) || track;
    if (track.id !== 'plan') try { localStorage.setItem(TRACK_KEY, track.id); } catch (e) { /* storage blocked */ }
    story(level);
  }

  function map() {
    if (track.id === 'plan') return planMap();
    const data = { ...mapData(), track };
    show(XQReview.card(save) + XQMap.missions(data) + XQExam.card(save, track.id) + XQJobs.card(save, track.id) + finePrint);
    wireReview();
    on('[data-exam]', 'click', el => XQExam.open(el.dataset.exam, { save, persist, show, back: map }));
    on('[data-job]', 'click', el => XQJobs.open(el.dataset.job, { save, persist, show, back: map }));
    document.body.classList.add('map');
    XQMap.wire(app, {
      ...data,
      onPlay: (level, step) => ({ story, learn: l => learn(l), practice: l => practice(l), guided: l => work(l, 'guided'), challenge: l => work(l, 'challenge') })[step](level)
    });
    on('#all-tracks', 'click', home);
    wireReset(map);
  }

  /* ---------- the player's own plan, shown as a mission map ---------- */
  function planMap() {
    const plan = XQPlanner.mission(save);
    if (!plan) return home();
    const first = ['firstday', 'oops', 'functions', 'references'];
    const last = id => /^(role|mock)/.test(id);
    const sections = [
      { name: 'Start here', stops: plan.ids.filter(id => first.includes(id)) },
      { name: 'Build your skills', stops: plan.ids.filter(id => !first.includes(id) && !last(id)) },
      { name: 'The real thing', stops: plan.ids.filter(last) }
    ].filter(x => x.stops.length);
    // While the player walks this plan it acts as their path, so mission numbers match the map.
    track = { id: 'plan', icon: 'start', name: `My plan: ${plan.name}`, tagline: '', finish: '', sections };
    const data = { ...mapData(), track };
    show(XQMap.missions(data) + `<p class="plan-manage">${plan.done.length} of ${plan.ids.length} missions done.
      <button class="link" id="plan-change">Change this plan</button> ·
      <button class="link" id="plan-delete">Delete plan and start a new one</button></p>`);
    document.body.classList.add('map');
    XQMap.wire(app, {
      ...data,
      startAt: XQMap.stopsOf(track, XQ_LEVELS, XQ_ROADMAP).findIndex(m => !plan.done.includes(m.id)),
      onPlay: (level, step) => ({ story, learn: l => learn(l), practice: l => practice(l), guided: l => work(l, 'guided'), challenge: l => work(l, 'challenge') })[step](level)
    });
    app.querySelectorAll('.stop').forEach((stop, i) => {
      const m = XQMap.stopsOf(track, XQ_LEVELS, XQ_ROADMAP)[i];
      if (plan.done.includes(m.id)) stop.classList.add('done');
    });
    on('#all-tracks', 'click', home);
    on('#plan-change', 'click', () => { home(); const box = app.querySelector('.plan-input'); if (box) box.focus(); });
    on('#plan-delete', 'click', () => {
      if (!confirm('Delete this plan? Your points and stars are kept.')) return;
      delete save.plan;
      persist();
      home();
      const box = app.querySelector('.plan-input');
      if (box) box.focus();
    });
  }

  // A mission's number is its place on the path being walked.
  const numberOf = level => XQMap.stopsOf(track, XQ_LEVELS, XQ_ROADMAP).find(m => m.id === level.id).number;

  const steps = (level, active) => `<nav class="steps">
    ${[['story', 'Story'], ['learn', 'Pip shows you'], ['practice', 'Try it'], ['guided', 'Warm-up'], ['challenge', 'Challenge'], ['lesson', 'Cheat sheet']]
      .map(([id, name]) => `<button data-step="${id}" class="${id === active ? 'active' : ''}">${name}</button>`).join('')}
  </nav>`;
  function wireSteps(level) {
    on('[data-step]', 'click', el => {
      ({ story, lesson, learn: l => learn(l), practice: l => practice(l), guided: l => work(l, 'guided'), challenge: l => work(l, 'challenge') })[el.dataset.step](level);
    });
  }

  /* ---------- story ---------- */
  function story(level) {
    show(`${steps(level, 'story')}
      <p class="eyebrow">Mission ${numberOf(level)} · ${esc(level.topic)}</p>
      <h1>${esc(level.title)}</h1>
      <p>${examTags(level.exams)} <small>${esc(level.objective)}</small></p>
      <div class="chat"><div class="who">${esc(level.story.from)}</div>
        ${level.story.messages.map((m, i) => `<div class="bubble" style="animation-delay:${i * 0.7}s">${esc(m)}</div>`).join('')}
      </div>
      <button class="primary" id="next">${esc(level.story.button)}</button>`);
    wireSteps(level);
    on('#next', 'click', () => learn(level, 'basics'));
  }

  /* ---------- walkthroughs with Pip ---------- */
  function learn(level, chapterId) {
    const base = XQ_TOURS[level.id];
    const p = progress(level);
    p.learned = p.learned || {};
    const id = chapterId || (base.chapters.find(c => !p.learned[c.id]) || base.chapters[0]).id;
    // Button missions build each task's walkthrough from the task itself.
    const demos = level.guided.tasks.map((t, n) => ({ id: t.demo, title: `Task ${n + 1}: ${t.title}` })).filter(c => String(c.id).startsWith('press:'));
    let tour = base;
    if (id.startsWith('press:')) {
      p.practiceSeed = p.practiceSeed || newAttempt().seed;
      tour = XQExplain.demo(level, id, p.practiceSeed);
    }
    show(`${steps(level, 'learn')}
      <div class="chapters">${base.chapters.concat(demos).map(c =>
        `<button data-chapter="${c.id}" class="${c.id === id ? 'on' : ''}">${p.learned[c.id] ? '✓ ' : ''}${esc(c.title)}</button>`).join('')}</div>
      <div id="tour" class="screen"></div>`);
    document.body.classList.add('split');
    wireSteps(level);
    on('[data-chapter]', 'click', el => learn(level, el.dataset.chapter));
    // After a chapter: the basics lead to Task 1, and each task demo leads to trying it yourself.
    const after = { basics: level.guided.tasks[0].demo ? 'Show me Task 1 →' : 'Try Task 1 →', file: 'To the warm-up →', tricks: 'To the challenge →' };
    XQTour.start({
      container: document.getElementById('tour'),
      tour,
      chapterId: id,
      doneLabel: after[id] || 'Try it yourself →',
      onDone: done => {
        p.learned[done] = true;
        XQFun.learned(save, { id: level.id + ':' + done });
        persist();
        const task = level.guided.tasks.findIndex(t => t.demo === done);
        if (done === 'basics') level.guided.tasks[0].demo ? learn(level, level.guided.tasks[0].demo) : practice(level, 0);
        else if (task >= 0) practice(level, task);
        else work(level, done === 'tricks' ? 'challenge' : 'guided');
      }
    });
  }

  /* ---------- try it: no glowing spots, instant answer ---------- */
  function practice(level, index) {
    const p = progress(level);
    p.tried = p.tried || {};
    p.practiceSeed = p.practiceSeed || newAttempt().seed;
    persist();
    const mission = XQMission.create(level, 'guided', p.practiceSeed);
    const all = mission.tasks;
    const i = index === undefined ? Math.max(0, all.findIndex(t => !p.tried[t.id])) : index;
    show(`${steps(level, 'practice')}
      <div class="chapters">${all.map((t, n) =>
        `<button data-try="${n}" class="${n === i ? 'on' : ''}">${p.tried[t.id] ? '✓ ' : ''}Task ${n + 1}: ${esc(t.title)}</button>`).join('')}</div>
      <div id="try" class="screen try"></div>`);
    document.body.classList.add('split');
    wireSteps(level);
    on('[data-try]', 'click', el => practice(level, Number(el.dataset.try)));
    const next = all[i + 1];
    const skill = XQExplain.skillOf(mission, all[i].targets[0]);
    // In the boss mission, charts and formatting are practised on totals that are already filled in.
    const ready = level.checker === 'dashboard' && (skill === 'chart' || skill === 'cf') ? XQCheckers.dashboard.filled(mission) : mission;
    ({ cf: XQCf.practice, pivot: XQPivot.practice, chart: XQChart.practice, format: XQTools.practice, list: XQTools.practice, page: XQTools.practice, layout: XQTools.practice, names: XQTools.practice, tables2: XQTools.practice, charts2: XQTools.practice, inspect: XQTools.practice, moving: XQTools.practice, oops: XQTools.practice, finishing: XQTools.practice, data: XQTools.practice }[skill] || XQPractice.start)({
      container: document.getElementById('try'),
      mission: ready,
      index: i,
      columns: level.guided.colWidths,
      pip: XQTour.PIP,
      onDemo: demo => learn(level, demo),
      onSolved: n => {
        p.tried[all[n].id] = true;
        XQReview.note(save);
        XQFun.solved(save, { id: level.id + ':' + all[n].id, hinted: !!document.querySelector('#try .try-hints .hint') });
        persist();
        const chip = app.querySelector(`[data-try="${n}"]`);
        chip.textContent = `✓ Task ${n + 1}: ${all[n].title}`;
      },
      buttons: next
        ? (next.demo
          ? [{ label: `Try Task ${i + 2}`, go: () => practice(level, i + 1) },
            { label: `Watch Pip do Task ${i + 2} →`, primary: true, go: () => learn(level, next.demo) }]
          : [{ label: `Try Task ${i + 2} →`, primary: true, go: () => practice(level, i + 1) }])
        : [{ label: 'Now do it in real Excel →', primary: true, go: () => work(level, 'guided') }]
    });
  }

  /* ---------- lesson ---------- */
  function lesson(level, index = 0) {
    const card = level.lesson[index];
    const last = index === level.lesson.length - 1;
    show(`${steps(level, 'lesson')}
      <p class="eyebrow">Cheat sheet · ${index + 1} of ${level.lesson.length}</p>
      <h1>${esc(card.title)}</h1>
      <p class="lead">${esc(card.text)}</p>
      ${card.formula ? `<pre class="formula">${esc(card.formula)}</pre>` : ''}
      ${card.example ? `<p class="fine">Example</p><pre class="formula small">${esc(card.example)}</pre>` : ''}
      ${card.playground ? '<div id="playground"></div>' : ''}
      <div class="row">
        ${index ? '<button id="back">Back</button>' : ''}
        <button class="primary" id="next">${last ? 'Try it in Excel' : 'Next'}</button>
      </div>`);
    wireSteps(level);
    on('#back', 'click', () => lesson(level, index - 1));
    on('#next', 'click', () => last ? work(level, 'guided') : lesson(level, index + 1));
    if (card.playground) playground(level);
  }

  function playground(level) {
    const box = document.getElementById('playground');
    const rows = level.playground;
    const options = i => ['(any)', ...new Set(rows.map(r => r[i]))].map(v => `<option>${esc(v)}</option>`).join('');
    box.innerHTML = `<div class="row">
        <label>Department <select id="pg-d">${options(0)}</select></label>
        <label>Category <select id="pg-c">${options(1)}</select></label>
      </div>
      <table class="grid"><thead><tr><th>Department</th><th>Category</th><th>Amount</th></tr></thead>
      <tbody>${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>$${r[2]}</td></tr>`).join('')}</tbody></table>
      <div class="total">Total: <strong id="pg-total"></strong></div>
      <pre class="formula small" id="pg-formula"></pre>`;
    const d = box.querySelector('#pg-d'), c = box.querySelector('#pg-c');
    const update = () => {
      let total = 0;
      box.querySelectorAll('tbody tr').forEach((tr, i) => {
        const hit = (d.value === '(any)' || rows[i][0] === d.value) && (c.value === '(any)' || rows[i][1] === c.value);
        tr.classList.toggle('hit', hit);
        if (hit) total += rows[i][2];
      });
      box.querySelector('#pg-total').textContent = '$' + total.toLocaleString('en-US');
      const parts = ['Amount'];
      if (d.value !== '(any)') parts.push('Department', `"${d.value}"`);
      if (c.value !== '(any)') parts.push('Category', `"${c.value}"`);
      box.querySelector('#pg-formula').textContent = parts.length > 1 ? `=SUMIFS(${parts.join(', ')})` : '=SUM(Amount)   ← pick a filter';
    };
    d.addEventListener('change', update);
    c.addEventListener('change', update);
    d.value = rows[0][0];
    update();
  }

  /* ---------- warm-up and challenge ---------- */
  const explainedCount = attempt => Object.keys(attempt.explained || {}).length;
  const spentOnHints = attempt => Object.values(attempt.hints).reduce((s, n) => s + HINT_COSTS.slice(0, n).reduce((a, b) => a + b, 0), 0) + EXPLAIN_COST * explainedCount(attempt);
  const elapsed = attempt => attempt.startedAt ? (Date.now() - attempt.startedAt) / 1000 : 0;

  function download(mission) {
    const blob = new Blob([mission.workbook()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = mission.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  function work(level, mode, feedback) {
    const p = progress(level);
    const timed = mode === 'challenge';
    const attempt = p[mode] = p[mode] || newAttempt();
    persist();
    const mission = XQMission.create(level, mode, attempt.seed);
    const done = attempt.result;
    const started = !!attempt.startedAt;
    // Challenge tasks stay hidden until the clock is running.
    const visible = !timed || started;

    // The warm-up shows one task at a time; the challenge shows them all.
    const picked = timed ? -1 : (attempt.view !== undefined ? attempt.view : Math.max(0, mission.tasks.findIndex(t => !attempt.passed[t.id])));
    const picker = timed ? '' : `<div class="chapters">${mission.tasks.map((t, i) =>
      `<button data-view="${i}" class="${i === picked ? 'on' : ''}">${attempt.passed[t.id] ? '✓ ' : (feedback && feedback.tasks ? '✗ ' : '')}Task ${i + 1}: ${esc(t.title)}</button>`).join('')}</div>`;

    const tasks = picker + mission.tasks.map((task, i) => {
      if (!timed && i !== picked) return '';
      const used = attempt.hints[task.id] || 0;
      const result = feedback && feedback.tasks && feedback.tasks[i];
      const state = attempt.passed[task.id] ? 'pass' : (result ? 'fail' : '');
      return `<section class="card task ${state}">
        <h3><span class="badge">${state === 'pass' ? '✓' : i + 1}</span> ${esc(task.title)} <small>${esc(task.place)}</small></h3>
        ${result && !result.ok ? `<div class="feedback"><strong>${result.right} of ${result.total} correct</strong><ul>${result.issues.map(s =>
          `<li><code>${esc(s.cells.join(', '))}</code> ${esc(s.text)}</li>`).join('')}</ul>
          ${feedback.book && !done ? `<button class="showme" data-explain="${i}">🧑‍🏫 Pip, show me what went wrong${timed && !(attempt.explained || {})[task.id] ? ` (−${EXPLAIN_COST} pts)` : ''}</button>` : ''}</div>` : ''}
        <p>${esc(task.text)}</p>
        ${task.demo && !timed ? `<button class="showme" data-demo="${task.demo}">👀 Watch Pip do it</button>` : ''}
        ${task.steps && !timed ? `<ol class="howto">${task.steps.map(s => `<li>${XQTour.rich(s)}</li>`).join('')}</ol>` : ''}
        ${task.hints.slice(0, used).map(h => `<p class="hint">💡 ${esc(h)}</p>`).join('')}
        ${used < task.hints.length && !(task.fromHints && !timed) && !attempt.passed[task.id] && !done ? `<button class="link" data-hint="${task.id}">Hint ${timed ? `(−${HINT_COSTS[used]} pts)` : '(free in warm-up)'}</button>` : ''}
      </section>`;
    }).join('');

    const actions = done ? '' : `<div class="card actions">
        <div><strong>1.</strong> <button class="primary" id="download">${timed && !started ? 'Download and start the clock' : 'Download workbook'}</button>
          <small>${esc(mission.fileName)}</small>
          ${mission.extraFile ? `<button id="extra">Download ${esc(mission.extraFile.name)}</button>` : ''}</div>
        <div><strong>2.</strong> Open it in Excel. (Can't find it? Press <kbd>Ctrl</kbd>+<kbd>J</kbd> in your browser, or look in your Downloads folder.) If a yellow bar appears, click <em>Enable Editing</em>. ${['format', 'list', 'data', 'page', 'layout', 'names', 'tables2', 'charts2', 'inspect', 'moving', 'oops', 'finishing'].includes(level.checker) ? 'Do the tasks' : 'Fill the yellow cells'} and press <kbd>Ctrl</kbd>+<kbd>S</kbd>.</div>
        <div><strong>3.</strong> <label class="drop" id="drop">Drop your saved workbook here, or click to choose it
          <input type="file" id="upload" accept=".xlsx,.xlsm"></label>
          <small>Your file is read inside this browser. It is never sent anywhere.</small></div>
      </div>`;

    // After an upload, what needs fixing comes first and the upload box follows it.
    const checked = !!(feedback && feedback.tasks);
    let banner = '';
    if (feedback && feedback.fatal) banner = `<div class="banner bad">${esc(feedback.fatal)}</div>`;
    else if (done) banner = resultBanner(level, mode, attempt);
    else if (feedback && feedback.tasks) banner = `<div class="banner bad">${esc(level.reactions.fail)} Fix it in Excel, save, and upload again.</div>`;

    show(`${steps(level, mode)}
      <p class="eyebrow">${timed ? 'Timed challenge' : 'Guided warm-up'}</p>
      <h1>${timed ? esc(level.challenge.heading) : 'Now do it in real Excel'}</h1>
      ${timed ? `<div class="timer" id="timer">${mmss(level.challenge.timeLimit)}</div>` : ''}
      ${banner}
      ${timed && !started ? '<p><button class="showme" data-demo="tricks">👀 First time? Let Pip warm you up (no clock)</button></p>' : ''}
      ${!timed && !checked ? '<p><button class="showme" data-demo="file">👀 First time with the file? Pip shows you</button></p>' : ''}
      ${checked ? '' : actions}
      ${visible ? tasks : `<div class="card"><p>${level.challenge.tasks.length} tasks, ${level.challenge.timeLimit / 60} minutes. They appear when you download the workbook.</p>
        <p class="fine">★ all correct &nbsp; ★★ in time, with 2 hints or fewer &nbsp; ★★★ in time, no hints, right on the first upload</p></div>`}
      ${checked ? actions : ''}
      <div class="row">
        ${!timed ? '<button class="primary" id="to-challenge">Go to the timed challenge</button>' : ''}
        ${started || done || attempt.uploads ? `<button id="restart">${timed ? 'New attempt (new numbers)' : 'Start the warm-up over'}</button>` : ''}
        <button id="home">Mission map</button>
      </div>`);

    wireSteps(level);
    on('#home', 'click', map);
    on('[data-demo]', 'click', el => learn(level, el.dataset.demo));
    on('[data-explain]', 'click', el => {
      const task = mission.tasks[Number(el.dataset.explain)];
      if (timed) {
        attempt.explained = { ...attempt.explained, [task.id]: true };
        persist();
        el.textContent = '🧑‍🏫 Pip, show me what went wrong';
      }
      XQExplain.open({ mission, book: feedback.book, task, columns: level[mode].colWidths });
    });
    on('[data-view]', 'click', el => {
      attempt.view = Number(el.dataset.view);
      const y = window.scrollY;
      work(level, mode, feedback);
      window.scrollTo(0, y);
    });
    on('#to-challenge', 'click', () => work(level, 'challenge'));
    on('#restart', 'click', () => {
      if (!done && timed && !confirm('Abandon this attempt and start again with new numbers?')) return;
      p[mode] = newAttempt();
      persist();
      work(level, mode);
    });
    on('#download', 'click', () => {
      download(mission);
      if (!attempt.startedAt) {
        attempt.startedAt = Date.now();
        persist();
        work(level, mode);
      }
    });
    on('#extra', 'click', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([mission.extraFile.text], { type: 'text/csv' }));
      a.download = mission.extraFile.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    on('[data-hint]', 'click', el => {
      attempt.hints[el.dataset.hint] = (attempt.hints[el.dataset.hint] || 0) + 1;
      persist();
      const y = window.scrollY;
      work(level, mode, feedback);
      window.scrollTo(0, y);
    });
    on('#upload', 'change', el => el.files[0] && submit(level, mode, mission, el.files[0]));
    on('#drop', 'dragover', (el, e) => { e.preventDefault(); el.classList.add('over'); });
    on('#drop', 'dragleave', el => el.classList.remove('over'));
    on('#drop', 'drop', (el, e) => {
      e.preventDefault();
      if (e.dataTransfer.files[0]) submit(level, mode, mission, e.dataTransfer.files[0]);
    });

    if (timed) {
      const el = document.getElementById('timer');
      let before = null;
      const tick = () => {
        const left = level.challenge.timeLimit - (done ? done.seconds : elapsed(attempt));
        // Beeps when one minute is left and again when time runs out.
        if (before !== null && ((before > 60 && left <= 60) || (before > 0 && left <= 0))) XQSound.play('warning');
        before = left;
        el.textContent = left >= 0 ? mmss(Math.ceil(left)) : '+' + mmss(-left);
        el.classList.toggle('low', left < 60);
      };
      tick();
      if (started && !done) clock = setInterval(tick, 500);
    }
  }

  async function submit(level, mode, mission, file) {
    const p = progress(level);
    const attempt = p[mode];
    const seconds = elapsed(attempt);
    let result;
    try {
      result = await XQMission.grade(level, mission, await file.arrayBuffer());
    } catch (e) {
      console.error(e);
      result = { fatal: e instanceof XQXlsxRead.UploadError ? e.message : 'I could not read that file. Save it from Excel as .xlsx and try again.' };
    }
    // A wrong or damaged file costs nothing: no upload counted, streak untouched.
    if (!result.fatal) {
      score(level, mode, attempt, result, seconds);
      XQReview.note(save);
      XQFun.cleared(save, { levelId: level.id, mode, stars: attempt.result && attempt.result.stars, allOk: result.tasks.every(t => t.ok) });
      persist();
    }
    work(level, mode, result);
    if (result.fatal || !result.tasks.every(t => t.ok)) XQSound.play('wrong');
    else if (mode === 'guided') XQSound.play('solved');
    else {
      XQSound.play('fanfare');
      // One ding per star, a step higher each time.
      for (let i = 0; i < attempt.result.stars; i++) XQSound.play('good', { rate: 1 + i * 0.2, delay: 2300 + i * 350 });
    }
  }

  function score(level, mode, attempt, result, seconds) {
    const p = progress(level);
    attempt.uploads++;
    const timed = mode === 'challenge';
    for (const task of result.tasks) {
      if (timed && attempt.uploads === 1) {
        if (task.ok) {
          save.streak++;
          save.bestStreak = Math.max(save.bestStreak, save.streak);
          attempt.streakBonus += 10 * Math.min(save.streak, 5);
        } else save.streak = 0;
      }
      attempt.passed[task.id] = task.ok;
    }
    delete attempt.view;

    if (result.tasks.every(t => t.ok)) {
      if (timed) {
        const limit = level.challenge.timeLimit;
        const inTime = seconds <= limit;
        const hints = Object.values(attempt.hints).reduce((a, b) => a + b, 0) + explainedCount(attempt);
        const earned = inTime && hints === 0 && attempt.uploads === 1 ? 3 : (inTime && hints <= 2 ? 2 : 1);
        const base = 100 * result.tasks.length;
        const timeBonus = inTime ? Math.floor((limit - seconds) / 5) : 0;
        const hintCost = spentOnHints(attempt);
        const total = Math.max(0, base + attempt.streakBonus + timeBonus - hintCost);
        attempt.result = { stars: earned, base, streakBonus: attempt.streakBonus, timeBonus, hintCost, total, seconds, inTime, record: total > p.best };
        p.stars = Math.max(p.stars, earned);
        p.best = Math.max(p.best, total);
        p.bestTime = p.bestTime === null ? seconds : Math.min(p.bestTime, seconds);
      } else {
        attempt.result = { first: !p.guidedDone, seconds };
        p.guidedDone = true;
        p.guidedPoints = 30 * result.tasks.length;
      }
    }
    persist();
  }

  function resultBanner(level, mode, attempt) {
    const r = attempt.result;
    if (mode === 'guided') {
      return `<div class="banner good"><strong>Warm-up cleared!</strong> ${r.first ? `+${progress(level).guidedPoints} points. ` : ''}You're ready for the clock.</div>`;
    }
    const confetti = Array.from({ length: 40 }, (_, i) =>
      `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 10) / 8}s;background:hsl(${(i * 47) % 360} 80% 55%)"></i>`).join('');
    return `<div class="confetti" aria-hidden="true">${confetti}</div>
      <div class="banner good result">
        <div class="stars big">${stars(r.stars)}</div>
        <strong>${esc(r.inTime ? level.reactions.win : level.reactions.late)}</strong>
        <table>
          <tr><td>Tasks</td><td>+${r.base}</td></tr>
          <tr><td>First-try streak bonus</td><td>+${r.streakBonus}</td></tr>
          <tr><td>Time bonus (${mmss(r.seconds)} used)</td><td>+${r.timeBonus}</td></tr>
          <tr><td>Hints</td><td>−${r.hintCost}</td></tr>
          <tr class="sum"><td>Score</td><td>${r.total}${r.record ? ' · new best!' : ''}</td></tr>
        </table>
      </div>`;
  }

  // Dropping a file outside the box should not navigate away from the game.
  window.addEventListener('dragover', e => e.preventDefault());
  window.addEventListener('drop', e => e.preventDefault());
  document.getElementById('home-link').addEventListener('click', home);
  home();
})();
