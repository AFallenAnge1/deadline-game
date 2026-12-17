/*
 * Daily review: five warm-up skills the player has already done, mixed across missions, with new numbers
 * and no walkthrough. A skill done without help comes back later each time; one that needed help comes back
 * tomorrow. Progress is kept in save.review as { "mission|task": { box, due, proved?, retained?, misses? } },
 * with due and proved as day numbers.
 *
 * Skill levels: Learned (done once), Proficient (done in a due review with no help), Retained (done that way
 * again at least a week later). Needing help drops the skill back to Learned.
 */
(function () {
  'use strict';

  const WAIT = [1, 3, 7, 21]; // days until the next review, by how many times in a row it went well
  const SIZE = 5;
  const WEEK = 7;
  const NAMES = ['Learned', 'Proficient', 'Retained'];

  const today = () => {
    const d = new Date();
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  };
  const keyOf = (level, task) => level.id + '|' + task.id;

  // Every warm-up skill the player has done at least once, in Try it or in real Excel.
  function learned(save) {
    return XQ_LEVELS.flatMap(level => {
      const p = save.levels[level.id];
      if (!p) return [];
      const passed = (p.guided && p.guided.passed) || {};
      return level.guided.tasks
        .filter(t => p.guidedDone || p.stars > 0 || (p.tried || {})[t.id] || passed[t.id])
        .map(t => keyOf(level, t));
    });
  }

  // Puts newly learned skills on the calendar, `wait` days from `day`.
  function note(save, day = today(), wait = WAIT[0]) {
    save.review = save.review || {};
    for (const key of learned(save)) save.review[key] = save.review[key] || { box: 0, due: day + wait };
  }

  const known = key => {
    const [id, task] = key.split('|');
    const level = XQ_LEVELS.find(l => l.id === id);
    return !!level && level.guided.tasks.some(t => t.id === task);
  };
  const all = save => Object.keys(save.review || {}).filter(known);

  // The most overdue and shakiest first, taking one mission at a time so a session is mixed.
  function pick(save, keys, size = SIZE) {
    const items = save.review;
    const queues = new Map();
    for (const key of [...keys].sort((a, b) => items[a].due - items[b].due || items[a].box - items[b].box)) {
      const id = key.split('|')[0];
      if (!queues.has(id)) queues.set(id, []);
      queues.get(id).push(key);
    }
    const out = [];
    while (out.length < size && [...queues.values()].some(q => q.length)) {
      for (const q of queues.values()) if (q.length && out.length < size) out.push(q.shift());
    }
    return out;
  }

  const due = (save, day = today()) => all(save).filter(key => save.review[key].due <= day);

  /* clean: solved with no hint, explanation or wrong try. Practising before a skill is due
     does not move it further off, so a skill cannot be crammed to the top in one sitting. */
  function record(save, key, clean, day = today()) {
    const item = save.review[key];
    if (!clean) {
      Object.assign(item, { box: 0, due: day + WAIT[0], misses: (item.misses || 0) + 1 });
      delete item.proved;
      delete item.retained;
    } else if (item.due <= day) {
      const proved = provedOn(item);
      if (proved === undefined) item.proved = day;
      else {
        item.proved = proved;
        if (day - proved >= WEEK) item.retained = true;
      }
      item.box = Math.min(item.box + 1, WAIT.length - 1);
      item.due = day + WAIT[item.box];
    }
  }

  // Reviews done before levels existed: the last good one was one wait before the next is due.
  const provedOn = item => item.proved !== undefined ? item.proved : (item.box ? item.due - WAIT[item.box] : undefined);
  // 0 Learned, 1 Proficient, 2 Retained.
  const levelOf = item => item.retained ? 2 : (provedOn(item) !== undefined ? 1 : 0);

  // How many of a mission's skills are at each level.
  function summary(save, level) {
    const counts = [0, 0, 0];
    for (const task of level.guided.tasks) {
      const item = (save.review || {})[keyOf(level, task)];
      if (item) counts[levelOf(item)]++;
    }
    return { counts, total: level.guided.tasks.length, names: NAMES };
  }

  const taskOf = key => {
    const [id, taskId] = key.split('|');
    const level = XQ_LEVELS.find(l => l.id === id);
    return { level, task: level.guided.tasks.find(t => t.id === taskId) };
  };

  // Lowest level first, then the ones that have needed help most often.
  const weakest = save => all(save).sort((a, b) => {
    const x = save.review[a], y = save.review[b];
    return levelOf(x) - levelOf(y) || (y.misses || 0) - (x.misses || 0) || x.due - y.due;
  });

  function when(day) {
    const days = day - today();
    return days <= 0 ? 'ready now' : days === 1 ? 'tomorrow' : `in ${days} days`;
  }

  /* The list of what the player really knows. options = { save, show(html), home() } */
  function skills({ save, show, home }) {
    const keys = weakest(save);
    const counts = [0, 0, 0];
    for (const key of keys) counts[levelOf(save.review[key])]++;
    const shaky = keys.filter(k => levelOf(save.review[k]) < 2).slice(0, 10);
    show(`<p class="eyebrow">My skills</p>
      <h1>What you really know</h1>
      <div class="levels">${NAMES.map((name, i) => `<div class="card level-${i}"><strong>${counts[i]}</strong>${name}</div>`).join('')}</div>
      <p class="fine"><b>Learned</b>: you have done it once. <b>Proficient</b>: you did it in the daily review with no help.
        <b>Retained</b>: you did it again with no help at least a week later.</p>
      <div class="card"><h3>Weakest skills</h3>${shaky.length ? shaky.map(key => {
        const item = save.review[key], { level, task } = taskOf(key);
        return `<p><span class="tag">${NAMES[levelOf(item)]}</span> <strong>${task.title}</strong> · ${level.topic}
          <small>${item.misses ? `Needed help ${item.misses === 1 ? 'once' : item.misses + ' times'}. ` : ''}Review ${when(item.due)}.</small></p>`;
      }).join('') : '<p>Every skill you have started is Retained.</p>'}</div>
      <div class="row"><button class="primary" id="skills-home">Done</button></div>`);
    document.getElementById('skills-home').addEventListener('click', home);
  }

  // What the home and map screens show about the review.
  function card(save) {
    const total = all(save).length;
    if (!total) return '';
    const waiting = due(save).length;
    const next = Math.min(...all(save).map(k => save.review[k].due)) - today();
    return `<div class="card review-card">
      <div><strong>Daily review</strong>
        <small>${waiting ? `${waiting} ${waiting === 1 ? 'skill is' : 'skills are'} ready. Use them again so they stick.` : `Nothing is due. The next one is ready ${next <= 1 ? 'tomorrow' : `in ${next} days`}.`}</small></div>
      <div class="row">
        <button id="skills-open">My skills</button>
        <button id="review-start"${waiting ? ' class="primary"' : ''}>${waiting ? `Review ${Math.min(waiting, SIZE)} now →` : 'Practise anyway'}</button>
      </div>
    </div>`;
  }

  const practiceFor = skill => ({ cf: XQCf.practice, pivot: XQPivot.practice, chart: XQChart.practice, format: XQTools.practice, list: XQTools.practice, page: XQTools.practice, layout: XQTools.practice, names: XQTools.practice, tables2: XQTools.practice, charts2: XQTools.practice, inspect: XQTools.practice, moving: XQTools.practice, oops: XQTools.practice, finishing: XQTools.practice, data: XQTools.practice }[skill] || XQPractice.start);

  /* One session. options = { save, persist(), show(html), home() } */
  function start(options) {
    const { save, persist, show, home } = options;
    const waiting = due(save);
    const keys = pick(save, waiting.length ? waiting : all(save));
    const done = []; // { key, clean, skipped }

    function summary() {
      const clean = done.filter(d => d.clean).length;
      show(`<p class="eyebrow">Daily review</p>
        <h1>${clean} of ${done.length} from memory</h1>
        <div class="card">${done.map(d => {
          const [id, taskId] = d.key.split('|');
          const level = XQ_LEVELS.find(l => l.id === id);
          const days = save.review[d.key].due - today();
          return `<p>${d.clean ? '✓' : '↻'} <strong>${level.guided.tasks.find(t => t.id === taskId).title}</strong> · ${level.topic}
            <small>${d.skipped ? 'Skipped. ' : d.clean ? '' : 'Needed help. '}${d.change}Back ${days <= 1 ? 'tomorrow' : `in ${days} days`}.</small></p>`;
        }).join('')}</div>
        <div class="row"><button class="primary" id="review-home">Done</button></div>`);
      document.getElementById('review-home').addEventListener('click', home);
    }

    function ask(n) {
      if (n >= keys.length) return summary();
      const key = keys[n];
      const [id, taskId] = key.split('|');
      const level = XQ_LEVELS.find(l => l.id === id);
      const mission = XQMission.create(level, 'guided', 1000 + Math.floor(Math.random() * 9000));
      const index = mission.tasks.findIndex(t => t.id === taskId);

      show(`<p class="eyebrow">Daily review · no walkthrough, new numbers</p><div id="try" class="screen try review"></div>`);
      document.body.classList.add('split');
      const container = document.getElementById('try');
      let missed = false, settled = false;
      const skip = document.createElement('button');
      const settle = (clean, skipped) => {
        if (settled) return;
        settled = true;
        const before = levelOf(save.review[key]);
        record(save, key, clean);
        const after = levelOf(save.review[key]);
        done.push({ key, clean, skipped, change: after === before ? '' : `Now ${NAMES[after]}. ` });
        persist();
      };

      const skill = XQExplain.skillOf(mission, mission.tasks[index].targets[0]);
      const ready = level.checker === 'dashboard' && (skill === 'chart' || skill === 'cf') ? XQCheckers.dashboard.filled(mission) : mission;
      practiceFor(skill)({
        container, mission: ready, index,
        columns: level.guided.colWidths,
        pip: XQTour.PIP,
        onDemo: () => {},
        onMiss: () => { missed = true; },
        onSolved: () => { settle(!missed, false); skip.hidden = true; },
        buttons: [{ label: n + 1 < keys.length ? 'Next →' : 'See how I did →', primary: true, go: () => ask(n + 1) }]
      });
      container.querySelector('.pip-count').textContent = `Daily review · ${n + 1} of ${keys.length}`;
      for (const button of container.querySelectorAll('.try-hint, .try-why')) button.addEventListener('click', () => { missed = true; });

      skip.textContent = 'Skip for now';
      skip.addEventListener('click', () => {
        settle(false, true);
        ask(n + 1);
      });
      container.querySelector('.try-next').before(skip);
    }

    ask(0);
  }

  window.XQReview = { note, due, pick, record, learned, card, start, skills, summary, levelOf, today, WAIT };
})();
