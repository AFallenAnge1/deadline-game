/*
 * Practice exams: several projects, one clock, no hints, no walkthroughs, and no marks until the end.
 * Each project is a mission's timed challenge with new numbers.
 * Progress is kept in save.exams[id] = { projects: [{ level, seed, marks?: [{ ok, issues }] }], startedAt, finishedAt?, best? }.
 */
(function () {
  'use strict';

  // One project is drawn from each pool; a level listed in two pools is never picked twice.
  const EXAMS = [
    {
      id: 'mo210', track: 'mos', code: 'MO-210', title: 'Practice exam: Associate', minutes: 50,
      pools: [['printing', 'names', 'inspect', 'finishing'], ['printing', 'names', 'inspect', 'finishing'], ['cells', 'layout', 'moving'], ['tables', 'tables2'], ['functions', 'references', 'ifs', 'text', 'lists'], ['charts', 'charts2']]
    },
    {
      id: 'mo211', track: 'mos', code: 'MO-211', title: 'Practice exam: Expert', minutes: 50,
      pools: [['wbsafety'], ['condformat', 'datafeatures', 'subtotals'], ['condformat', 'datafeatures', 'subtotals'], ['sumifs', 'logic2', 'smart', 'dates', 'whatif', 'datatools'], ['xlookup', 'lookups', 'arrays'], ['pivot', 'pivotplus', 'advcharts', 'chartplus']]
    }
  ];

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const newSeed = () => 1000 + Math.floor(Math.random() * 9000);
  const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const levelOf = id => XQ_LEVELS.find(l => l.id === id);
  // The real exam describes the result wanted, not the command, so the practice exam drops "Use SORT" and the like.
  const asExam = text => text.replace(/,? (?:using|with) (?:a )?[A-Z]{3,}(?![A-Za-z])(?=[.:])/g, '').replace(/ ?Use (?:a nested )?[A-Z]{2,}\./g, '');
  const missionOf = project => XQMission.create(levelOf(project.level), 'challenge', project.seed);
  const left = (exam, state) => Math.max(0, exam.minutes * 60 - Math.floor((Date.now() - state.startedAt) / 1000));

  function draw(exam) {
    const used = new Set();
    return exam.pools.map(pool => {
      const free = pool.filter(id => !used.has(id));
      const level = free[Math.floor(Math.random() * free.length)];
      used.add(level);
      return { level, seed: newSeed() };
    });
  }

  // { right, total, percent } over every task of every project; a project never uploaded scores nothing.
  function score(state) {
    let right = 0, total = 0;
    for (const project of state.projects) {
      total += missionOf(project).tasks.length;
      right += (project.marks || []).filter(m => m.ok).length;
    }
    return { right, total, percent: Math.round(right / total * 100) };
  }

  // Cards under a path's map.
  function card(save, trackId) {
    return EXAMS.filter(exam => exam.track === trackId).map(exam => {
      const state = (save.exams || {})[exam.id];
      const status = state && !state.finishedAt && state.startedAt ? 'In progress: the clock is running.'
        : state && state.best !== undefined ? `Best score: ${state.best}%`
        : `${exam.pools.length} projects, ${exam.minutes} minutes, no hints. Marks at the end.`;
      return `<div class="card review-card">
        <div><strong>${esc(exam.title)} (${exam.code})</strong><small>${esc(status)}</small></div>
        <button data-exam="${exam.id}">Open →</button>
      </div>`;
    }).join('');
  }

  function download(name, data, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  /* options = { save, persist(), show(html), back() } */
  function open(id, options, note) {
    const { save, persist, show, back } = options;
    const exam = EXAMS.find(e => e.id === id);
    save.exams = save.exams || {};
    const state = save.exams[id] = save.exams[id] || {};
    const $ = s => document.querySelector(s);
    const again = next => {
      const y = window.scrollY;
      open(id, options, next);
      window.scrollTo(0, y);
    };
    const start = () => {
      Object.assign(state, { projects: draw(exam), startedAt: Date.now(), finishedAt: null });
      persist();
      open(id, options);
      window.scrollTo(0, 0);
    };
    const finish = () => {
      state.finishedAt = Date.now();
      state.best = Math.max(state.best || 0, score(state).percent);
      persist();
      open(id, options);
      window.scrollTo(0, 0);
    };
    if (state.startedAt && !state.finishedAt && !left(exam, state)) return finish();

    const running = state.startedAt && !state.finishedAt;
    let body;
    if (!state.startedAt) {
      body = `<div class="card"><p>${exam.pools.length} projects, each its own workbook. One clock of ${exam.minutes} minutes for all of them.</p>
          <p>No hints, no walkthroughs, and you do not see what was right until you finish. You may skip a project and come back.</p>
          <p>The real exam puts the tasks in a panel beside the file. You can mark a task for review or restart a project, and Help is switched off. You pass with 700 out of 1000, which is a scaled score and not a percentage.</p>
          <p>This practice can only mark some skills. Also watch the “Also good to know” chapter in each mission.</p>
          <p class="fine">These are original practice tasks, not exam questions, and the score here is not Microsoft's score.</p></div>`;
    } else if (running) {
      body = `<div class="timer" id="exam-timer">${clock(left(exam, state))}</div>` + state.projects.map((project, i) => {
        const level = levelOf(project.level), mission = missionOf(project);
        return `<section class="card task ${project.marks ? 'pass' : ''}">
          <h3><span class="badge">${i + 1}</span> Project ${i + 1}: ${esc(level.story.from.split(',')[0])}'s file <small>${project.marks ? 'uploaded' : 'not uploaded yet'}</small></h3>
          <p>${esc(level.note || 'Fill the yellow cells with formulas. Save (Ctrl+S), then upload.')}</p>
          <ol>${mission.tasks.map(t => `<li>${esc(asExam(t.text))}</li>`).join('')}</ol>
          <p><button data-get="${i}">Download workbook</button>
            ${mission.extraFile ? `<button data-extra="${i}">Download ${esc(mission.extraFile.name)}</button>` : ''}
            <label class="drop">${project.marks ? 'Upload again' : 'Upload your saved workbook'}<input type="file" data-send="${i}" accept=".xlsx,.xlsm"></label></p>
        </section>`;
      }).join('');
    } else {
      const s = score(state);
      body = `<div class="banner ${s.percent >= 80 ? 'good' : 'bad'}"><strong>${s.right} of ${s.total} tasks right (${s.percent}%)</strong><br>${s.percent >= 80 ? 'Strong. Take an official practice test next.' : 'Practise the projects below that lost marks, then sit it again.'}</div>` + state.projects.map((project, i) => {
        const level = levelOf(project.level), mission = missionOf(project);
        const marks = project.marks || [];
        const missed = mission.tasks.map((t, n) => ({ t, m: marks[n] })).filter(x => !x.m || !x.m.ok);
        return `<section class="card task ${missed.length ? 'fail' : 'pass'}">
          <h3><span class="badge">${missed.length ? i + 1 : '✓'}</span> Project ${i + 1}: ${esc(level.topic)} <small>${mission.tasks.length - missed.length} of ${mission.tasks.length}</small></h3>
          ${missed.length ? `<div class="feedback"><ul>${missed.map(x => `<li><strong>${esc(x.t.title)}:</strong> ${esc(x.m ? x.m.issues.join(' ') : 'not uploaded')}</li>`).join('')}</ul></div>` : ''}
        </section>`;
      }).join('');
    }

    show(`<p class="eyebrow">${exam.code} · practice exam</p>
      <h1>${esc(exam.title)}</h1>
      ${note ? `<div class="banner ${note.bad ? 'bad' : 'good'}">${esc(note.text)}</div>` : ''}
      ${body}
      <div class="row">
        ${running ? '<button class="primary" id="exam-finish">Finish and see my score</button>' : `<button class="primary" id="exam-start">${state.startedAt ? 'Sit it again (new projects)' : 'Start the clock'}</button>`}
        <button id="exam-back">Mission map</button>
      </div>`);

    $('#exam-back').addEventListener('click', back);
    const starter = $('#exam-start');
    if (starter) starter.addEventListener('click', start);
    if (!running) return;

    $('#exam-finish').addEventListener('click', () => {
      const missing = state.projects.filter(p => !p.marks).length;
      if (!missing || confirm(`${missing} project(s) not uploaded yet. Finish anyway?`)) finish();
    });
    const tick = setInterval(() => {
      const timer = $('#exam-timer');
      if (!timer) return clearInterval(tick);
      const seconds = left(exam, state);
      timer.textContent = clock(seconds);
      if (!seconds) { clearInterval(tick); finish(); }
    }, 500);
    document.querySelectorAll('[data-get]').forEach(b => b.addEventListener('click', () => {
      const mission = missionOf(state.projects[b.dataset.get]);
      download(mission.fileName, mission.workbook(), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }));
    document.querySelectorAll('[data-extra]').forEach(b => b.addEventListener('click', () => {
      const { extraFile } = missionOf(state.projects[b.dataset.extra]);
      download(extraFile.name, extraFile.text, 'text/csv');
    }));
    document.querySelectorAll('[data-send]').forEach(input => input.addEventListener('change', async () => {
      const file = input.files[0];
      if (!file) return;
      const i = Number(input.dataset.send), project = state.projects[i];
      let result;
      try {
        result = await XQMission.grade(levelOf(project.level), missionOf(project), await file.arrayBuffer());
      } catch (e) {
        console.error(e);
        result = { fatal: e instanceof XQXlsxRead.UploadError ? e.message : 'I could not read that file. Save it from Excel as .xlsx and try again.' };
      }
      // Time may have run out, or the screen may have been left, while the file was being read.
      if (!$('#exam-timer')) return;
      if (!left(exam, state)) return finish();
      if (result.fatal) return again({ bad: true, text: `Project ${i + 1}: ${result.fatal}` });
      project.marks = result.tasks.map(t => ({ ok: t.ok, issues: t.issues.map(s => s.cells.join(', ') + ' — ' + s.text) }));
      persist();
      again({ text: `Project ${i + 1} received.` });
    }));
  }

  window.XQExam = { card, open, score, EXAMS };
})();
