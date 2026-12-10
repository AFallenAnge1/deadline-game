/*
 * The pretend Excel for "select cells, press a button" skills: formatting, and tables, sorting and filtering.
 * One small engine serves the "Try it" round, Pip's walkthroughs and his explanation of a mistake.
 *
 * op = [range, tool, argument?]   e.g. ['B6:B8', 'currency'], ['B1', 'filter', 'East']
 */
(function () {
  'use strict';

  const F = XQFormula;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const BUTTONS = {
    format: [['bold', 'B Bold'], ['fill', '🪣 Fill Color'], ['currency', '$ Currency'], ['percent', '% Percent'], ['date', '📅 Short Date'], ['border', '⊞ All Borders'], ['merge', '⇔ Merge & Center'], ['widen', '↔ AutoFit Width']],
    data: [['custom', '# Number Format…'], ['validate', '✔ Data Validation…'], ['dedupe', '⧉ Remove Duplicates'], ['group', '▤ Group Rows'], ['ungroup', '▭ Ungroup'], ['series', '⋯ Fill Series…']],
    review: [['comment', '💬 New Comment…'], ['unlock', '🔓 Unlock Cells'], ['lock', '🔒 Lock Cells'], ['protect', '🛡 Protect Sheet…'], ['unprotect', 'Unprotect Sheet'], ['structure', '📕 Protect Workbook'], ['calcmanual', '⏸ Manual Calculation'], ['calcauto', '▶ Automatic Calculation']],
    list: [['table', '▦ Format as Table'], ['sortAsc', '↑ Sort A→Z'], ['sortDesc', '↓ Sort Z→A'], ['filter', '⧩ Filter'], ['total', 'Σ Total Row']]
  };
  const nameOf = tool => Object.values(BUTTONS).flat().find(b => b[0] === tool)[1];
  const FMT = { currency: '$#,##0.00', percent: '0%', date: 'm/d/yyyy' };

  const px = width => Math.round(width * 7) + 8;
  const widthOf = p => (p - 8) / 7;

  /* ---------- the engine ---------- */
  // cells = { ref: value | { v, s } }, cols = [[letter, pixels]]
  function from(cells, cols) {
    const state = { cells: {}, styles: {}, widths: {}, merges: [], hidden: [], filtered: null, table: null, validations: [], outline: {}, protection: null, comments: {}, calc: 'auto', structure: false };
    for (const [ref, c] of Object.entries(cells)) {
      const cell = c !== null && typeof c === 'object' ? c : { v: c };
      if (cell.v !== undefined) state.cells[ref] = { v: cell.v, s: cell.s };
    }
    for (const [letter, p] of cols) state.widths[F.colToNum(letter)] = widthOf(p);
    return state;
  }

  const bounds = state => {
    const all = Object.keys(state.cells).map(F.parseCell);
    return { row: Math.max(1, ...all.map(p => p.row)), col: Math.max(1, ...all.map(p => p.col)) };
  };

  function sort(state, col, desc) {
    const end = bounds(state);
    const rows = [];
    // As in Excel, rows hidden by a filter stay where they are.
    for (let r = 2; r <= end.row; r++) if (!state.hidden.includes(r)) rows.push(r);
    const line = r => Array.from({ length: end.col }, (_, i) => state.cells[F.numToCol(i + 1) + r]);
    const sorted = rows.map((r, i) => ({ i, line: line(r) })).sort((a, b) =>
      XQCheckers.list.compare((a.line[col - 1] || {}).v, (b.line[col - 1] || {}).v) * (desc ? -1 : 1) || a.i - b.i);
    sorted.forEach((s, n) => s.line.forEach((cell, i) => { state.cells[F.numToCol(i + 1) + rows[n]] = cell; }));
  }

  function apply(state, [range, tool, argument]) {
    const refs = XQMission.cellsOfRange(range);
    const first = F.parseCell(refs[0]);
    const style = ref => (state.styles[ref] = state.styles[ref] || {});
    if (tool === 'bold' || tool === 'fill' || tool === 'border') refs.forEach(r => { style(r)[tool] = true; });
    else if (FMT[tool]) refs.forEach(r => { style(r).numFmt = FMT[tool]; });
    else if (tool === 'merge') { state.merges.push(range); style(refs[0]).align = 'center'; }
    else if (tool === 'widen') {
      for (const col of new Set(refs.map(r => F.parseCell(r).col))) {
        const longest = Math.max(0, ...refs.filter(r => F.parseCell(r).col === col).map(r => String((state.cells[r] || {}).v ?? '').length));
        state.widths[col] = Math.max(state.widths[col] || 8, longest + 2);
      }
    } else if (tool === 'table') {
      const end = bounds(state);
      state.table = state.table || { ref: `A1:${F.numToCol(end.col)}${end.row}`, totals: null };
    } else if (tool === 'total') {
      // Excel adds up the last column by itself.
      if (state.table) state.table.totals = state.table.totals ? null : { [(state.cells[F.numToCol(bounds(state).col) + 1] || {}).v]: 'sum' };
    } else if (tool === 'unlock' || tool === 'lock') {
      refs.forEach(r => { style(r).unlocked = tool === 'unlock'; });
    } else if (tool === 'comment') {
      const words = String(argument || '').trim();
      if (words) state.comments[refs[0]] = words; else delete state.comments[refs[0]];
    } else if (tool === 'protect') {
      state.protection = { password: !!String(argument || '').trim() };
    } else if (tool === 'unprotect') {
      state.protection = null;
    } else if (tool === 'structure') {
      state.structure = !state.structure;
    } else if (tool === 'calcmanual' || tool === 'calcauto') {
      state.calc = tool === 'calcmanual' ? 'manual' : 'auto';
    } else if (tool === 'custom') {
      refs.forEach(r => { style(r).numFmt = String(argument || 'General'); });
    } else if (tool === 'validate') {
      state.validations = state.validations.filter(v => v.range !== range);
      state.validations.push({ range, kind: argument.kind, a: argument.a, b: argument.b });
    } else if (tool === 'dedupe') {
      // Like Excel: the first of each repeated row stays, the rest are removed and the rows below move up.
      const last = F.parseCell(refs[refs.length - 1]);
      const cols = [...new Set(refs.map(r => F.parseCell(r).col))];
      const seen = new Set(), keep = [];
      for (let r = first.row; r <= last.row; r++) {
        const row = cols.map(c => (state.cells[F.numToCol(c) + r] || {}).v);
        const key = JSON.stringify(row.map(v => typeof v === 'string' ? v.toLowerCase() : v));
        if (!seen.has(key)) { seen.add(key); keep.push(row); }
      }
      for (let r = first.row; r <= last.row; r++) cols.forEach((c, i) => {
        const at = F.numToCol(c) + r, row = keep[r - first.row];
        if (row) state.cells[at] = { v: row[i], s: (state.cells[at] || {}).s }; else delete state.cells[at];
      });
    } else if (tool === 'group' || tool === 'ungroup') {
      for (const row of new Set(refs.map(r => F.parseCell(r).row))) {
        const level = Math.max(0, (state.outline[row] || 0) + (tool === 'group' ? 1 : -1));
        if (level) state.outline[row] = level; else delete state.outline[row];
      }
    } else if (tool === 'series') {
      const start = Number((state.cells[refs[0]] || {}).v), step = Number(argument.step), stop = argument.stop === '' || argument.stop === undefined ? null : Number(argument.stop);
      if (!isNaN(start) && !isNaN(step)) {
        for (const [i, ref] of refs.entries()) {
          const v = Math.round((start + step * i) * 1e9) / 1e9;
          if (stop !== null && (step >= 0 ? v > stop : v < stop)) break;
          state.cells[ref] = { v, s: (state.cells[ref] || {}).s };
        }
      }
    } else if (tool === 'sortAsc' || tool === 'sortDesc') {
      sort(state, first.col, tool === 'sortDesc');
    } else if (tool === 'filter') {
      state.hidden = [];
      state.filtered = null;
      if (argument !== undefined && argument !== null) {
        state.filtered = first.col;
        for (let r = 2; r <= bounds(state).row; r++) if ((state.cells[F.numToCol(first.col) + r] || {}).v !== argument) state.hidden.push(r);
      }
    }
    return state;
  }

  const copy = state => JSON.parse(JSON.stringify(state));
  const run = (start, ops) => ops.reduce(apply, copy(start));

  // The state in the same shape the file reader gives the checkers.
  function bookOf(state, sheet) {
    const t = state.table;
    const tables = {};
    if (t) {
      const [a, b] = t.ref.split(':').map(F.parseCell);
      tables.TABLE1 = { sheet, ref: `${F.numToCol(a.col)}${a.row}:${F.numToCol(b.col)}${b.row + (t.totals ? 1 : 0)}`, totalsRows: t.totals ? 1 : 0, totals: t.totals || {} };
    }
    return {
      sheets: { [sheet]: state.cells }, names: {}, tables, charts: [],
      styles: { [sheet]: state.styles }, widths: { [sheet]: state.widths }, merges: { [sheet]: state.merges },
      hidden: { [sheet]: state.hidden }, filtered: { [sheet]: !!state.filtered },
      validations: { [sheet]: state.validations.map(v => ({ ...v, op: 'between', a: v.kind === 'list' ? v.a : Number(v.a), b: Number(v.b) })) },
      outline: { [sheet]: state.outline },
      protection: state.protection ? { [sheet]: state.protection } : {},
      comments: { [sheet]: state.comments }, calcMode: state.calc, structureLocked: !!state.structure
    };
  }

  /* ---------- drawing ---------- */
  const money = v => (v < 0 ? '-' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const date = v => new Date(Date.UTC(1899, 11, 30) + v * 86400000).toLocaleDateString('en-US', { timeZone: 'UTC' });

  function shown(value, style) {
    if (typeof value !== 'number') return value === undefined ? '' : value;
    const kind = XQCheckers.format.formatKind(style.numFmt || style.base);
    if (kind === 'currency') return money(value);
    if (kind === 'percent') return Math.round(value * 100) + '%';
    if (kind === 'date') return date(value);
    return style.numFmt && style.numFmt !== 'General' ? XQCheckers.data.render(style.numFmt, value) : String(value);
  }

  const within = (ref, range) => {
    if (!range) return false;
    const [a, b] = range.split(':').map(F.parseCell);
    const p = F.parseCell(ref), z = b || a;
    return p.row >= Math.min(a.row, z.row) && p.row <= Math.max(a.row, z.row) && p.col >= Math.min(a.col, z.col) && p.col <= Math.max(a.col, z.col);
  };

  // marks = { range, active, glow: [refs] }
  function view(state, marks = {}) {
    const end = bounds(state);
    const cols = Array.from({ length: Math.max(end.col, 1) }, (_, i) => [F.numToCol(i + 1), px(state.widths[i + 1] || 8.43)]);
    const rows = [];
    for (let r = 1; r <= end.row; r++) if (!state.hidden.includes(r)) rows.push(r);
    rows.push(end.row + 1);

    const merged = {};
    for (const range of state.merges) {
      const refs = XQMission.cellsOfRange(range);
      refs.forEach((ref, i) => { merged[ref] = i ? { skip: true } : { span: refs.length }; });
    }
    const table = state.table;
    const tableEnd = table && F.parseCell(table.ref.split(':')[1]);
    const total = ref => {
      const p = F.parseCell(ref);
      if (!table || !table.totals || p.row !== tableEnd.row + 1) return null;
      if (p.col === 1) return 'Total';
      if (p.col !== tableEnd.col) return '';
      let sum = 0;
      for (let r = 2; r <= tableEnd.row; r++) if (!state.hidden.includes(r)) sum += Number((state.cells[F.numToCol(p.col) + r] || {}).v) || 0;
      return money(sum);
    };

    return XQXl.grid({
      cols,
      rows,
      cell: ref => {
        const p = F.parseCell(ref);
        const cell = state.cells[ref] || {};
        const style = state.styles[ref] || {};
        const inTable = table && p.col <= tableEnd.col && p.row <= tableEnd.row + (table.totals ? 1 : 0);
        const added = total(ref);
        let text = added !== null ? added : shown(cell.v, { numFmt: style.numFmt, base: cell.s === 'money' ? FMT.currency : '' });
        if (inTable && p.row === 1) text += state.filtered === p.col ? ' ⧩' : ' ▾';
        const heading = cell.s === 'title' || cell.s === 'label';
        const tooNarrow = !heading && cell.s !== 'note' && typeof cell.v === 'string' && cell.v.length > (state.widths[p.col] || 8.43) + 1;
        const classes = [
          heading || style.bold || added !== null ? 'bold' : '',
          cell.s === 'header' || (inTable && p.row === 1) ? 'head' : '',
          inTable && p.row > 1 && p.row % 2 === 0 ? 'band' : '',
          style.fill ? 'filled' : '',
          style.unlocked ? 'unlocked' : '',
          state.comments[ref] ? 'noted' : '',
          style.border ? 'boxed' : '',
          style.align === 'center' ? 'mid' : '',
          typeof cell.v === 'number' || (added && p.col > 1) ? 'num' : '',
          tooNarrow ? 'clip' : '',
          state.outline[p.row] && p.col === 1 ? 'grouped' : '',
          within(ref, marks.range) ? 'range' : '',
          marks.active === ref ? 'active' : '',
          (marks.glow || []).includes(ref) ? 'glow' : ''
        ].filter(Boolean).join(' ');
        return { text, classes, ...merged[ref] };
      }
    });
  }

  // `panel` is the column letter whose filter list is open.
  const FORMS = {
    custom: '<span>Format code:</span><input class="xl-in" data-f="code" type="text" size="18" placeholder="for example 0.0&quot; kg&quot;">',
    validate: '<span>Allow:</span><select class="xl-in" data-f="kind"><option value="whole">Whole number between</option><option value="decimal">Decimal between</option><option value="length">Text length between</option><option value="list">List</option></select><input class="xl-in" data-f="a" type="text" size="14" placeholder="Minimum, or list items"><input class="xl-in" data-f="b" type="text" size="8" placeholder="Maximum">',
    comment: '<span>Comment:</span><input class="xl-in" data-f="text" type="text" size="34" placeholder="Type your note">',
    protect: '<span>Password (optional):</span><input class="xl-in" data-f="password" type="text" size="14">',
    series: '<span>Step value:</span><input class="xl-in" data-f="step" type="text" size="5"><span>Stop value:</span><input class="xl-in" data-f="stop" type="text" size="5">'
  };

  function bar(skill, panel, state, form) {
    let list = '';
    // A banner that says what the workbook is doing now.
    const status = skill === 'review' ? `<div class="xl-cfbar xl-status">Sheet: ${state.protection ? '🛡 protected' + (state.protection.password ? ' with a password' : '') : 'not protected'} · Structure: ${state.structure ? '🔒 locked' : 'open'} · Calculation: ${state.calc === 'manual' ? 'Manual' : 'Automatic'}</div>` : '';
    if (form && FORMS[form]) list = `<div class="xl-cfbar xl-form">${FORMS[form]}<button type="button" data-t="apply:${form}">OK</button><button type="button" data-t="apply:">Cancel</button></div>`;
    if (panel) {
      const col = F.colToNum(panel);
      const values = [...new Set(Array.from({ length: bounds(state).row - 1 }, (_, i) => (state.cells[panel + (i + 2)] || {}).v))].sort(XQCheckers.list.compare);
      list = `<div class="xl-cfbar"><span>Show only ${esc((state.cells[F.numToCol(col) + 1] || {}).v)}:</span>${values.map(v =>
        `<button type="button" data-t="pick:${esc(v)}">${esc(v)}</button>`).join('')}<button type="button" data-t="pick:">Show all</button></div>`;
    }
    return `<div class="xl-cfbar xl-tools">${BUTTONS[skill].map(([id, name]) => `<button type="button" data-t="tool:${id}">${esc(name)}</button>`).join('')}</div>${status}${list}`;
  }

  /* ---------- "Try it" ---------- */
  const books = {}; // the player's work, kept per mission while the game is open
  let live = null;

  function stop() {
    if (!live) return;
    document.removeEventListener('pointerup', live.onUp);
    live = null;
  }

  const sheetName = mission => mission.checker === 'list' ? mission.dataSheet : mission.taskSheet;

  function startState(mission, columns) {
    if (mission.checker === 'list') {
      const cells = {};
      mission.columns.forEach((col, i) => {
        const L = F.numToCol(i + 1);
        cells[L + 1] = { v: col.header, s: 'header' };
        mission.rows.forEach((r, n) => { cells[L + (n + 2)] = { v: r[col.key], s: col.style }; });
      });
      return from(cells, mission.columns.map((c, i) => [F.numToCol(i + 1), px(c.width)]));
    }
    // The note row is left out: it is written for the real workbook.
    const cells = { ...mission.taskCells };
    delete cells.A2;
    return from(cells, columns.map((w, i) => [F.numToCol(i + 1), px(w)]));
  }

  // Same options as XQPractice.start.
  function practice(options) {
    stop();
    const { container, mission, index } = options;
    const task = mission.tasks[index];
    const skill = mission.checker;
    // The review missions show a different row of buttons.
    const buttons = mission.id.split('|')[0] === 'wbsafety' ? 'review' : skill;
    const sheet = sheetName(mission);
    const start = startState(mission, options.columns);
    const saved = books[mission.id] = books[mission.id] || { state: copy(start) };
    const me = live = { from: 'A1', to: 'A1', dragging: false, panel: null, touched: false };
    const coach = XQPractice.coach(options, 'Start the sheet over', XQXl.frame({
      title: 'Practice.xlsx - Excel (pretend)', banner: '<div class="xl-toolbox"></div>',
      formula: '<span class="xl-formula"></span>', grid: '', tabs: [sheet], tab: sheet
    }));
    const $ = coach.$;
    const grid = $('.xl-grid'), xl = $('.xl');
    const range = () => me.from === me.to ? me.from : `${me.from}:${me.to}`;

    function draw() {
      const at = [grid.scrollTop, grid.scrollLeft];
      // A selection can be dragged in any direction; ranges are always written top-left first.
      const a = F.parseCell(me.from), b = F.parseCell(me.to);
      me.range = `${F.numToCol(Math.min(a.col, b.col))}${Math.min(a.row, b.row)}:${F.numToCol(Math.max(a.col, b.col))}${Math.max(a.row, b.row)}`;
      grid.innerHTML = view(saved.state, me.from === me.to ? { active: me.from } : { range: me.range });
      [grid.scrollTop, grid.scrollLeft] = at;
      $('.xl-name').textContent = range();
      $('.xl-toolbox').innerHTML = bar(buttons, me.panel, saved.state, me.form);
    }

    function judge(quiet) {
      const book = bookOf(saved.state, sheet);
      const found = XQCheckers[skill].check(book, { ...mission, tasks: [task] }).tasks[0];
      if (found.ok) {
        if (!me.touched && quiet !== 'start') return coach.clear();
        coach.solved('✓ <strong>You did it!</strong> That is exactly how the real thing works.', quiet);
        return options.onSolved(index);
      }
      if (!me.touched) return coach.clear();
      coach.wrong(`<div>${esc(found.issues[0].text)}</div>`, true, () => XQExplain.open({ mission, book, task, columns: options.columns }));
    }

    function act(op) {
      apply(saved.state, op);
      me.touched = true;
      draw();
      judge();
    }

    xl.addEventListener('click', e => {
      const hit = e.target.closest('[data-t]');
      if (!hit) return;
      const [kind, name] = hit.dataset.t.split(':');
      if (kind === 'tool') {
        if (FORMS[name]) { me.form = name; return draw(); }
        if (name === 'filter') {
          me.panel = F.numToCol(F.parseCell(me.range.split(':')[0]).col);
          return draw();
        }
        if (name === 'total' && !saved.state.table) return coach.wrong('<div>A Total Row belongs to a Table. Make the list a Table first.</div>', true);
        act([me.range, name]);
      } else if (kind === 'apply') {
        const form = me.form;
        if (!name) { me.form = null; return draw(); }
        const field = f => { const n = xl.querySelector('[data-f="' + f + '"]'); return n ? n.value.trim() : ''; };
        const argument = form === 'comment' ? field('text') : form === 'protect' ? field('password') : form === 'custom' ? field('code') : form === 'validate' ? { kind: field('kind'), a: field('a'), b: field('b') } : { step: field('step'), stop: field('stop') };
        me.form = null;
        act([me.range, form, argument]);
      } else if (kind === 'pick') {
        const column = me.panel;
        const value = [...Array(bounds(saved.state).row)].map((_, i) => (saved.state.cells[column + (i + 2)] || {}).v).find(v => String(v) === hit.dataset.t.slice(5));
        me.panel = null;
        act([column + 1, 'filter', value]);
      } else if (kind === 'col') {
        me.from = name + 1;
        me.to = name + bounds(saved.state).row;
        draw();
      }
    });

    grid.addEventListener('pointerdown', e => {
      const hit = e.target.closest('[data-t^="cell:"]');
      if (!hit) return;
      e.preventDefault();
      me.dragging = true;
      me.panel = null;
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
      saved.state = copy(start);
      me.touched = false;
      me.panel = null;
      draw();
      coach.clear();
    });
    draw();
    // Long task sheets: start at this task.
    if (skill === 'format' || skill === 'data') grid.scrollTop = Math.max(0, (F.parseCell(task.targets[0].look.range.split(':')[0]).row - 4) * 24);
    judge('start');
  }

  /* ---------- Pip explains a mistake ---------- */
  const SAY = {
    custom: code => `Open Format Cells with [[Ctrl]] + [[1]], pick Custom, and type this format code: ${code}`,
    validate: a => `Open Data > Data Validation. Under Allow pick ${{ whole: 'Whole number', decimal: 'Decimal', length: 'Text length', list: 'List' }[a.kind]}, ${a.kind === 'list' ? 'and type the items in Source: ' + a.a : 'set Data to between, then Minimum ' + a.a + ' and Maximum ' + a.b}.`,
    dedupe: () => 'Data > Remove Duplicates. Excel keeps the first of every repeated row and deletes the rest.',
    group: () => 'Data > Group. The rows get a small bar on the left and can be folded away with the minus button.',
    ungroup: () => 'Data > Ungroup takes the rows out of the group again.',
    comment: () => 'Right-click the cell, choose New Note (or New Comment), type your words and click away. A small red corner shows the cell has one.',
    unlock: () => 'Press Ctrl+1 and open the Protection tab. Untick Locked. Cells stay locked until you protect the sheet, so unlock the ones people should type in.',
    lock: () => 'Press Ctrl+1, open the Protection tab and tick Locked.',
    protect: a => `On the Review tab press Protect Sheet. ${a ? 'Type a password in the box, then OK.' : 'OK is enough here.'} Now only the unlocked cells can be changed.`,
    unprotect: () => 'Review > Unprotect Sheet.',
    structure: () => 'Review > Protect Workbook keeps the sheets from being added, moved, renamed or deleted.',
    calcmanual: () => 'Formulas > Calculation Options > Manual. Formulas now wait until you press F9.',
    calcauto: () => 'Formulas > Calculation Options > Automatic.',
    series: a => `Home > Fill > Series. Set the Step value to ${a.step}${a.stop !== '' && a.stop !== undefined ? ' and the Stop value to ' + a.stop : ''}. Excel fills the selected cells for you.`,
    table: 'Press Format as Table. In real Excel that is Ctrl and T.',
    sortAsc: 'Sort A to Z. Excel moves whole rows together.',
    sortDesc: 'Sort Z to A, which puts the largest first.',
    total: 'Switch on the Total Row.',
    widen: 'AutoFit makes the column as wide as its longest words. In real Excel, double-click the column edge.',
    merge: 'Press Merge and Center.'
  };

  // Same arguments as XQExplain.lesson; returns a walkthrough for the tour player.
  function lesson(mission, book, target, issue, columns) {
    const sheet = sheetName(mission);
    const start = startState(mission, columns);
    const end = bounds(start);
    const steps = [];
    let range = null;
    const say = (text, point, show = {}, happy) => steps.push({ say: text, point, happy: !!happy, show: { sheet, ...show } });
    say(`Let's look at it together. ${issue} Here is a clean sheet, one move at a time.`, `cell:${target.fix[0][0].split(':')[0]}`);
    for (const [at, tool, argument] of target.fix) {
      range = at.includes(':') ? at : `${at}:${at}`;
      const corner = range.split(':')[0];
      say(at.includes(':') ? `Select ${at}.` : `Click one cell in that column, ${at}.`, `cell:${corner}`, { range, panel: null });
      if (tool === 'filter') {
        say('Open the filter list for this column.', 'tool:filter', { range });
        say(`Pick ${argument}.`, `pick:${argument}`, { range, panel: F.parseCell(corner).col && corner.replace(/\d+/, '') });
        steps[steps.length - 1].then = { op: [at, tool, argument], panel: null };
      } else {
        say(typeof SAY[tool] === 'function' ? SAY[tool](argument) : SAY[tool] || `Press ${nameOf(tool).replace(/^\S+ /, '')}.`, `tool:${tool}`, { range });
        steps[steps.length - 1].then = { op: argument === undefined ? [at, tool] : [at, tool, argument] };
      }
    }
    say('That is it. Now close this and do yours.', `cell:${(range || 'A1').split(':')[0]}`, { range: null }, true);
    return {
      tools: mission.id.split('|')[0] === 'wbsafety' ? 'review' : mission.checker, scroll: true, tabs: [sheet],
      sheets: { [sheet]: { cols: Array.from({ length: end.col }, (_, i) => [F.numToCol(i + 1), px(start.widths[i + 1] || 8.43)]), state: start } },
      chapters: [{ id: 'help', title: 'Pip helps', sheet, steps }]
    };
  }

  window.XQTools = { from, run, apply, view, bar, bookOf, startState, sheetName, practice, stop, lesson, px };
})();
