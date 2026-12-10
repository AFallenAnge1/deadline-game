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

    const want = run(mission, target, target.formula, {}).v;
    if (!same(cell.v, want)) return `It shows ${quoted(cell.v ?? '')}, but it should show ${quoted(want)}.${nearMiss(cell.v, want)}`;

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
    const say = (text, formula, mark, glow, extra = {}) => steps.push({
      say: text, happy: !!extra.happy, point: glow && glow.length ? `cell:${glow[0]}` : 'fbar',
      show: { sheet, active: home, formula, mark: mark || [0, 0], glow: (glow || []).map(r => `${sheet}!${r}`), values: extra.values || {} }
    });

    const mine = theirs[target.cell] && theirs[target.cell].f;
    say(`Let's look at ${target.cell} together. ${issue} We'll build it one piece at a time.`, mine ? '=' + mine : '', null, [target.cell]);
    let from = 0;
    for (const [piece, words] of target.parts) {
      const at = answer.indexOf(piece, from);
      from = at + piece.length;
      say(words, answer, [at, from], [...reads(piece)]);
    }
    say(`Put together it reads like this, and ${target.cell} shows ${result}. Now close this and type it yourself.`, answer, null, [target.cell], { happy: true, values: { [home]: result } });

    const cells = {};
    for (const [ref, c] of Object.entries(mission.taskCells)) if (c.v !== undefined && ref !== 'A2') cells[ref] = String(XQPractice.display(c.s, c));
    const rows = Math.max(...Object.keys(mission.taskCells).map(r => F.parseCell(r).row));
    return {
      tabs: [sheet], scroll: true,
      sheets: {
        [sheet]: {
          cols: columns.map((w, i) => [F.numToCol(i + 1), Math.round(w * 7) + 8]),
          rows: Array.from({ length: rows }, (_, i) => i + 1),
          cells,
          yellow: mission.tasks.flatMap(t => t.targets).map(t => t.cell)
        }
      },
      chapters: [{ id: 'help', title: `Pip helps with ${target.cell}`, sheet, steps }]
    };
  }

  window.XQCheckers = window.XQCheckers || {};
  window.XQCheckers.logic = { check };
  window.XQLogic = { lesson };
})();
