/*
 * Charts on the pretend Excel: the Insert buttons, the drawing, the "Try it" round,
 * and Pip's explanation of a mistake.
 */
(function () {
  'use strict';

  const F = XQFormula;
  const { problems, closest, blockOf, NAMES } = XQCheckers.chart;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const TYPES = [['column', 'Column'], ['bar', 'Bar'], ['line', 'Line'], ['pie', 'Pie']];
  const COLOURS = ['#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47'];

  const bar = () => `<div class="xl-cfbar"><span>Insert chart</span>${TYPES.map(([id, name]) =>
    `<button type="button" data-t="chart:${id}">${name}</button>`).join('')}<button type="button" data-t="labels">Data Labels</button></div>`;

  // chart = { type, names:[..], numbers:[..], title }
  function drawing(chart) {
    const { type, names, numbers } = chart;
    const max = Math.max(1, ...numbers);
    const text = (x, y, words, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${esc(words)}</text>`;
    const rect = (x, y, w, h, i = 0) => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" fill="${COLOURS[i]}" />`;
    const step = 300 / Math.max(1, numbers.length);
    let body = '';
    if (type === 'column') {
      body = numbers.map((v, i) => rect(i * step + step * 0.2, 125 - v / max * 115, step * 0.6, v / max * 115) + text(i * step + step / 2, 140, names[i])).join('');
    } else if (type === 'bar') {
      const tall = 145 / Math.max(1, numbers.length);
      body = numbers.map((v, i) => rect(62, i * tall + tall * 0.2, v / max * 232, tall * 0.6) + text(56, i * tall + tall / 2 + 4, names[i], 'end')).join('');
    } else if (type === 'line') {
      const at = numbers.map((v, i) => `${i * step + step / 2},${125 - v / max * 115}`);
      body = `<polyline points="${at.join(' ')}" fill="none" stroke="${COLOURS[0]}" stroke-width="3" />` + names.map((n, i) => text(i * step + step / 2, 140, n)).join('');
    } else {
      const total = numbers.reduce((a, b) => a + b, 0) || 1;
      let turn = 0;
      const point = part => `${110 + 68 * Math.sin(part * 2 * Math.PI)},${74 - 68 * Math.cos(part * 2 * Math.PI)}`;
      body = numbers.map((v, i) => {
        const from = turn;
        turn += v / total;
        return `<path d="M110,74 L${point(from)} A68,68 0 ${v / total > 0.5 ? 1 : 0} 1 ${point(Math.min(turn, from + 0.9999))} Z" fill="${COLOURS[i % 6]}" />`
          + rect(205, 20 + i * 20, 10, 10, i % 6) + text(220, 29 + i * 20, names[i], 'start');
      }).join('');
    }
    if (chart.dataLabels) {
      const total = numbers.reduce((a, b) => a + b, 0) || 1;
      const tall = 145 / Math.max(1, numbers.length);
      let turn = 0;
      body += numbers.map((v, i) => {
        if (type === 'bar') return text(62 + v / max * 232 - 4, i * tall + tall / 2 + 4, v, 'end');
        if (type === 'pie') {
          const mid = turn + v / total / 2;
          turn += v / total;
          return text(110 + 46 * Math.sin(mid * 2 * Math.PI), 78 - 46 * Math.cos(mid * 2 * Math.PI), v);
        }
        return text(i * step + step / 2, Math.max(9, 121 - v / max * 115), v);
      }).join('');
    }
    return `<svg viewBox="0 0 300 148" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${NAMES[type]}">${body}</svg>`;
  }

  // `live` lets the title be clicked and typed; Pip's lessons only show it.
  const box = (chart, editing) => `<div class="xl-chart">
    ${editing
      ? `<input data-t="title:input" aria-label="Chart title" autocomplete="off" value="${esc(chart.title)}">`
      : `<button type="button" data-t="title">${esc(chart.title || 'Chart Title')}</button>`}
    ${drawing(chart)}</div>`;

  const refOf = (sheet, from, to) => `'${sheet}'!${from}:${to}`;

  // What Excel makes of a selection: words in the first column name the bars, other columns are numbers.
  function read(cells, sheet, from, to) {
    const a = F.parseCell(from), b = F.parseCell(to);
    const [c1, c2] = [Math.min(a.col, b.col), Math.max(a.col, b.col)];
    let [r1, r2] = [Math.min(a.row, b.row), Math.max(a.row, b.row)];
    const value = (c, r) => (cells[F.numToCol(c) + r] || {}).v;
    const named = c2 > c1 && typeof value(c1, r2) === 'string';
    const first = named ? c1 + 1 : c1;
    // A heading row above the numbers is not a bar.
    if (r2 > r1 && typeof value(first, r1) === 'string') r1++;
    const series = [];
    for (let c = first; c <= c2; c++) {
      series.push({ labels: named ? refOf(sheet, F.numToCol(c1) + r1, F.numToCol(c1) + r2) : null, values: refOf(sheet, F.numToCol(c) + r1, F.numToCol(c) + r2) });
    }
    const rows = Array.from({ length: r2 - r1 + 1 }, (_, i) => r1 + i);
    const numbers = rows.map(r => Number(value(first, r)) || 0);
    if (!series.length || !numbers.some(n => n)) return null;
    return { series, names: rows.map((r, i) => named ? String(value(c1, r) ?? '') : String(i + 1)), numbers };
  }

  /* ---------- "Try it" ---------- */
  const books = {}; // the player's charts, kept per mission and task while the game is open
  let live = null;

  function stop() {
    if (!live) return;
    document.removeEventListener('pointerup', live.onUp);
    live = null;
  }

  const lastRow = cells => Math.max(...Object.keys(cells).map(r => F.parseCell(r).row)) + 1;
  const widths = columns => columns.map((w, i) => [F.numToCol(i + 1), Math.round(w * 7) + 8]);

  // Same options as XQPractice.start.
  function practice(options) {
    stop();
    const { container, mission, index } = options;
    const task = mission.tasks[index];
    const sheet = mission.taskSheet;
    const saved = books[mission.id] = books[mission.id] || {};
    const cells = {};
    for (const [ref, c] of Object.entries(mission.taskCells)) if (c.v !== undefined) cells[ref] = { v: c.v, s: c.s };
    const me = live = { from: 'A1', to: 'A1', dragging: false, editing: false, chart: saved[task.id] || null };
    const coach = XQPractice.coach(options, 'Remove my chart', XQXl.frame({
      title: 'Practice.xlsx - Excel (pretend)', banner: bar(),
      formula: '<span class="xl-formula"></span>', grid: '', tabs: [sheet], tab: sheet
    }));
    const $ = coach.$;
    const grid = $('.xl-grid'), xl = $('.xl');

    function draw() {
      const at = [grid.scrollTop, grid.scrollLeft];
      const a = F.parseCell(me.from), b = F.parseCell(me.to);
      grid.innerHTML = XQXl.grid({
        cols: widths(options.columns),
        rows: Array.from({ length: lastRow(cells) }, (_, i) => i + 1),
        cell: ref => {
          const c = cells[ref], p = F.parseCell(ref);
          const picked = p.row >= Math.min(a.row, b.row) && p.row <= Math.max(a.row, b.row) && p.col >= Math.min(a.col, b.col) && p.col <= Math.max(a.col, b.col);
          const classes = [
            c && (c.s === 'title' || c.s === 'label') ? 'bold' : '',
            c && c.s === 'header' ? 'head' : '',
            c && typeof c.v === 'number' ? 'num' : '',
            picked ? (me.from === me.to ? 'active' : 'range') : ''
          ].filter(Boolean).join(' ');
          return { text: c ? XQPractice.display(c.s, c) : '', classes };
        }
      });
      [grid.scrollTop, grid.scrollLeft] = at;
      $('.xl-name').textContent = me.from === me.to ? me.from : `${me.from}:${me.to}`;
      const old = xl.querySelector('.xl-chart');
      if (old) old.remove();
      if (me.chart) xl.insertAdjacentHTML('beforeend', box(me.chart, me.editing));
    }

    const bookNow = () => ({ sheets: { [sheet]: cells }, names: {}, tables: {}, charts: me.chart ? [{ ...me.chart, sheet }] : [] });

    function judge(quiet) {
      if (!me.chart) return coach.clear();
      const book = bookNow();
      const wrong = problems(book.charts[0], task.targets[0].chart, mission);
      if (!wrong.length) {
        coach.solved('✓ <strong>You did it!</strong> The numbers now read at a glance.', quiet);
        return options.onSolved(index);
      }
      // A missing title is the next step, not a mistake.
      const gentle = wrong[0].kind === 'title' || wrong[0].kind === 'labels';
      coach.wrong(`<div>${esc(wrong[0].text)}</div>`, quiet || gentle, () => XQExplain.open({ mission, book, task, columns: options.columns }));
    }

    function change(chart) {
      me.chart = saved[task.id] = chart;
      me.editing = false;
      draw();
      judge();
    }

    function finishTitle() {
      const input = xl.querySelector('.xl-chart input');
      if (!me.editing || !input) return;
      me.editing = false;
      change({ ...me.chart, title: input.value.trim() });
    }

    xl.addEventListener('click', e => {
      const hit = e.target.closest('[data-t]');
      if (!hit) return;
      if (hit.dataset.t.startsWith('chart:')) {
        const data = read(cells, sheet, me.from, me.to);
        if (!data) {
          XQSound.play('wrong');
          return coach.wrong('<div>Select the names and numbers first: hold the mouse on the first one and drag to the last.</div>', true);
        }
        change({ type: hit.dataset.t.slice(6), title: me.chart ? me.chart.title : '', dataLabels: !!(me.chart && me.chart.dataLabels), ...data });
      } else if (hit.dataset.t === 'labels') {
        if (!me.chart) return coach.wrong('<div>Insert the chart first, then switch on its data labels.</div>', true);
        change({ ...me.chart, dataLabels: !me.chart.dataLabels });
      } else if (hit.dataset.t === 'title') {
        me.editing = true;
        draw();
        const input = xl.querySelector('.xl-chart input');
        input.focus({ preventScroll: true });
        input.select();
      }
    });
    xl.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT') finishTitle();
      if (e.key === 'Escape') { me.editing = false; draw(); }
    });
    xl.addEventListener('focusout', e => { if (e.target.tagName === 'INPUT') setTimeout(finishTitle); });

    grid.addEventListener('pointerdown', e => {
      const hit = e.target.closest('[data-t^="cell:"]');
      if (!hit) return;
      e.preventDefault();
      finishTitle();
      me.dragging = true;
      me.from = me.to = hit.dataset.t.slice(5);
      draw();
    });
    grid.addEventListener('pointerover', e => {
      const cell = me.dragging && e.target.closest('[data-t^="cell:"]');
      if (!cell || cell.dataset.t.slice(5) === me.to) return;
      me.to = cell.dataset.t.slice(5);
      draw();
    });
    me.onUp = () => { me.dragging = false; };
    document.addEventListener('pointerup', me.onUp);

    coach.onReset(() => {
      delete saved[task.id];
      me.chart = null;
      me.editing = false;
      draw();
      coach.clear();
    });
    draw();
    // Long task sheets: start at this task's numbers.
    grid.scrollTop = Math.max(0, (F.parseCell(task.targets[0].chart.labels.split(':')[0]).row - 4) * 24);
    judge(true);
  }

  /* ---------- Pip explains a mistake ---------- */
  // Same arguments as XQExplain.lesson; returns a walkthrough for the tour player.
  function lesson(mission, book, target, issue, columns) {
    const sheet = mission.taskSheet;
    const want = target.chart;
    const [from, to] = blockOf(want).split(':');
    const known = XQCheckers.dashboard.filled(mission).taskCells;
    const cells = {};
    for (const [ref, c] of Object.entries(known)) if (c.v !== undefined) cells[ref] = { v: c.v, s: c.s };
    const data = read(cells, sheet, from, to);
    const right = { type: want.type, names: data.names, numbers: data.numbers, title: want.title || 'Sales by Region', dataLabels: !!want.dataLabels };
    const found = closest(book, mission, want);
    // Only the title missing: keep their chart and finish it. Otherwise start again.
    const nearly = !!found && found.wrong.every(w => w.kind === 'title' || w.kind === 'labels');
    const mine = found && { ...right, type: NAMES[found.chart.type] ? found.chart.type : want.type, title: found.chart.title, dataLabels: !!found.chart.dataLabels };

    const steps = [];
    const say = (text, point, o = {}) => steps.push({ say: text, point, happy: !!o.happy, show: { sheet, range: o.range || null, chart: o.chart || null } });
    say(`Let's look at your chart together. ${issue}`, mine ? 'title' : `cell:${from}`, { chart: mine });
    if (!nearly) {
      if (found) say('We start clean: click the old chart and press the Delete key.', 'title', { chart: mine });
      say(`Select the names AND the numbers: hold the mouse on ${from} and drag to ${to}.`, `cell:${from}`, { range: `${from}:${to}` });
      say(`Now pick ${TYPES.find(t => t[0] === want.type)[1]} on the Insert tab.`, `chart:${want.type}`, { range: `${from}:${to}` });
    }
    say('Click on the words Chart Title and type what the chart shows.', 'title', { range: `${from}:${to}`, chart: { ...right, title: '', dataLabels: false } });
    if (want.dataLabels) say('Press Data Labels, so each number shows on the chart.', 'labels', { range: `${from}:${to}`, chart: { ...right, dataLabels: false } });
    say('A picture anyone can read from across the room. Now close this and make yours.', 'title', { range: `${from}:${to}`, chart: right, happy: true });

    return {
      chart: true, scroll: true, tabs: [sheet],
      sheets: {
        [sheet]: {
          cols: widths(columns),
          rows: Array.from({ length: lastRow(cells) }, (_, i) => i + 1),
          cells: Object.fromEntries(Object.entries(cells).map(([r, c]) => [r, c.v])),
          styles: Object.fromEntries(Object.entries(cells).map(([r, c]) => [r, c.s]))
        }
      },
      chapters: [{ id: 'help', title: 'Pip helps with your chart', sheet, steps }]
    };
  }

  window.XQChart = { bar, box, read, practice, stop, lesson };
})();
