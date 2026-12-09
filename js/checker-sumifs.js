/*
 * Checker for SUMIFS missions. Later topics add their own file and register in XQCheckers.
 *
 * mission = { dataSheet, taskSheet, columns:[{key, header}], rows:[{...}], fixed:{ref: value},
 *             tasks:[{ id, targets:[{ cell, sum, criteria:[{ column, op, cell }] }] }] }
 */
(function () {
  'use strict';

  const F = XQFormula;
  const MAX_ROW = 1048576;
  const money = n => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const OP_WORDS = { '=': 'equals', '>=': 'at least (>=)', '<=': 'at most (<=)', '>': 'more than (>)', '<': 'less than (<)', '<>': 'not equal (<>)' };

  const unquote = s => s.startsWith("'") ? s.slice(1, -1).replace(/''/g, "'") : s;

  function columnIndex(mission, key) { return mission.columns.findIndex(c => c.key === key); }
  const header = (mission, key) => mission.columns[columnIndex(mission, key)].header;
  const letter = (mission, key) => F.numToCol(columnIndex(mission, key) + 1);

  // Turn a reference node into {sheet, c1, c2, r1, r2}.
  function resolveRange(node, book, currentSheet, depth = 0) {
    if (!node) return null;
    if (node.t === 'un' && node.op === '@') return resolveRange(node.a, book, currentSheet, depth);
    if (node.t === 'ref') {
      const bang = node.v.lastIndexOf('!');
      const sheet = bang >= 0 ? unquote(node.v.slice(0, bang)) : currentSheet;
      const [a, b = a] = node.v.slice(bang + 1).replace(/\$/g, '').split(':');
      const pa = /^([A-Za-z]*)(\d*)$/.exec(a), pb = /^([A-Za-z]*)(\d*)$/.exec(b);
      return {
        sheet,
        c1: pa[1] ? F.colToNum(pa[1]) : 1, c2: pb[1] ? F.colToNum(pb[1]) : 16384,
        r1: pa[2] ? Number(pa[2]) : 1, r2: pb[2] ? Number(pb[2]) : MAX_ROW
      };
    }
    if (node.t === 'name' && depth < 3) {
      const target = book.names[node.v.toUpperCase()];
      return target ? resolveRange(F.parse(target), book, currentSheet, depth + 1) : null;
    }
    if (node.t === 'struct') {
      const open = node.v.indexOf('[');
      const table = book.tables[node.v.slice(0, open).toUpperCase()];
      if (!table) return null;
      const parts = (node.v.slice(open).match(/\[(?:'.|[^\[\]])*\]/g) || []).map(s => s.slice(1, -1).replace(/'(.)/g, '$1'));
      const column = parts.find(s => !s.startsWith('#'));
      const index = table.columns.findIndex(c => column && c.toLowerCase() === column.toLowerCase());
      if (index < 0) return null;
      const [s, e] = table.ref.split(':').map(F.parseCell);
      return { sheet: table.sheet, c1: s.col + index, c2: s.col + index, r1: s.row + table.headerRows, r2: e.row - table.totalsRows };
    }
    return null;
  }

  const rangeText = r => {
    const a = F.numToCol(r.c1), b = F.numToCol(r.c2);
    return r.r1 === 1 && r.r2 === MAX_ROW ? `${a}:${b}` : `${a}${r.r1}:${b}${r.r2}`;
  };

  // Break a criteria argument into {op, ref} (points at a cell) or {op, literal} (typed in).
  function readCriterion(node, book, ctx) {
    const parts = [];
    (function flatten(n) {
      if (n.t === 'bin' && n.op === '&') { flatten(n.a); flatten(n.b); } else parts.push(n);
    })(node);

    let prefix = '';
    let ref = null;
    let literal = null;
    for (const part of parts) {
      const range = resolveRange(part, book, ctx.sheet);
      if (range) {
        if (ref) return { unknown: true };
        let row = range.r1, col = range.c1;
        const many = range.r2 > range.r1 || range.c2 > range.c1;
        if (many) {
          // A block as criteria only makes sense inside a spilled formula (or on the same row/column).
          if (ctx.spill) {
            row += range.r2 > range.r1 ? ctx.spill.row : 0;
            col += range.c2 > range.c1 ? ctx.spill.col : 0;
          } else if (range.c1 === range.c2 && ctx.at.row >= range.r1 && ctx.at.row <= range.r2) row = ctx.at.row;
          else if (range.r1 === range.r2 && ctx.at.col >= range.c1 && ctx.at.col <= range.c2) col = ctx.at.col;
          else return { unknown: true };
        }
        ref = { sheet: range.sheet, cell: F.numToCol(col) + row };
      } else if (part.t === 'str') {
        if (ref) { if (part.v !== '') literal = part.v; } else prefix += part.v;
      } else {
        literal = part.t === 'num' ? String(part.v) : 'a typed value';
      }
    }
    const m = /^(>=|<=|<>|>|<|=)?([\s\S]*)$/.exec(prefix);
    const op = m[1] || '=';
    if (ref && !m[2] && literal === null) return { op, ref };
    return { op, literal: m[2] || literal || '', badRef: ref };
  }

  function passes(value, op, wanted) {
    if (typeof wanted === 'string') {
      const same = String(value).toLowerCase() === wanted.toLowerCase();
      return op === '<>' ? !same : same;
    }
    return { '=': value === wanted, '>=': value >= wanted, '<=': value <= wanted, '>': value > wanted, '<': value < wanted, '<>': value !== wanted }[op];
  }

  function expectedValue(mission, target) {
    const cents = mission.rows
      .filter(row => target.criteria.every(c => passes(row[c.column], c.op, mission.fixed[c.cell])))
      .reduce((s, row) => s + Math.round(row[target.sum] * 100), 0);
    return cents / 100;
  }

  function checkDataRange(issues, mission, range, key, role) {
    const want = letter(mission, key);
    const name = header(mission, key);
    const last = mission.rows.length + 1;
    if (!range) {
      issues.push({ key: 'range-unknown' + role, text: `The ${role} should be the ${name} column on the ${mission.dataSheet} sheet, such as ${mission.dataSheet}!$${want}$2:$${want}$${last}.` });
      return false;
    }
    if (range.sheet.toLowerCase() !== mission.dataSheet.toLowerCase()) {
      issues.push({ key: 'sheet' + role, text: `The ${role} points at the ${range.sheet} sheet. The records are on the ${mission.dataSheet} sheet.` });
      return false;
    }
    if (range.c1 !== range.c2 || F.numToCol(range.c1) !== want) {
      issues.push({ key: 'column' + role, text: `The ${role} uses ${rangeText(range)}, but it needs the ${name} column (column ${want}).` });
      return false;
    }
    if (range.r1 > 2 || range.r2 < last) {
      issues.push({
        key: 'rows',
        text: `A data range is ${rangeText(range)}, so it misses records (the data is in rows 2 to ${last}). If you copied the formula, the range slid: lock it with $ (press F4 while editing) like $${want}$2:$${want}$${last}.`
      });
      return false;
    }
    return true;
  }

  function checkTarget(book, mission, target) {
    const sheet = book.sheets[mission.taskSheet];
    const cell = sheet[target.cell] || {};
    const issues = [];
    const done = (key, text) => [{ key, text }];
    const want = expectedValue(mission, target);

    if (!cell.f) {
      if (cell.v === undefined && !cell.err) return done('empty', 'Still empty. Put a formula here.');
      return done('typed', 'This is a typed value, not a formula. It would not update when the records change.');
    }
    if (cell.err === '#VALUE!') return done('value', 'Excel shows #VALUE!. In this kind of formula that usually means the ranges are different sizes. Every range must cover the same rows.');
    if (cell.err === '#NAME?') return done('name', 'Excel shows #NAME?. Check the spelling of the function, and put quotes around operators like ">=".');
    if (cell.err) return done('error', `Excel shows ${cell.err}. Click the cell in Excel and fix the formula.`);

    const tree = F.parse(cell.f);
    const calls = F.findCalls(tree, 'SUMIFS');
    if (!calls.length) {
      if (F.findCalls(tree, 'SUMIF').length) return done('sumif', 'You used SUMIF (no S). This mission wants SUMIFS, where the range to add comes FIRST.');
      return done('nofunc', `Your formula is =${cell.f.slice(0, 80)}. This mission is about SUMIFS, which adds only the records that pass every condition.`);
    }
    if (calls.length > 1) return done('many', 'Use one SUMIFS with all the conditions inside it, not several stitched together.');

    const args = calls[0].args;
    if (args.length < 3 || args.length % 2 === 0) return done('args', 'SUMIFS needs the range to add, then pairs of (range, condition).');

    const ctx = { sheet: mission.taskSheet, at: F.parseCell(target.cell), spill: cell.spill };
    const sumRange = resolveRange(args[0], book, ctx.sheet);
    const sumLetter = letter(mission, target.sum);
    if (sumRange && sumRange.sheet.toLowerCase() === mission.dataSheet.toLowerCase() && F.numToCol(sumRange.c1) !== sumLetter) {
      issues.push({ key: 'order', text: `The first argument of SUMIFS must be the numbers to add (${header(mission, target.sum)}). Yours starts with ${rangeText(sumRange)}.` });
      return issues;
    }
    checkDataRange(issues, mission, sumRange, target.sum, 'sum range');

    const pairs = [];
    const starts = new Set(sumRange ? [sumRange.r1 + ':' + sumRange.r2] : []);
    for (let i = 1; i < args.length; i += 2) {
      const range = resolveRange(args[i], book, ctx.sheet);
      if (range) starts.add(range.r1 + ':' + range.r2);
      const column = range && range.c1 === range.c2 ? mission.columns[range.c1 - 1] : null;
      pairs.push({ range, key: column && column.key, crit: readCriterion(args[i + 1], book, ctx), used: false });
    }

    for (const need of target.criteria) {
      const name = header(mission, need.column);
      const pair = pairs.find(p => !p.used && p.key === need.column && p.crit.op === need.op) ||
        pairs.find(p => !p.used && p.key === need.column);
      if (!pair) {
        issues.push({ key: 'missing' + need.column + need.op, text: `Missing a condition: ${name} ${OP_WORDS[need.op]} the value in ${need.cell}.` });
        continue;
      }
      pair.used = true;
      if (!checkDataRange(issues, mission, pair.range, need.column, `${name} condition range`)) continue;
      const crit = pair.crit;
      if (crit.unknown) {
        issues.push({ key: 'unknown' + need.column, text: `I can't follow your ${name} condition. Keep it simple: point at ${need.cell}${need.op === '=' ? '' : ` with "${need.op}"&${need.cell}`}.` });
      } else if (!crit.ref) {
        issues.push({
          key: 'literal' + need.column + need.op,
          text: `The ${name} condition has "${crit.literal}" typed inside the formula. Point at the cell instead (${need.op === '=' ? need.cell : `"${need.op}"&${need.cell}`}), so the answer follows when that cell changes.`
        });
      } else if (crit.ref.sheet.toLowerCase() !== mission.taskSheet.toLowerCase() || crit.ref.cell !== need.cell) {
        issues.push({
          key: 'ref' + need.column + need.op,
          text: `The ${name} condition looks at ${crit.ref.cell}, but for ${target.cell} it should look at ${need.cell}. If you copied the formula, check which parts need a $.`
        });
      } else if (crit.op !== need.op) {
        issues.push({
          key: 'op' + need.column + need.op,
          text: need.op === '='
            ? `The ${name} condition uses "${crit.op}", but it should match ${need.cell} exactly.`
            : `The ${name} condition uses "${crit.op}", but the task means ${OP_WORDS[need.op]}.`
        });
      }
    }
    for (const extra of pairs.filter(p => !p.used)) {
      const label = extra.key ? header(mission, extra.key) : (extra.range ? rangeText(extra.range) : 'an unknown range');
      issues.push({ key: 'extra' + label, text: `There is an extra condition on ${label} that the task didn't ask for.` });
    }
    if (!issues.length && starts.size > 1) {
      issues.push({ key: 'align', text: 'Your ranges start or end on different rows. Every range in SUMIFS must cover exactly the same rows.' });
    }

    const got = cell.v;
    const right = typeof got === 'number' && Math.abs(got - want) < 0.005;
    if (!issues.length && !right) {
      if (got === undefined) return done('nocalc', 'Excel has not saved a result for this cell. Open the file in Excel, press F9, save, and upload again.');
      return done('wrongvalue', `The result is ${typeof got === 'number' ? money(got) : got}, which doesn't match the records. Check for extra math around SUMIFS, and press F9 then save if calculation is set to manual.`);
    }
    return issues;
  }

  // The player may sort the records, but not edit them.
  function checkData(book, mission) {
    const data = book.sheets[mission.dataSheet];
    const key = values => values.map(v => typeof v === 'number' ? Math.round(v * 100) / 100 : String(v ?? '')).join('|');
    const counts = new Map();
    for (const row of mission.rows) {
      const k = key(mission.columns.map(c => row[c.key]));
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    for (let r = 2; r <= mission.rows.length + 1; r++) {
      const k = key(mission.columns.map((_, i) => (data[F.numToCol(i + 1) + r] || {}).v));
      if (!counts.get(k)) return `The records on the ${mission.dataSheet} sheet were changed (see row ${r}). Undo that, or download the workbook again.`;
      counts.set(k, counts.get(k) - 1);
    }
    return null;
  }

  // Other checkers reuse the sheet and data checks by passing their own `judge` for one answer cell.
  function check(book, mission, judge = checkTarget) {
    for (const name of [mission.taskSheet, mission.dataSheet]) {
      if (!book.sheets[name]) return { fatal: `The "${name}" sheet is missing or renamed. Don't rename the sheets.` };
    }
    const dataProblem = checkData(book, mission);
    if (dataProblem) return { fatal: dataProblem };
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
          const issues = judge(book, mission, target);
          if (!issues.length) right++;
          for (const issue of issues) {
            const g = grouped.get(issue.key) || { text: issue.text, cells: [] };
            if (!g.cells.includes(target.cell)) g.cells.push(target.cell);
            grouped.set(issue.key, g);
          }
        }
        return { id: task.id, ok: right === task.targets.length, right, total: task.targets.length, issues: Array.from(grouped.values()) };
      })
    };
  }

  window.XQCheckers = window.XQCheckers || {};
  window.XQCheckers.sumifs = { check, expectedValue, resolveRange, rangeText, readCriterion };
})();
