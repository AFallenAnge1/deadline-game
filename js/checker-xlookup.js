/*
 * Checker for XLOOKUP missions. Reuses the SUMIFS checker's helpers and its sheet and data checks.
 *
 * target = { cell, lookup: cell, find: 'Sheet!A2:A41', give: 'Sheet!D2:D41', fallback?: 'Not found', mode?: -1 }
 * A find/give with no sheet name is on the task sheet.
 */
(function () {
  'use strict';

  const F = XQFormula;
  const { resolveRange, rangeText, readCriterion } = XQCheckers.sumifs;
  const same = (a, b) => typeof b === 'number'
    ? typeof a === 'number' && Math.abs(a - b) < 0.005
    : String(a).toLowerCase() === b.toLowerCase();

  // The values in an expected range, from the mission itself rather than the uploaded file.
  function values(mission, book, ref) {
    const r = resolveRange(F.parse(ref), book, mission.taskSheet);
    const rows = Array.from({ length: r.r2 - r.r1 + 1 }, (_, i) => r.r1 + i);
    if (r.sheet === mission.dataSheet) return rows.map(row => mission.rows[row - 2][mission.columns[r.c1 - 1].key]);
    return rows.map(row => mission.fixed[F.numToCol(r.c1) + row]);
  }

  function expectedValue(book, mission, target) {
    const wanted = mission.fixed[target.lookup];
    const find = values(mission, book, target.find);
    let at = find.findIndex(v => same(v, wanted));
    // "Next smaller": the biggest step that is not over the value. The steps are listed small to big.
    if (target.mode === -1) at = find.filter(v => v <= wanted).length - 1;
    return at < 0 ? target.fallback : values(mission, book, target.give)[at];
  }

  // null when the player's range is the expected column and covers its rows; otherwise what is wrong.
  function rangeProblem(book, mission, node, expected) {
    const want = resolveRange(F.parse(expected), book, mission.taskSheet);
    const got = resolveRange(node, book, mission.taskSheet);
    const where = `${F.numToCol(want.c1)}${want.r1}:${F.numToCol(want.c1)}${want.r2}` + (want.sheet === mission.taskSheet ? '' : ` on the ${want.sheet} sheet`);
    if (!got || got.sheet.toLowerCase() !== want.sheet.toLowerCase() || got.c1 !== got.c2 || got.c1 !== want.c1) {
      return `should be ${where}${got ? `, but yours is ${rangeText(got)}` : ''}.`;
    }
    if (got.r1 > want.r1 || got.r2 < want.r2) return `is ${rangeText(got)}, so it misses rows (it needs ${where}). If you copied the formula, lock the range with $ (F4).`;
    return null;
  }

  function checkTarget(book, mission, target) {
    const cell = book.sheets[mission.taskSheet][target.cell] || {};
    const done = (key, text) => [{ key, text }];

    if (!cell.f) {
      if (cell.v === undefined && !cell.err) return done('empty', 'Still empty. Put a formula here.');
      return done('typed', 'This is typed in, not looked up. It would not update when the list changes.');
    }
    const tree = F.parse(cell.f);
    const calls = F.findCalls(tree, 'XLOOKUP');
    if (!calls.length) return done('nofunc', `Your formula is =${cell.f.slice(0, 80)}. This mission practises XLOOKUP.`);
    if (calls.length > 1) return done('many', 'One XLOOKUP is enough here.');
    const [value, find, give, fallback, mode] = calls[0].args;
    if (!give) return done('args', 'XLOOKUP needs three parts: what to look for, where to look, and what to bring back.');

    const issues = [];
    const ctx = { sheet: mission.taskSheet, at: F.parseCell(target.cell), spill: cell.spill };
    const looked = readCriterion(value, book, ctx);
    if (!looked.ref) issues.push({ key: 'literal', text: `The first part has the value typed in. Point at ${target.lookup} instead.` });
    else if (looked.ref.cell !== target.lookup) issues.push({ key: 'ref' + looked.ref.cell, text: `It looks up what is in ${looked.ref.cell}, but for ${target.cell} it should look up ${target.lookup}.` });

    const badFind = rangeProblem(book, mission, find, target.find);
    if (badFind) issues.push({ key: 'find' + (badFind.includes('misses rows') ? 'slid' : badFind), text: `The second part (where to look) ${badFind}` });
    const badGive = rangeProblem(book, mission, give, target.give);
    if (badGive) issues.push({ key: 'give' + (badGive.includes('misses rows') ? 'slid' : badGive), text: `The third part (what to bring back) ${badGive}` });

    if (target.fallback && !(fallback && fallback.t === 'str' && same(fallback.v, target.fallback))) {
      issues.push({ key: 'fallback', text: `Add a fourth part so a missing code shows "${target.fallback}" instead of an error.` });
    }
    const used = !mode || mode.t === 'missing' ? 0 : mode.t === 'num' ? mode.v : mode.t === 'un' && mode.op === '-' ? -mode.a.v : NaN;
    if (used !== (target.mode || 0)) {
      issues.push({ key: 'mode', text: target.mode ? 'This needs the "next smaller" step: make the fifth part -1.' : 'Leave the fifth part out (or use 0): the match must be exact.' });
    }

    const size = n => { const r = resolveRange(n, book, mission.taskSheet); return r && r.r1 + ':' + r.r2; };
    if (!issues.length && size(find) !== size(give)) issues.push({ key: 'align', text: 'The two lists must start and end on the same rows.' });
    if (issues.length) return issues;

    if (cell.err) return done('error', `Excel shows ${cell.err}. Click the cell in Excel and check the formula.`);
    const want = expectedValue(book, mission, target);
    if (cell.v === undefined) return done('nocalc', 'Excel has not saved a result for this cell. Press F9, save, and upload again.');
    if (!same(cell.v, want)) return done('wrongvalue', `The result is ${cell.v}, which doesn't match the list. Check for anything added around XLOOKUP.`);
    return [];
  }

  window.XQCheckers.xlookup = { check: (book, mission) => XQCheckers.sumifs.check(book, mission, checkTarget) };
})();
