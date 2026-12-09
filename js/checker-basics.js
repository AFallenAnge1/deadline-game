/*
 * Checker for beginner missions: typing a value, simple sums, SUM, AVERAGE, times, take-away,
 * MAX, MIN, COUNT, COUNTA and the gap between MAX and MIN.
 *
 * target = { cell, kind: 'type'|'text'|'add'|'sum'|'average'|'multiply'|'left'|'max'|'min'|'count'|'counta'|'spread'|'divide',
 *            refs:[cells], range?, value?, formula?, lock?:[{ ref, row?, col? }] }   lock = what must not move when copied
 */
(function () {
  'use strict';

  const F = XQFormula;
  const NEEDS = { sum: ['SUM'], average: ['AVERAGE'], max: ['MAX'], min: ['MIN'], count: ['COUNT'], counta: ['COUNTA'], spread: ['MAX', 'MIN'] };
  const show = n => typeof n === 'number' ? Number(n.toFixed(2)).toLocaleString('en-US') : String(n);
  const list = cells => cells.length > 3 ? `${cells[0]} to ${cells[cells.length - 1]}` : cells.join(', ').replace(/, ([^,]*)$/, ' and $1');

  function expectedValue(mission, target) {
    if (target.kind === 'type' || target.kind === 'text') return target.value;
    const filled = target.refs.map(ref => mission.fixed[ref]).filter(v => v !== undefined);
    if (target.kind === 'counta') return filled.length;
    const n = filled.filter(v => typeof v === 'number');
    if (target.kind === 'count') return n.length;
    if (target.kind === 'max') return Math.max(...n);
    if (target.kind === 'min') return Math.min(...n);
    if (target.kind === 'spread') return Math.max(...n) - Math.min(...n);
    const sum = n.reduce((a, b) => a + b, 0);
    if (target.kind === 'divide') return n[0] / n[1];
    if (target.kind === 'multiply') return n.reduce((a, b) => a * b, 1);
    if (target.kind === 'average') return sum / n.length;
    if (target.kind === 'left') return n[0] - (sum - n[0]);
    return sum;
  }

  // Every cell the formula reads, plus any numbers typed straight into it.
  function inspect(node, sheet, cells, out) {
    if (!node || typeof node !== 'object') return out;
    if (node.t === 'num') out.numbers.push(node.v);
    else if (node.t === 'name' || node.t === 'struct') out.unknown = node.v;
    else if (node.t === 'ref') {
      const bang = node.v.lastIndexOf('!');
      if (bang >= 0 && node.v.slice(0, bang).replace(/^'|'$/g, '').toLowerCase() !== sheet.toLowerCase()) out.otherSheet = true;
      const [a, b = a] = node.v.slice(bang + 1).replace(/\$/g, '').toUpperCase().split(':');
      const pa = /^([A-Z]*)(\d*)$/.exec(a), pb = /^([A-Z]*)(\d*)$/.exec(b);
      const used = Math.max(1, ...Object.keys(cells).map(r => F.parseCell(r).row));
      const c1 = pa[1] ? F.colToNum(pa[1]) : 1, c2 = pb[1] ? F.colToNum(pb[1]) : 26;
      const r1 = pa[2] ? Number(pa[2]) : 1, r2 = pb[2] ? Number(pb[2]) : used;
      for (let r = Math.min(r1, r2); r <= Math.min(Math.max(r1, r2), used + 50); r++) {
        for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) out.refs.add(F.numToCol(c) + r);
      }
    } else if (node.t === 'call') node.args.forEach(arg => inspect(arg, sheet, cells, out));
    else { inspect(node.a, sheet, cells, out); inspect(node.b, sheet, cells, out); }
    return out;
  }

  // How to write a locked cell. One fixed cell gets both $ signs, as one press of F4 gives; a chart needs just half.
  const pinned = (want, target) => want.ref.replace(/^([A-Z]+)(\d+)$/, (_, col, row) => (want.col || target.lock.length === 1 ? '$' : '') + col + (want.row || target.lock.length === 1 ? '$' : '') + row);

  // Does every use of the cell have its $ where the copy needs it?
  function isLocked(formula, want) {
    return F.tokenize(formula).filter(t => t.t === 'ref').every(t => {
      const m = /^(?:.*!)?(\$?)([A-Za-z]+)(\$?)(\d+)$/.exec(t.v);
      if (!m || m[2].toUpperCase() + m[4] !== want.ref) return true;
      return (!want.col || m[1] === '$') && (!want.row || m[3] === '$');
    });
  }

  function checkTarget(book, mission, target) {
    const cells = book.sheets[mission.taskSheet];
    const cell = cells[target.cell] || {};
    const done = (key, text) => [{ key, text }];
    const want = expectedValue(mission, target);
    const right = typeof cell.v === 'number' && Math.abs(cell.v - want) < 0.005;
    const empty = cell.v === undefined && !cell.err && !cell.f;

    if (empty) return done('empty', target.kind === 'type' ? 'Still empty. Type the number here.' : target.kind === 'text' ? 'Still empty. Type the words here.' : 'Still empty. Put a formula here.');
    if (target.kind === 'text') {
      if (cell.f) return done('textformula', 'This is a formula. Just type the words, with no = in front.');
      if (String(cell.v).trim().toLowerCase() === String(want).toLowerCase()) return [];
      return done('wrongtext', `This says "${cell.err || cell.v}", but the paper says "${want}".`);
    }
    if (target.kind === 'type') {
      if (right) return [];
      if (Number(cell.v) === want) return done('astext', 'Excel is treating this as words, not a number. Delete it and type just the digits.');
      return done('wrongtype', `This says ${cell.err || cell.v}, but it should be ${want}.`);
    }
    if (!cell.f) {
      if (typeof cell.v === 'string' && /[A-Z]+\d/i.test(cell.v)) return done('noequals', 'The = at the start is missing, so Excel treats this as words.');
      return done('typed', 'This is a typed number, not a formula. Start with = and click the cells, so the answer updates when they change.');
    }
    if (cell.err === '#NAME?') return done('name', 'Excel shows #NAME?. Check the spelling of the function.');
    if (cell.err) return done('error', `Excel shows ${cell.err}. Click the cell in Excel and fix the formula.`);

    const tree = F.parse(cell.f);
    const found = inspect(tree, mission.taskSheet, cells, { refs: new Set(), numbers: [], unknown: null, otherSheet: false });
    if (found.unknown) return done('unknown', `I can't follow "${found.unknown}". Click the cells themselves instead.`);
    if (found.otherSheet) return done('sheet', 'This points at a different sheet. The numbers you need are on this one.');
    if (found.refs.has(target.cell)) return done('circle', 'This formula points at its own cell, so Excel goes in circles. Leave this cell out.');
    const need = (NEEDS[target.kind] || []).find(fn => !F.findCalls(tree, fn).length);
    if (need) {
      const how = target.kind === 'spread' ? `=MAX(${target.range})-MIN(${target.range})` : `=${need}(${target.range})`;
      return done('func' + need, `This one is practising ${need}. Try ${how}.`);
    }
    if (found.numbers.length) {
      return done('literal', `You typed ${found.numbers[0]} inside the formula. Click the cell instead, so the answer updates when it changes.`);
    }

    // Counting skips some cells anyway, so leaving one of those out changes nothing.
    const matters = ref => {
      const v = mission.fixed[ref];
      return target.kind === 'count' ? typeof v === 'number' : target.kind !== 'counta' || v !== undefined;
    };
    const missing = target.refs.filter(ref => !found.refs.has(ref) && matters(ref));
    if (missing.length) {
      const slid = (target.lock || []).find(w => missing.includes(w.ref));
      if (slid) return done('slid', `It doesn't use ${slid.ref}. When the formula was copied, that cell moved. Pin it with $ (press F4), like ${pinned(slid, target)}, then copy again.`);
      const tip = { multiply: ' If you copied the formula, check for $ signs: these cell names should move.', sum: ` The list is ${target.range}.`, average: ` The list is ${target.range}.` }[target.kind] || (target.range ? ` The list is ${target.range}.` : '');
      return done('missing' + target.kind, `It doesn't use ${list(missing)}.${tip}`);
    }
    // Extra blank or word cells change nothing, so only extra numbers count against the answer.
    // COUNTA is different: it counts words too.
    const counted = v => target.kind === 'counta' ? v !== undefined && v !== '' : typeof v === 'number';
    const extra = [...found.refs].filter(ref => !target.refs.includes(ref) && counted((cells[ref] || {}).v));
    if (extra.length) return done('extra' + target.kind, `It also uses ${list(extra)}, which isn't part of this one.`);

    const loose = (target.lock || []).find(w => !isLocked(cell.f, w));
    if (loose) return done('loose', `${loose.ref} will wander when you copy. Write it as ${pinned(loose, target)} (press F4).`);

    if (!right) {
      if (cell.v === undefined) return done('nocalc', 'Excel has not saved a result for this cell. Open the file in Excel, press F9, save, and upload again.');
      const tip = {
        multiply: 'Price times how many uses the star: *',
        add: 'Adding uses the plus sign: +',
        divide: 'Dividing uses the slash: /',
        left: 'Start with the budget and take away (-) every bill.',
        sum: 'Check for extra math around SUM.',
        average: 'Check for extra math around AVERAGE.',
        max: 'Check for extra math around MAX.',
        min: 'Check for extra math around MIN.',
        count: 'Check for extra math around COUNT.',
        counta: 'Check for extra math around COUNTA.',
        spread: 'It is the biggest take away (-) the smallest.'
      }[target.kind];
      return done('wrongvalue' + target.kind, `The result is ${show(cell.v)}, which isn't right. ${tip}`);
    }
    return [];
  }

  function check(book, mission) {
    if (!book.sheets[mission.taskSheet]) return { fatal: `The "${mission.taskSheet}" sheet is missing or renamed. Don't rename the sheets.` };
    for (const [ref, value] of Object.entries(mission.fixed)) {
      const got = (book.sheets[mission.taskSheet][ref] || {}).v;
      if (String(got).toLowerCase() !== String(value).toLowerCase()) {
        return { fatal: `Cell ${ref} on the ${mission.taskSheet} sheet was changed. It should be "${value}". Only the yellow cells are yours to fill.` };
      }
    }
    return {
      tasks: mission.tasks.map(task => {
        const grouped = new Map();
        let right = 0;
        for (const target of task.targets) {
          const issues = checkTarget(book, mission, target);
          if (!issues.length) right++;
          for (const issue of issues) {
            const g = grouped.get(issue.key) || { text: issue.text, cells: [] };
            g.cells.push(target.cell);
            grouped.set(issue.key, g);
          }
        }
        return { id: task.id, ok: right === task.targets.length, right, total: task.targets.length, issues: Array.from(grouped.values()) };
      })
    };
  }

  window.XQCheckers = window.XQCheckers || {};
  window.XQCheckers.basics = { check, expectedValue };
})();
