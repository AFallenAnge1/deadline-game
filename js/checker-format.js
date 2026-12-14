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
    currency: 'a money format: select the cells, then Home > Number, the $ button (Accounting)',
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

  /* ---------- page setup and printing ---------- */
  // page target = { cell, page: { prop: 'freeze'|'landscape'|'fit'|'area'|'titles'|'header'|'pagenum', value? }, fix: [ops] }
  // book.page[sheet] = { frozenRows, landscape, fit, area, titles, header, footer }
  const words = text => String(text || '').replace(/&"[^"]*"|&K[0-9A-Fa-f]{6}|&\d+|&[A-Za-z]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

  function pageProblem(page, sheet, want) {
    if (want.prop === 'freeze') return page.frozenRows === 1 ? null : `The top row of ${sheet} is not frozen: View > Freeze Panes > Freeze Top Row.`;
    if (want.prop === 'landscape') return page.landscape ? null : `${sheet} still prints upright: Page Layout > Orientation > Landscape.`;
    if (want.prop === 'fit') return page.fit ? null : `${sheet} is not set to print one page wide: Page Layout > Width: 1 page.`;
    if (want.prop === 'area') {
      if (!page.area) return `${sheet} has no print area yet: select ${want.value}, then Page Layout > Print Area > Set Print Area.`;
      return page.area === want.value ? null : `The print area is ${page.area}. It should be exactly ${want.value}.`;
    }
    if (want.prop === 'titles') return page.titles === '1:1' ? null : `Row 1 of ${sheet} does not repeat on each page: Page Layout > Print Titles > Rows to repeat at top.`;
    if (want.prop === 'header') return words(page.header).includes(want.value.toLowerCase()) ? null : `The header of ${sheet} does not say "${want.value}": Insert > Header & Footer. Type it in the header, not in a cell.`;
    return /&P/i.test(page.footer || '') ? null : `The footer of ${sheet} has no page number: Insert > Header & Footer > Go to Footer > Page Number.`;
  }

  function checkPage(book, mission) {
    if (!book.sheets[mission.dataSheet]) return { fatal: `The ${mission.dataSheet} sheet is missing. Download a fresh workbook and try again.` };
    const page = (book.page && book.page[mission.dataSheet]) || {};
    return { tasks: mission.tasks.map(task => result(task, pageProblem(page, mission.dataSheet, task.targets[0].page), mission.dataSheet + ' sheet')) };
  }

  /* ---------- rows, columns and layout ---------- */
  // layout target = { cell, layout: { prop }, fix: [ops] }. Cells are found by their heading, because rows and columns move.
  function layoutProblem(book, mission, want) {
    const sheet = mission.dataSheet;
    const cells = book.sheets[sheet] || {};
    const styles = (book.styles && book.styles[sheet]) || {};
    const at = {};
    let head = 0;
    for (const [ref, c] of Object.entries(cells)) {
      if (c.v !== mission.columns[0].header) continue;
      const p = F.parseCell(ref);
      if (!head || p.row < head) head = p.row;
    }
    if (!head) return `The headings on ${sheet} are missing. Press Ctrl+Z, or download a fresh workbook.`;
    for (const [ref, c] of Object.entries(cells)) {
      const p = F.parseCell(ref);
      if (p.row === head && c.v !== undefined && c.v !== '') at[c.v] = p.col;
    }
    const under = name => mission.rows.map((_, i) => F.numToCol(at[name]) + (head + 1 + i));
    const gone = name => at[name] === undefined ? `The ${name} column is missing from ${sheet}. Press Ctrl+Z.` : null;
    const style = ref => styles[ref] || {};
    const every = (name, test, message) => gone(name) || (under(name).every(test) ? null : message);

    if (want.prop === 'insertrow') return head === 2 ? null : head < 2 ? 'There is no empty row above the headings yet: right-click row number 1 > Insert.' : 'There should be exactly one empty row above the headings. Delete the extra ones.';
    if (want.prop === 'delcol') return at['Old code'] === undefined ? null : 'The Old code column is still there: right-click its column letter > Delete.';
    if (want.prop === 'inscol') {
      const col = F.numToCol(at.Item + 1);
      const empty = [head, ...mission.rows.map((_, i) => head + 1 + i)].every(r => { const c = cells[col + r]; return !c || c.v === undefined || c.v === ''; });
      return empty && Object.values(at).some(n => n > at.Item + 1) ? null : 'There is no empty column just to the right of Item: right-click the letter after Item > Insert.';
    }
    if (want.prop === 'rowheight') return ((book.heights && book.heights[sheet]) || {})[head] >= 29.5 ? null : 'The heading row is not 30 high: right-click its row number > Row Height.';
    if (want.prop === 'wrap') return every('Notes', r => style(r).wrap, 'The notes are not all wrapped: select every note, then Home > Wrap Text.');
    if (want.prop === 'indent') return every('Item', r => style(r).indent >= 1, 'The item names are not all indented: select them, then Home > Increase Indent.');
    if (want.prop === 'angle') return Object.values(at).every(n => style(F.numToCol(n) + head).angle) ? null : 'Not every heading is angled: select them all, then Home > Orientation > Angle Counterclockwise.';
    if (want.prop === 'style') return every('In stock', r => style(r).styleName === 'Good', 'The In stock cells do not use the Good style: Home > Cell Styles > Good.');
    if (want.prop === 'clear') return every('Units', r => !style(r).bold && !style(r).fill && typeof (cells[r] || {}).v === 'number', 'The Units numbers should have no colour or bold, and still be numbers: Home > Clear > Clear Formats.');
    return gone('Total') || (under('Total').every((r, i) => { const c = cells[r] || {}; return c.f === undefined && Math.abs(c.v - mission.rows[i].total) < 0.005; }) ? null : 'The Total cells still need to be plain numbers: copy them, then Paste > Values on the same cells.');
  }

  function checkLayout(book, mission) {
    if (!book.sheets[mission.dataSheet]) return { fatal: `The ${mission.dataSheet} sheet is missing. Download a fresh workbook and try again.` };
    return { tasks: mission.tasks.map(task => result(task, layoutProblem(book, mission, task.targets[0].layout), mission.dataSheet + ' sheet')) };
  }

  window.XQCheckers = window.XQCheckers || {};
  window.XQCheckers.page = { check: checkPage };
  window.XQCheckers.layout = { check: checkLayout };
  window.XQCheckers.format = { check: checkFormat, formatKind };
  window.XQCheckers.list = { check: checkList, compare };
})();
