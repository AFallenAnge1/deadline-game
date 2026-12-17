/*
 * Checker for formulas that make decisions or tidy text. It grades how a formula behaves, not how it is
 * spelled: the formula is worked out again with other inputs and must still answer like the model one.
 *
 * target = { cell, kind: 'logic', formula, refs: [cells it must read], lock?: [cells that must stay put],
 *            uses?: [function names the formula must contain],
 *            tries: [{ cell: value }], parts: [[piece of the formula, what Pip says about it]] }
 */
(function () {
  'use strict';

  const F = XQFormula;

  const same = (a, b) => typeof b === 'number' ? typeof a === 'number' && Math.abs(a - b) < 0.005 : String(a ?? '') === String(b ?? '');
  const quoted = v => typeof v === 'number' ? String(v) : `"${v}"`;

  // What `formula` gives in the target cell when some inputs are swapped.
  function run(mission, target, formula, swaps) {
    const sheets = XQPractice.makeSheets(mission);
    const cells = sheets[mission.taskSheet];
    for (const [ref, v] of Object.entries(swaps)) cells[ref] = { v };
    cells[target.cell] = { f: formula };
    return XQPractice.resultOf(sheets, mission.taskSheet, target.cell);
  }

  // Every cell a formula reads.
  function reads(formula) {
    const out = new Set();
    for (const t of F.tokenize(formula)) {
      if (t.t !== 'ref') continue;
      const range = t.v.slice(t.v.lastIndexOf('!') + 1).replace(/\$/g, '').toUpperCase();
      if (/^[A-Z]+\d+(:[A-Z]+\d+)?$/.test(range)) XQMission.cellsOfRange(range).forEach(r => out.add(r));
    }
    return out;
  }

  function isLocked(formula, ref) {
    return F.tokenize(formula).filter(t => t.t === 'ref').every(t => {
      const m = /^(?:.*!)?(\$?)([A-Za-z]+)(\$?)(\d+)$/.exec(t.v);
      return !m || m[2].toUpperCase() + m[4] !== ref || m[3] === '$';
    });
  }

  const pinned = ref => ref.replace(/^([A-Z]+)(\d+)$/, '$$$1$$$2');

  function nearMiss(got, want) {
    if (typeof got !== 'string' || typeof want !== 'string') return '';
    const loose = s => s.replace(/\s+/g, ' ').trim();
    if (loose(got) === loose(want)) return ' The words are right but the spaces are not. TRIM clears extra spaces.';
    if (got.toLowerCase() === want.toLowerCase()) return ' Only the capital letters are off: look at PROPER, UPPER or LOWER.';
    return '';
  }

  // The whole list a formula answers with, when some inputs are swapped.
  function list(mission, target, formula, swaps) {
    const sheets = XQPractice.makeSheets(mission);
    const cells = sheets[mission.taskSheet];
    for (const [ref, v] of Object.entries(swaps)) cells[ref] = { v };
    cells[target.cell] = { f: formula };
    return XQPractice.arrayOf(sheets, mission.taskSheet, target.cell);
  }

  const shown = a => a.values.slice(0, 8).join(', ');
  const sameList = (a, b) => a.rows === b.rows && a.cols === b.cols && a.values.every((v, i) => same(v, b.values[i]));

  // An answer that fills a block: every item must match, now and with other inputs.
  function listProblem(book, mission, target, cell) {
    let mine = list(mission, target, cell.f, {});
    // A function the pretend Excel does not know: read what real Excel filled in.
    const unknown = mine.err === '#NAME?';
    if (unknown) {
      const [rows, cols] = target.spill;
      const values = XQMission.spillCells(target).map(r => (book.sheets[mission.taskSheet][r] || {}).v);
      mine = { rows, cols, values: values.map(v => v === undefined ? '' : v) };
    }
    if (mine.err) return `Excel would show ${mine.err}. Check the ranges and the brackets.`;
    if (target.random) {
      const [rows, cols] = target.spill, { min, max } = target.random;
      if (mine.rows !== rows || mine.cols !== cols) return `It fills ${mine.rows} by ${mine.cols}. It should fill ${rows} rows and ${cols} column.`;
      return mine.values.every(v => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max) ? null : `Every number should be a whole number from ${min} to ${max}.`;
    }
    const want = list(mission, target, target.formula, {});
    const trim = a => { if (!unknown) return a; const values = a.values.slice(); while (values.length && values[values.length - 1] === '') values.pop(); return { rows: values.length, cols: a.cols, values }; };
    if (!sameList(trim(mine), want)) return `It gives ${shown(mine) || 'nothing'}, but it should give ${shown(want)}.`;
    if (unknown) return null;
    for (const swaps of target.tries) {
      const other = list(mission, target, cell.f, swaps), right = list(mission, target, target.formula, swaps);
      if (right.err) continue;
      if (other.err || !sameList(other, right)) return 'Right for now, but it would go wrong if the list or the limit changed. Point at the cells, and use the whole list.';
    }
    return null;
  }

  // The first thing still wrong with one answer cell, or null.
  function problem(book, mission, target) {
    const cell = (book.sheets[mission.taskSheet] || {})[target.cell];
    if (!cell || (cell.f === undefined && (cell.v === undefined || cell.v === ''))) return 'Still empty. Put a formula here.';
    if (cell.f === undefined) return 'This is typed in, not worked out. Start with = so it updates by itself.';
    if (cell.err) return `Excel shows ${cell.err}. Click the cell and check the spelling, the quotes and the brackets.`;

    const used = reads(cell.f);
    const missing = target.refs.filter(r => !used.has(r));
    if (missing.length) {
      const slid = (target.lock || []).find(r => missing.includes(r));
      if (slid) return `It doesn't use ${slid}. Point at that cell, and pin it with $ (press F4), like ${pinned(slid)}.`;
      return `It doesn't use ${missing.join(' or ')}. Point at the cell instead of typing what is in it.`;
    }
    const loose = (target.lock || []).find(r => !isLocked(cell.f, r));
    if (loose) return `${loose} will wander when you copy. Write it as ${pinned(loose)} (press F4).`;

    // Some answers must use a particular function (the value alone cannot tell it from another).
    const gone = (target.uses || []).find(name => !new RegExp('\\b' + name + '\\s*\\(', 'i').test(cell.f));
    if (gone) return `Use the ${gone} function for this one, even if another way gives the same number today.`;

    if (target.spill) return listProblem(book, mission, target, cell);

    const want = run(mission, target, target.formula, {}).v;
    // NOW has moved on since the file was saved, so work their formula out again at this moment.
    const fresh = /\bNOW\s*\(/i.test(target.formula) && run(mission, target, cell.f, {});
    const got = fresh && !fresh.err ? fresh.v : cell.v;
    if (!same(got, want)) return `It shows ${quoted(got ?? '')}, but it should show ${quoted(want)}.${nearMiss(got, want)}`;

    for (const swaps of target.tries) {
      const mine = run(mission, target, cell.f, swaps);
      // A function the pretend Excel does not know: trust what real Excel worked out.
      if (mine.err === '#NAME?') return null;
      const right = run(mission, target, target.formula, swaps).v;
      if (mine.err || !same(mine.v, right)) {
        const row = F.parseCell(target.cell).row;
        const name = r => F.parseCell(r).row === row ? `column ${r.replace(/\d+/, '')} of that row` : r;
        const when = Object.entries(swaps).map(([r, v]) => `${name(r)} were ${quoted(v)}`).join(' and ');
        return `Right for now, but if ${when} it would show ${mine.err || quoted(mine.v ?? '')} instead of ${quoted(right)}. Check the test and the order of the answers.`;
      }
    }
    return null;
  }

  function check(book, mission) {
    if (!book.sheets[mission.taskSheet]) return { fatal: `The ${mission.taskSheet} sheet is missing. Download a fresh workbook and try again.` };
    return {
      tasks: mission.tasks.map(task => {
        const issues = [];
        let right = 0;
        for (const target of task.targets) {
          const text = problem(book, mission, target);
          if (!text) { right++; continue; }
          const known = issues.find(i => i.text === text);
          if (known) known.cells.push(target.cell);
          else issues.push({ text, cells: [target.cell] });
        }
        return { id: task.id, ok: right === task.targets.length, right, total: task.targets.length, issues };
      })
    };
  }

  /* ---------- Pip explains a mistake ---------- */
  // Same arguments as XQExplain.lesson; returns a walkthrough for the tour player.
  function lesson(mission, book, target, issue, columns) {
    const sheet = mission.taskSheet;
    const theirs = book.sheets[sheet] || {};
    const home = `${sheet}!${target.cell}`;
    const answer = '=' + target.formula;
    const result = String(XQPractice.answer(mission, target.cell, target.formula));
    const steps = [];
    // A piece that reads another sheet turns to that sheet, so Pip points at the right cells.
    const data = mission.dataSheet;
    const say = (text, formula, mark, glow, extra = {}) => {
      const keys = (glow || []).map(r => r.includes('!') ? r.replace(/'/g, '') : `${sheet}!${r}`);
      const view = data && keys[0] && keys[0].startsWith(data + '!') ? data : sheet;
      steps.push({
        say: text, happy: !!extra.happy, point: keys.length ? `cell:${keys[0].slice(keys[0].indexOf('!') + 1)}` : 'fbar',
        show: { sheet: view, active: home, formula, mark: mark || [0, 0], glow: keys, values: extra.values || {} }
      });
    };

    const mine = theirs[target.cell] && theirs[target.cell].f;
    say(`Let's look at ${target.cell} together. ${issue} We'll build it one piece at a time.`, mine ? '=' + mine : '', null, [target.cell]);
    let from = 0;
    for (const [piece, words] of target.parts) {
      const at = answer.indexOf(piece, from);
      from = at + piece.length;
      // reads() drops the sheet name, so put it back for pieces that look at the data sheet.
      const away = data && piece.includes(data + '!') ? data + '!' : '';
      say(words, answer, [at, from], [...reads(piece)].map(ref => away + ref));
    }
    const filled = { [home]: result };
    if (target.spill && !target.random) {
      const all = list(mission, target, target.formula, {}), at = F.parseCell(target.cell);
      all.values.forEach((v, i) => { if (i) filled[`${sheet}!${F.numToCol(at.col + i % all.cols)}${at.row + Math.floor(i / all.cols)}`] = String(v); });
    }
    say(`Put together it reads like this, and ${target.cell} shows ${result}. Now close this and type it yourself.`, answer, null, [target.cell], { happy: true, values: filled });

    const cells = {};
    for (const [ref, c] of Object.entries(mission.taskCells)) if (c.v !== undefined && ref !== 'A2') cells[ref] = String(XQPractice.display(c.s, c));
    const rows = Math.max(...Object.keys(mission.taskCells).map(r => F.parseCell(r).row));
    const other = {};
    if (data) {
      const filledIn = XQPractice.makeSheets(mission)[data];
      other[data] = {
        header: true,
        cols: mission.columns.map((c, i) => [F.numToCol(i + 1), Math.round(c.width * 7) + 8]),
        rows: Array.from({ length: mission.rows.length + 1 }, (_, i) => i + 1),
        cells: Object.fromEntries(Object.entries(filledIn).map(([ref, c]) => [ref, String(XQPractice.display(F.parseCell(ref).row === 1 ? 'plain' : c.s, c))])),
        yellow: []
      };
    }
    return {
      tabs: data ? [sheet, data] : [sheet], scroll: true,
      sheets: {
        ...other,
        [sheet]: {
          cols: columns.map((w, i) => [F.numToCol(i + 1), Math.round(w * 7) + 8]),
          rows: Array.from({ length: rows }, (_, i) => i + 1),
          cells,
          yellow: mission.tasks.flatMap(t => t.targets).flatMap(XQMission.spillCells)
        }
      },
      chapters: [{ id: 'help', title: `Pip helps with ${target.cell}`, sheet, steps }]
    };
  }

  window.XQCheckers = window.XQCheckers || {};
  window.XQCheckers.logic = { check };
  window.XQLogic = { lesson };
})();
