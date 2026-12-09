/*
 * Checkers for the two missions that are not about formulas.
 *
 * format target = { cell, look: { kind: 'heading'|'currency'|'percent'|'date'|'border'|'merge'|'width', range, min? }, fix: [ops] }
 * list target   = { cell, list: { kind: 'table'|'sort'|'filter'|'total', keys?, column?, value? }, fix: [ops] }
 *
 * Besides sheets and tables, the book carries: styles[sheet][cell] = { bold, fill, border, align, numFmt },
 * widths[sheet][column number], merges[sheet], hidden[sheet] = [row numbers], filtered[sheet].
 */
(function () {
  'use strict';

  const F = XQFormula;

  // What a number format does, whatever its exact spelling.
  function formatKind(code) {
    const bare = String(code || 'General').replace(/\[\$-[^\]]*\]/g, '').replace(/"[^"$€£]*"/g, '').replace(/\\./g, '');
    if (/[$€£]/.test(bare)) return 'currency';
    if (bare.includes('%')) return 'percent';
    if (/[dy]/i.test(bare.replace(/\[[^\]]*\]/g, ''))) return 'date';
    return 'general';
  }

  const same = (a, b) => typeof b === 'number' ? Math.abs(Number(a) - b) < 1e-9 && typeof a === 'number' : String(a === undefined ? '' : a) === String(b);

  const WANT = {
    currency: 'a currency format: select the cells, then Home > Number, the $ button',
    percent: 'a percent format: select the cells, then Home > Number, the % button',
    date: 'a date format: select the cells, then Home > Number > Short Date'
  };

  // The first thing still wrong with one formatting job, or null.
  function formatProblem(book, mission, look) {
    const sheet = mission.taskSheet;
    const cells = book.sheets[sheet] || {};
    const styles = (book.styles && book.styles[sheet]) || {};
    const refs = XQMission.cellsOfRange(look.range);
    const changed = refs.find(r => mission.fixed[r] !== undefined && !same((cells[r] || {}).v, mission.fixed[r]));
    if (changed) return `${changed} no longer holds what it started with. Formatting changes how a value looks, so don't retype it. Press Ctrl+Z.`;
    const without = test => refs.filter(r => !test(styles[r] || {}));

    if (look.kind === 'heading') {
      if (without(s => s.bold).length) return `Make the headings in ${look.range} bold: select them and press Ctrl+B.`;
      if (without(s => s.fill).length) return `Give the headings in ${look.range} a fill color: Home > the paint bucket.`;
    } else if (look.kind === 'border') {
      if (without(s => s.border).length) return `Put borders around every cell in ${look.range}: Home > Borders > All Borders.`;
    } else if (look.kind === 'merge') {
      const merged = ((book.merges && book.merges[sheet]) || []).includes(look.range);
      const first = styles[look.range.split(':')[0]] || {};
      if (!merged || first.align !== 'center') return `Center the title across ${look.range}: select exactly those cells, then Home > Merge & Center.`;
    } else if (look.kind === 'width') {
      const col = F.parseCell(look.range.split(':')[0]).col;
      const width = ((book.widths && book.widths[sheet]) || {})[col] || 8.43;
      const letter = F.numToCol(col);
      if (width < look.min) return `Column ${letter} is still too narrow. Double-click the right edge of the ${letter} at the top, or drag it wider.`;
    } else if (without(s => formatKind(s.numFmt) === look.kind).length) {
      return `${look.range} needs ${WANT[look.kind]}.`;
    }
    return null;
  }

  const result = (task, text, place) => ({ id: task.id, ok: !text, right: text ? 0 : 1, total: 1, issues: text ? [{ text, cells: [place] }] : [] });

  function checkFormat(book, mission) {
    if (!book.sheets[mission.taskSheet]) return { fatal: `The ${mission.taskSheet} sheet is missing. Download a fresh workbook and try again.` };
    return {
      tasks: mission.tasks.map(task => {
        const look = task.targets[0].look;
        return result(task, formatProblem(book, mission, look), look.range);
      })
    };
  }

  /* ---------- tables, sorting and filtering ---------- */
  // The list as it now sits on the data sheet, one record per row.
  function records(book, mission) {
    const cells = book.sheets[mission.dataSheet] || {};
    return mission.rows.map((_, i) => {
      const row = { at: i + 2 };
      mission.columns.forEach((c, n) => { row[c.key] = (cells[F.numToCol(n + 1) + (i + 2)] || {}).v; });
      return row;
    });
  }

  // Sorting one column by itself tears the rows apart; that is worth catching before anything else.
  function intact(rows, mission) {
    const key = mission.columns[0].key;
    const left = new Map(mission.rows.map(r => [r[key], r]));
    return rows.every(row => {
      const was = left.get(row[key]);
      left.delete(row[key]);
      return was && mission.columns.every(c => same(row[c.key], was[c.key]));
    });
  }

  const compare = (a, b) => typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'en', { sensitivity: 'base' });
  const header = (mission, key) => mission.columns.find(c => c.key === key).header;
  const order = (mission, k, rows) => {
    const numbers = typeof mission.rows[0][k.key] === 'number';
    return `${header(mission, k.key)} ${numbers ? (k.desc ? 'largest first' : 'smallest first') : (k.desc ? 'Z to A' : 'A to Z')}`;
  };

  function listProblem(book, mission, want) {
    const sheet = mission.dataSheet;
    const rows = records(book, mission);
    if (!intact(rows, mission)) return `The rows on ${sheet} no longer match: a value moved away from its own row, or one was changed. Press Ctrl+Z, then click ONE cell in the column before sorting.`;
    const last = mission.rows.length + 1;
    const table = Object.values(book.tables || {}).find(t => t.sheet === sheet);

    if (want.kind === 'table' || want.kind === 'total') {
      if (!table) return `The list on ${sheet} is not a Table yet. Click any cell in it and press Ctrl+T.`;
      const [from, to] = table.ref.split(':').map(F.parseCell);
      if (from.row !== 1 || from.col !== 1 || to.col !== mission.columns.length || to.row < last) return `Your Table covers ${table.ref}, which is not the whole list. Table Design > Convert to Range, then click one cell and press Ctrl+T again.`;
      if (want.kind === 'total') {
        const name = header(mission, want.column);
        if (!table.totalsRows) return 'There is no Total Row yet. Click in the Table, then Table Design > tick Total Row.';
        if (!table.totals || table.totals[name] !== 'sum') return `In the Total Row, make the cell under ${name} a Sum: click it and pick Sum from its little arrow.`;
      }
    } else if (want.kind === 'sort') {
      const bad = rows.some((row, i) => {
        if (!i) return false;
        for (const k of want.keys) {
          const step = compare(rows[i - 1][k.key], row[k.key]) * (k.desc ? -1 : 1);
          if (step) return step > 0;
        }
        return false;
      });
      if (bad) return `${sheet} is not sorted by ${want.keys.map(k => order(mission, k)).join(', then ')}. If a filter is on, clear it, sort, then filter again.`;
    } else {
      const name = header(mission, want.column);
      if (!(book.filtered && book.filtered[sheet])) return `No filter is set yet. Click the little arrow on the ${name} heading and tick only ${want.value}.`;
      const hidden = new Set((book.hidden && book.hidden[sheet]) || []);
      if (rows.some(row => hidden.has(row.at) === (row[want.column] === want.value))) return `The filter should show only the rows where ${name} is ${want.value}, all of them and nothing else.`;
    }
    return null;
  }

  function checkList(book, mission) {
    if (!book.sheets[mission.dataSheet]) return { fatal: `The ${mission.dataSheet} sheet is missing. Download a fresh workbook and try again.` };
    return { tasks: mission.tasks.map(task => result(task, listProblem(book, mission, task.targets[0].list), mission.dataSheet + ' sheet')) };
  }

  window.XQCheckers = window.XQCheckers || {};
  window.XQCheckers.format = { check: checkFormat, formatKind };
  window.XQCheckers.list = { check: checkList, compare };
})();
