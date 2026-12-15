/*
 * Charts on the pretend Excel: the Insert buttons, the drawing, the "Try it" round,
 * and Pip's explanation of a mistake.
 */
(function () {
  'use strict';

  const F = XQFormula;
  const { problems, closest, blockOf, NAMES, WHERE } = XQCheckers.chart;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const TYPES = [['column', 'Column'], ['bar', 'Bar'], ['line', 'Line'], ['pie', 'Pie']];
  const COLOURS = ['#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47'];

  // The newer chart families only appear when a task needs one, so that a beginner is not offered a waterfall.
  const ADVANCED = [['waterfall', 'Waterfall'], ['histogram', 'Histogram'], ['box', 'Box & Whisker'], ['funnel', 'Funnel'], ['treemap', 'Treemap'], ['sunburst', 'Sunburst'], ['combo', 'Combo']];
  const isAdvanced = type => ADVANCED.some(t => t[0] === type);
  const bar = more => `<div class="xl-cfbar"><span>Insert chart</span>${TYPES.concat(more ? ADVANCED : []).map(([id, name]) =>
    `<button type="button" data-t="chart:${id}">${name}</button>`).join('')}<button type="button" data-t="labels">Data Labels</button>${more ? '<button type="button" data-t="secondary">Secondary Axis</button>' : ''}</div>`;

  const sum = list => list.reduce((a, b) => a + b, 0);
  // Quartiles the way Excel's exclusive method finds them.
  function quartile(sorted, q) {
    const at = (sorted.length + 1) * q - 1;
    const lo = Math.max(0, Math.min(sorted.length - 1, Math.floor(at))), hi = Math.max(0, Math.min(sorted.length - 1, Math.ceil(at)));
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (at - Math.floor(at));
  }

  // The drawings of the newer chart families: a rough picture of each, not a copy of Excel's.
  function extra(chart, text, rect) {
    const { type, names, numbers } = chart;
    const labels = !!chart.dataLabels;
    const step = 300 / Math.max(1, numbers.length);
    const white = (x, y, words) => `<text x="${x}" y="${y}" text-anchor="middle" fill="#fff">${esc(words)}</text>`;
    if (type === 'waterfall') {
      let run = 0;
      const spans = numbers.map(v => { const from = run; run += v; return [from, run]; });
      const hi = Math.max(1, ...spans.flat()), lo = Math.min(0, ...spans.flat());
      const y = v => 125 - (v - lo) / (hi - lo) * 115;
      return spans.map(([a, b], i) => rect(i * step + step * 0.2, y(Math.max(a, b)), step * 0.6, Math.abs(y(a) - y(b)) || 1, b >= a ? 0 : 1)
        + text(i * step + step / 2, 140, names[i]) + (labels ? text(i * step + step / 2, Math.max(9, y(Math.max(a, b)) - 3), numbers[i]) : '')).join('');
    }
    if (type === 'histogram') {
      const lo = Math.min(...numbers), hi = Math.max(...numbers), bins = 5, width = (hi - lo) / bins || 1;
      const counts = Array.from({ length: bins }, () => 0);
      for (const v of numbers) counts[Math.min(bins - 1, Math.floor((v - lo) / width))]++;
      const top = Math.max(1, ...counts);
      return counts.map((c, i) => rect(i * 56 + 10, 125 - c / top * 110, 54, c / top * 110, 0)
        + text(i * 56 + 37, 140, Math.round(lo + i * width) + '-' + Math.round(lo + (i + 1) * width)) + (labels ? text(i * 56 + 37, 121 - c / top * 110, c) : '')).join('');
    }
    if (type === 'box') {
      const groups = new Map();
      numbers.forEach((v, i) => { const key = names[i] || ''; groups.set(key, (groups.get(key) || []).concat(v)); });
      const hi = Math.max(1, ...numbers), y = v => 125 - v / hi * 115, gap = 300 / groups.size;
      return [...groups].map(([name, list], i) => {
        const s = list.slice().sort((a, b) => a - b), mid = i * gap + gap / 2;
        const [q1, q2, q3] = [0.25, 0.5, 0.75].map(q => quartile(s, q));
        return `<line x1="${mid}" x2="${mid}" y1="${y(s[0])}" y2="${y(s[s.length - 1])}" stroke="#444" />` + rect(mid - 22, y(q3), 44, Math.max(1, y(q1) - y(q3)), 0)
          + `<line x1="${mid - 22}" x2="${mid + 22}" y1="${y(q2)}" y2="${y(q2)}" stroke="#fff" stroke-width="2" />` + text(mid, 140, name || 'All');
      }).join('');
    }
    if (type === 'funnel') {
      const top = Math.max(1, ...numbers), tall = 135 / Math.max(1, numbers.length);
      return numbers.map((v, i) => {
        const w = Math.max(6, v / top * 250);
        return rect(150 - w / 2, i * tall + 3, w, tall - 4, i % 6) + white(150, i * tall + tall / 2 + 3, names[i] + (labels ? ' ' + v : ''));
      }).join('');
    }
    if (type === 'treemap') {
      const items = numbers.map((v, i) => ({ v: Math.max(0, v), name: names[i], i })).sort((a, b) => b.v - a.v);
      let out = '';
      const place = (list, x, y, w, h, across) => {
        if (!list.length) return;
        const first = list[0], words = first.name + (labels ? ' ' + first.v : '');
        if (list.length === 1) {
          out += rect(x + 1, y + 1, w - 2, h - 2, first.i % 6) + white(x + w / 2, y + h / 2 + 3, words);
          return;
        }
        const share = first.v / (sum(list.map(t => t.v)) || 1);
        if (across) {
          out += rect(x + 1, y + 1, w * share - 2, h - 2, first.i % 6) + white(x + w * share / 2, y + h / 2 + 3, words);
          place(list.slice(1), x + w * share, y, w * (1 - share), h, false);
        } else {
          out += rect(x + 1, y + 1, w - 2, h * share - 2, first.i % 6) + white(x + w / 2, y + h * share / 2 + 3, words);
          place(list.slice(1), x, y + h * share, w, h * (1 - share), true);
        }
      };
      place(items, 4, 4, 292, 132, true);
      return out;
    }
    if (type === 'sunburst') {
      const groups = new Map();
      names.forEach((n, i) => {
        const parts = String(n).split(' / ');
        groups.set(parts[0], (groups.get(parts[0]) || []).concat({ name: parts[parts.length - 1], v: Math.max(0, numbers[i]) }));
      });
      const total = sum(numbers.map(v => Math.max(0, v))) || 1;
      const arc = (r1, r2, a, b, colour) => {
        const p = (r, t) => `${150 + r * Math.sin(t * 2 * Math.PI)},${74 - r * Math.cos(t * 2 * Math.PI)}`;
        const big = b - a > 0.5 ? 1 : 0, end = Math.min(b, a + 0.9999);
        return `<path d="M${p(r1, a)} L${p(r2, a)} A${r2},${r2} 0 ${big} 1 ${p(r2, end)} L${p(r1, end)} A${r1},${r1} 0 ${big} 0 ${p(r1, a)} Z" fill="${COLOURS[colour % 6]}" stroke="#fff" />`;
      };
      let turn = 0, g = 0, out = '';
      for (const [name, list] of groups) {
        const share = sum(list.map(t => t.v)) / total;
        out += arc(20, 44, turn, turn + share, g);
        let inner = turn;
        for (const t of list) { out += arc(44, 68, inner, inner + t.v / total, g); inner += t.v / total; }
        const mid = turn + share / 2;
        out += white(150 + 32 * Math.sin(mid * 2 * Math.PI), 77 - 32 * Math.cos(mid * 2 * Math.PI), name);
        turn += share; g++;
      }
      return out;
    }
    if (type === 'combo') {
      const second = chart.numbers2 || [];
      // Without a secondary axis the line shares the columns' scale.
      const top = Math.max(1, ...numbers, ...(chart.secondary ? [] : second)), top2 = chart.secondary ? Math.max(1, ...second) : top;
      const at = second.map((v, i) => `${i * step + step / 2},${125 - v / top2 * 115}`);
      return numbers.map((v, i) => rect(i * step + step * 0.2, 125 - v / top * 115, step * 0.6, v / top * 115, 0) + text(i * step + step / 2, 140, names[i])).join('')
        + (at.length ? `<polyline points="${at.join(' ')}" fill="none" stroke="${COLOURS[1]}" stroke-width="3" />` : '')
        + (labels ? numbers.map((v, i) => text(i * step + step / 2, Math.max(9, 121 - v / top * 115), v)).join('') : '');
    }
    return null;
  }

  // chart = { type, names:[..], numbers:[..], title }
  function drawing(chart) {
    const { type, names, numbers } = chart;
    const max = Math.max(1, ...numbers);
    const text = (x, y, words, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${esc(words)}</text>`;
    const rect = (x, y, w, h, i = 0) => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" fill="${COLOURS[i]}" />`;
    const step = 300 / Math.max(1, numbers.length);
    let body = '';
    const more = extra(chart, text, rect);
    if (more !== null) return `<svg viewBox="0 0 300 148" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${NAMES[type]}">${more}</svg>`;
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
    let words = 0;
    while (c1 + words < c2 && typeof value(c1 + words, r2) === 'string') words++;
    const named = words > 0;
    const first = c1 + words;
    // A heading row above the numbers is not a bar.
    if (r2 > r1 && typeof value(first, r1) === 'string') r1++;
    const series = [];
    for (let c = first; c <= c2; c++) {
      series.push({ labels: named ? refOf(sheet, F.numToCol(c1) + r1, F.numToCol(c1 + words - 1) + r2) : null, values: refOf(sheet, F.numToCol(c) + r1, F.numToCol(c) + r2) });
    }
    const rows = Array.from({ length: r2 - r1 + 1 }, (_, i) => r1 + i);
    const numbers = rows.map(r => Number(value(first, r)) || 0);
    if (!series.length || !numbers.some(n => n)) return null;
    const nameOf = (r, i) => named ? Array.from({ length: words }, (_, w) => String(value(c1 + w, r) ?? '')).join(' / ') : String(i + 1);
    return { series, names: rows.map(nameOf), numbers, numbers2: series.length > 1 ? rows.map(r => Number(value(first + 1, r)) || 0) : null };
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
      title: 'Practice.xlsx - Excel (pretend)', banner: bar(isAdvanced(task.targets[0].chart.type)),
      formula: '<span class="xl-formula"></span>', grid: '', tabs: [sheet], tab: sheet
    }));
    const $ = coach.$;
    const grid = $('.xl-grid'), xl = $('.xl');

    function draw() {
      const at = [grid.scrollTop, grid.scrollLeft];
      const a = F.parseCell(me.from), b = F.parseCell(me.to);
      XQXl.paint(grid, XQXl.grid({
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
      }));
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
      if (!quiet && !gentle && options.onMiss) options.onMiss();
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
        change({ type: hit.dataset.t.slice(6), kinds: hit.dataset.t.slice(6) === 'combo' ? ['column', 'line'] : undefined, title: me.chart ? me.chart.title : '', dataLabels: !!(me.chart && me.chart.dataLabels), ...data });
      } else if (hit.dataset.t === 'labels') {
        if (!me.chart) return coach.wrong('<div>Insert the chart first, then switch on its data labels.</div>', true);
        change({ ...me.chart, dataLabels: !me.chart.dataLabels });
      } else if (hit.dataset.t === 'secondary') {
        if (!me.chart || me.chart.type !== 'combo') return coach.wrong('<div>Insert the combo chart first, then move its line to the secondary axis.</div>', true);
        change({ ...me.chart, secondary: !me.chart.secondary });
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
    grid.scrollTop = Math.max(0, (F.parseCell((task.targets[0].chart.labels || task.targets[0].chart.values).split(':')[0]).row - 4) * 24);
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
    const right = { type: want.type, kinds: want.kinds, secondary: want.secondary, names: data.names, numbers: data.numbers, numbers2: data.numbers2, title: want.title || 'Sales by Region', dataLabels: !!want.dataLabels };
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
      say(WHERE[want.type] ? `In real Excel it is under ${WHERE[want.type]}. Here, press ${ADVANCED.find(t => t[0] === want.type)[1]}.` : `Now pick ${TYPES.find(t => t[0] === want.type)[1]} on the Insert tab.`, `chart:${want.type}`, { range: `${from}:${to}` });
    }
    if (want.secondary) say('Press Secondary Axis, so the line gets a scale of its own. In Excel, pick the combo with Secondary Axis in its name.', 'secondary', { range: `${from}:${to}`, chart: { ...right, secondary: false, title: '', dataLabels: false } });
    say('Click on the words Chart Title and type what the chart shows.', 'title', { range: `${from}:${to}`, chart: { ...right, title: '', dataLabels: false } });
    if (want.dataLabels) say('Press Data Labels, so each number shows on the chart.', 'labels', { range: `${from}:${to}`, chart: { ...right, dataLabels: false } });
    say('A picture anyone can read from across the room. Now close this and make yours.', 'title', { range: `${from}:${to}`, chart: right, happy: true });

    return {
      chart: true, more: isAdvanced(want.type), scroll: true, tabs: [sheet],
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

  window.XQChart = { bar, box, read, practice, stop, lesson, isAdvanced, drawing };
})();
