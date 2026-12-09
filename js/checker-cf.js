/*
 * Checker for Conditional Formatting missions. It judges what the rules actually colour, so any
 * correct way of writing a rule passes. Colouring cells by hand leaves no rule, so it does not count.
 *
 * target = { cell, range: 'B6:B13', rule: { kind, ref?, column?, value?, other? } }
 *   kind: 'less' | 'greater' (than cell `ref`) | 'top' (3) | 'duplicates' | 'bars' | 'row'
 * rule (from the file or the pretend Excel) = { ranges:[..], type, operator, formulas:[..], rank, percent, bottom }
 */
(function () {
  'use strict';

  const F = XQFormula;
  const MAX_ROWS = 300; // rules on whole columns would otherwise mean a million cells

  function cellsOf(range) {
    const [a, b = a] = range.replace(/\$/g, '').split(':').map(F.parseCell);
    const out = [];
    for (let r = a.row; r <= Math.min(b.row, MAX_ROWS); r++) for (let c = a.col; c <= Math.min(b.col, 26); c++) out.push(F.numToCol(c) + r);
    return out;
  }
  const covered = rule => rule.ranges.flatMap(cellsOf);

  // The cells a rule colours in. `cells` = { ref: { v } } for one sheet. Data bars colour nothing here.
  function coloured(rule, cells, sheet) {
    const area = covered(rule);
    const value = ref => (cells[ref] || {}).v;
    const numbers = area.map(value).filter(v => typeof v === 'number');
    const origin = rule.ranges.map(r => F.parseCell(r.replace(/\$/g, '').split(':')[0]))
      .reduce((a, b) => ({ row: Math.min(a.row, b.row), col: Math.min(a.col, b.col) }));
    // A rule's formula is written for its top-left cell and shifts for every other cell.
    const work = (formula, ref) => {
      const at = F.parseCell(ref);
      const sheets = { [sheet]: { ...cells, ZZ999: { f: F.shift(formula, at.row - origin.row, at.col - origin.col) } } };
      return XQPractice.resultOf(sheets, sheet, 'ZZ999').v;
    };
    if (rule.type === 'expression') return area.filter(ref => { const v = work(rule.formulas[0], ref); return v === 'TRUE' || v === true || (typeof v === 'number' && v !== 0); });
    if (rule.type === 'cellIs') {
      return area.filter(ref => {
        const v = value(ref);
        if (v === undefined) return false;
        const [a, b] = rule.formulas.map(f => work(f, ref));
        const low = x => typeof x === 'string' ? x.toLowerCase() : x;
        return {
          lessThan: v < a, greaterThan: v > a, lessThanOrEqual: v <= a, greaterThanOrEqual: v >= a,
          equal: low(v) === low(a), notEqual: low(v) !== low(a), between: v >= a && v <= b, notBetween: v < a || v > b
        }[rule.operator];
      });
    }
    if (rule.type === 'top10') {
      const sorted = numbers.slice().sort((a, b) => rule.bottom ? a - b : b - a);
      const count = rule.percent ? Math.max(1, Math.floor(sorted.length * rule.rank / 100)) : rule.rank;
      const edge = sorted[Math.min(count, sorted.length) - 1];
      return area.filter(ref => typeof value(ref) === 'number' && (rule.bottom ? value(ref) <= edge : value(ref) >= edge));
    }
    if (rule.type === 'duplicateValues' || rule.type === 'uniqueValues') {
      const text = ref => String(value(ref) ?? '').toLowerCase();
      const count = ref => area.filter(other => text(other) === text(ref)).length;
      return area.filter(ref => text(ref) !== '' && (rule.type === 'duplicateValues' ? count(ref) > 1 : count(ref) === 1));
    }
    return [];
  }

  // The cells that ought to be coloured, worked out from the mission's own numbers.
  function wanted(mission, target) {
    const { kind, ref, column, value, other } = target.rule;
    const area = cellsOf(target.range);
    const v = at => mission.fixed[at];
    if (kind === 'less') return area.filter(c => v(c) < v(ref));
    if (kind === 'greater') return area.filter(c => v(c) > v(ref));
    if (kind === 'top') {
      const edge = area.map(v).sort((a, b) => b - a)[2];
      return area.filter(c => v(c) >= edge);
    }
    if (kind === 'duplicates') return area.filter(c => area.filter(o => v(o) === v(c)).length > 1);
    if (kind === 'row') {
      return area.filter(c => {
        const row = F.parseCell(c).row;
        return other ? v(column + row) < v(other + row) : v(column + row) === value;
      });
    }
    return [];
  }

  // The formula a formula rule for whole rows needs, written for the top row of the range.
  function rowFormula(mission, target) {
    const row = F.parseCell(target.range.split(':')[0]).row;
    const { column, value, other } = target.rule;
    return other ? `$${column}${row}<$${other}${row}` : `$${column}${row}="${value}"`;
  }

  const some = cells => cells.slice(0, 4).join(', ') + (cells.length > 4 ? ` and ${cells.length - 4} more` : '');

  function checkTarget(book, mission, target) {
    const cells = book.sheets[mission.taskSheet];
    const area = cellsOf(target.range);
    const rules = ((book.formats || {})[mission.taskSheet] || []).filter(r => covered(r).some(c => area.includes(c)));
    const { kind, ref } = target.rule;
    if (!rules.length) {
      return `No rule on ${target.range} yet. Select those cells, then use Home > Conditional Formatting. (Colouring cells by hand does not count: it would not update.)`;
    }
    const reached = new Set(rules.flatMap(covered));
    const outside = [...reached].filter(c => !area.includes(c));
    if (outside.length) return `Your rule also covers ${some(outside)}. Select just ${target.range} before you make the rule (Clear Rules removes the old one).`;
    const left = area.filter(c => !reached.has(c));
    if (left.length) return `Your rule leaves out ${some(left)}. Select all of ${target.range} before you make the rule.`;

    if (kind === 'bars') {
      return rules.some(r => r.type === 'dataBar') ? null : 'This one wants Data Bars: little bars inside the cells that show how big each number is.';
    }
    if (kind === 'top') {
      const top = rules.find(r => r.type === 'top10');
      if (!top) return 'Use Top/Bottom Rules > Top 10 Items, so the colouring moves when the numbers change.';
      if (top.bottom) return 'That rule picks the smallest numbers. Use the TOP ones.';
      if (top.percent) return 'That counts a percentage. Ask for the top 3 items.';
      if (top.rank !== 3) return `Your rule picks the top ${top.rank}. Change the number to 3.`;
    }
    if (kind === 'duplicates' && !rules.some(r => r.type === 'duplicateValues')) {
      return 'Use Highlight Cells Rules > Duplicate Values, so new repeats light up by themselves.';
    }

    const should = wanted(mission, target);
    const does = new Set(rules.flatMap(r => coloured(r, cells, mission.taskSheet)));
    const extra = [...does].filter(c => !should.includes(c));
    const missed = should.filter(c => !does.has(c));

    if (kind === 'less' || kind === 'greater') {
      const points = rules.some(r => (r.formulas || []).some(f => f.replace(/\$/g, '').toUpperCase().includes(ref)));
      if (!points) return `Your rule has a number typed into it. Point at ${ref} instead, so the colouring follows when that number changes.`;
    }
    if (kind === 'row') {
      const formulas = rules.filter(r => r.type === 'expression').map(r => r.formulas[0]);
      if (!formulas.length) return 'To colour a whole row, use New Rule > "Use a formula to determine which cells to format".';
      if (extra.length || missed.length) {
        const right = rowFormula(mission, target);
        const column = target.rule.column;
        const used = formulas[formulas.length - 1].toUpperCase().replace(/\s/g, '');
        if (new RegExp(`\\$${column}\\$\\d`).test(used)) return `Your formula locks the row number too, so every row looks at the same one. Lock only the column: =${right}`;
        if (!used.includes('$' + column)) return `Put a $ in front of the column letter. Without it, each cell in the row looks at a different column. The rule needs to be =${right}`;
        return `The formula colours the wrong cells. It needs to be =${right}`;
      }
      return null;
    }
    if (extra.length) return `It colours ${some(extra)}, which should stay plain.${kind === 'less' || kind === 'greater' ? ` Check you picked ${kind === 'less' ? 'Less Than' : 'Greater Than'}.` : ''} Use Clear Rules to remove old rules.`;
    if (missed.length) return `It misses ${some(missed)}.${kind === 'less' || kind === 'greater' ? ` Check you picked ${kind === 'less' ? 'Less Than' : 'Greater Than'} and pointed at ${ref}.` : ''}`;
    return null;
  }

  function check(book, mission) {
    if (!book.sheets[mission.taskSheet]) return { fatal: `The "${mission.taskSheet}" sheet is missing or renamed. Don't rename the sheets.` };
    for (const [ref, value] of Object.entries(mission.fixed)) {
      const got = (book.sheets[mission.taskSheet][ref] || {}).v;
      if (String(got).toLowerCase() !== String(value).toLowerCase()) {
        return { fatal: `Cell ${ref} on the ${mission.taskSheet} sheet was changed. It should be "${value}". Add rules; leave the numbers and words as they are.` };
      }
    }
    return {
      tasks: mission.tasks.map(task => {
        const issues = [];
        let right = 0;
        for (const target of task.targets) {
          const text = checkTarget(book, mission, target);
          if (text) issues.push({ text, cells: [target.range] });
          else right++;
        }
        return { id: task.id, ok: right === task.targets.length, right, total: task.targets.length, issues };
      })
    };
  }

  window.XQCheckers = window.XQCheckers || {};
  window.XQCheckers.cf = { check, cellsOf, covered, coloured, wanted, rowFormula };
})();
