/*
 * Checkers and pretend-Excel buttons for three missions: names/links/views, tables part two and charts part two.
 *
 * The file reader and the pretend Excel give the checkers the same shapes:
 *   names[NAME] = ref, links[sheet][cell] = { url?, location? }, title, view[sheet] = { formulas, layout, gridlines }
 *   tables[NAME] = { sheet, ref, columns, style: { name, firstColumn, columnStripes } }
 *   charts = [{ sheet, title, series: [{ values }], legend, style, alt, dataLabels }], chartSheets = [name]
 */
(function () {
  'use strict';

  const F = XQFormula;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const plain = ref => String(ref || '').slice(String(ref || '').lastIndexOf('!') + 1).replace(/\$/g, '');
  const corners = ref => { const [a, b] = plain(ref).split(':').map(F.parseCell); return [a, b || a]; };
  const near = (a, b) => typeof a === 'number' && Math.abs(a - b) < 0.005;

  /* ---------- checkers ---------- */
  function namesProblem(book, mission, want) {
    const sheet = mission.dataSheet;
    const cells = book.sheets[sheet] || {};
    const view = (book.view && book.view[sheet]) || {};
    const link = ((book.links && book.links[sheet]) || {})[want.cell];
    if (want.prop === 'name' || want.prop === 'use') {
      const ref = book.names[want.name.toUpperCase()];
      if (want.prop === 'name') {
        if (!ref) return `There is no range called ${want.name} yet: select ${want.range}, then type the name in the Name Box and press Enter.`;
        return plain(ref) === want.range ? null : `${want.name} covers ${plain(ref)}. It should cover ${want.range}.`;
      }
      const cell = cells[want.cell] || {};
      if (cell.f === undefined) return `Put a formula in ${want.cell} of ${sheet}.`;
      if (!cell.f.toUpperCase().includes(want.name.toUpperCase())) return `The formula in ${want.cell} should use the name ${want.name}, not the cell addresses.`;
      return near(cell.v, want.value) ? null : `${want.cell} does not add up to the whole of ${want.name}.`;
    }
    if (want.prop === 'link') return link && String(link.url || '').replace(/\/$/, '').toLowerCase() === want.url ? null : `${want.cell} on ${sheet} should link to ${want.url}: click it and press Ctrl+K.`;
    if (want.prop === 'unlink') return link ? `${want.cell} is still a link: right-click it > Remove Hyperlink.` : (cells[want.cell] && cells[want.cell].v ? null : `The word in ${want.cell} went away. Press Ctrl+Z and remove only the link.`);
    if (want.prop === 'title') return String(book.title || '').trim().toLowerCase() === want.value.toLowerCase() ? null : `The workbook's Title is not "${want.value}": File > Info > Add a title.`;
    if (want.prop === 'formulas') return view.formulas ? null : `${sheet} is still showing answers: Formulas > Show Formulas.`;
    if (want.prop === 'layoutview') return view.layout === 'pageLayout' ? null : `${sheet} is not in Page Layout view: View > Page Layout.`;
    return view.gridlines === false ? null : `${sheet} still shows gridlines: View > untick Gridlines.`;
  }

  // The Table that holds the orders (it starts at A1).
  const orderTable = (book, sheet) => Object.values(book.tables || {}).find(t => t.sheet === sheet && corners(t.ref)[0].col === 1);

  function tablesProblem(book, mission, want) {
    const sheet = mission.dataSheet;
    const cells = book.sheets[sheet] || {};
    const v = ref => (cells[ref] || {}).v;
    if (want.prop === 'convert') {
      const still = Object.values(book.tables || {}).some(t => t.sheet === sheet && corners(t.ref)[0].col > 5);
      if (still) return 'The small table is still a table: click in it > Table Design > Convert to Range.';
      return v('H1') === 'Old code' && v('H2') === 'K-11' ? null : 'The words from the small table are gone. Press Ctrl+Z, then use Convert to Range.';
    }
    const table = orderTable(book, sheet);
    if (!table) return `The Orders table is missing from ${sheet}. Press Ctrl+Z.`;
    const [from, to] = corners(table.ref);
    const rows = [];
    for (let r = from.row + 1; r <= to.row; r++) rows.push(r);
    const style = table.style || {};
    if (want.prop === 'style') return style.name === want.value ? null : `The table style is not ${want.value.replace('TableStyle', '').replace(/(\d+)/, ' $1')}: Table Design > Table Styles.`;
    if (want.prop === 'bandcols') return style.columnStripes ? null : 'Banded Columns is not ticked: Table Design > Banded Columns.';
    if (want.prop === 'firstcol') return style.firstColumn ? null : 'First Column is not ticked: Table Design > First Column.';
    if (want.prop === 'addrow') return rows.some(r => want.row.every((x, i) => String(v(F.numToCol(i + 1) + r)).toLowerCase() === String(x).toLowerCase())) ? null : `Order ${want.row[0]} is not a row of the table yet. Type it in the first empty row under the table.`;
    if (want.prop === 'delrow') {
      if (rows.some(r => v('A' + r) === want.order)) return `Order ${want.order} is still in the table: right-click it > Delete > Table Rows.`;
      if (rows.some(r => v('A' + r) === undefined)) return 'There is an empty row left in the table. Delete the row itself, not only what is in it.';
      return mission.rows.every(x => x.order === want.order || rows.some(r => v('A' + r) === x.order)) ? null : 'An order that was not cancelled is missing. Press Ctrl+Z.';
    }
    const total = (table.columns || []).findIndex(c => String(c).toLowerCase() === 'total');
    if (total < 0) return 'The table has no Total column: type Total in the cell just right of Price.';
    if (want.prop === 'addcol') return null;
    const letter = F.numToCol(from.col + total);
    return rows.every(r => { const c = cells[letter + r] || {}; return c.f !== undefined && c.f.includes('[') && near(c.v, v('C' + r) * v('D' + r)); }) ? null : 'Fill every Total with units times price, using column names: =[@Units]*[@Price].';
  }

  // Which row or column a series reads: { col } or { row } plus how many cells.
  const shape = series => { const [a, b] = corners(series.values); return { col: a.col === b.col ? a.col : 0, row: a.row === b.row ? a.row : 0, size: (b.row - a.row + 1) * (b.col - a.col + 1) }; };
  // The chart of monthly sales is the one that reads down the Online column and is not the turned one.
  function monthly(book, sheet) {
    const mine = (book.charts || []).filter(c => c.sheet === sheet);
    return mine.find(c => /monthly/i.test(c.title)) || mine[0];
  }

  function chartsProblem(book, mission, want) {
    const sheet = mission.dataSheet;
    const mine = (book.charts || []).filter(c => c.sheet === sheet);
    const chart = monthly(book, sheet);
    if (want.prop === 'sheet') return (book.chartSheets || []).length ? null : 'There is no chart sheet yet: select A1:C5 and press F11.';
    if (want.prop === 'switch') {
      const turned = mine.some(c => c.series.length === mission.rows.length && c.series.every(s => shape(s).row && shape(s).size === 2));
      return turned ? null : 'No chart has the months as its series yet: click "Channel by month" > Chart Design > Switch Row/Column.';
    }
    if (!chart) return `The "Monthly sales" chart is missing from ${sheet}. Press Ctrl+Z.`;
    if (want.prop === 'series') return [2, 3].every(col => chart.series.some(s => shape(s).col === col)) ? null : 'The "Monthly sales" chart still needs both Online and Shop: Chart Design > Select Data > Add.';
    if (want.prop === 'legend') return chart.legend === 'b' ? null : 'The "Monthly sales" chart has no legend at the bottom: Add Chart Element > Legend > Bottom.';
    if (want.prop === 'layout') return mine.some(c => /channel/i.test(c.title) && c.dataTable) ? null : 'No data table under "Channel by month" yet: Chart Design > Quick Layout > Layout 5.';
    if (want.prop === 'labels') return chart.dataLabels ? null : 'The bars of "Monthly sales" show no numbers: Add Chart Element > Data Labels.';
    if (want.prop === 'alt') return /sales/i.test(chart.alt || '') ? null : 'The "Monthly sales" chart needs alternative text that mentions sales: right-click it > View Alt Text.';
    return chart.style && ![2, 102, 201].includes(chart.style) ? null : 'The "Monthly sales" chart still has its first style: Chart Design > pick another in Chart Styles.';
  }

  function inspectProblem(book, mission, want) {
    const sheet = mission.dataSheet;
    const cells = book.sheets[sheet] || {};
    const v = ref => (cells[ref] || {}).v;
    const view = (book.view && book.view[sheet]) || {};
    if (want.prop === 'replace') {
      if (Object.values(cells).some(c => typeof c.v === 'string' && /gadgit/i.test(c.v))) return 'Some cells still say "Gadgit": press Ctrl+H and Replace All.';
      const now = Object.values(cells).map(c => c.v);
      return mission.rows.every(r => now.includes(r.item.replace('Gadgit', 'Gadget'))) ? null : 'An item name changed by more than its spelling. Press Ctrl+Z and replace Gadgit with Gadget only.';
    }
    if (want.prop === 'sparklines') {
      const lines = (book.sparklines && book.sparklines[sheet]) || [];
      return mission.rows.every((_, i) => lines.some(s => s.cell === 'E' + (i + 2) && s.source === `B${i + 2}:D${i + 2}`)) ? null : 'Each row of the Trend column needs a sparkline of its own Jan to Mar: select the Trend cells > Insert > Sparklines > Line.';
    }
    if (want.prop === 'split') return view.split ? null : 'The window is not split: View > Split.';
    if (want.prop === 'zoom') return view.zoom === want.value ? null : `The zoom is ${view.zoom || 100}%, not ${want.value}%: View > Zoom.`;
    if (want.prop === 'import') {
      if (book.imported) return null;
      const found = Object.entries(book.sheets).some(([name, other]) => name !== sheet && name !== mission.taskSheet &&
        mission.extraFile.rows.every(row => Object.entries(other).some(([ref, c]) => {
          if (c.v !== row[0]) return false;
          const p = F.parseCell(ref);
          return row.every((x, i) => String((other[F.numToCol(p.col + i) + p.row] || {}).v) === String(x));
        })));
      return found ? null : `The list from ${mission.extraFile.name} is not on a new sheet yet: Data > From Text/CSV > Load.`;
    }
    if (want.prop === 'inspect') {
      if (Object.values(book.comments || {}).some(c => Object.keys(c).length)) return 'There is still a comment in the file: Inspect Document > Remove All next to Comments.';
      return book.creator ? 'The file still names its author: Inspect Document > Remove All next to Document Properties and Personal Information.' : null;
    }
    return (view.selected || []).includes(want.cell) ? null : `${want.cell} on ${sheet} is not the selected cell: press F5, type ${want.cell}, then save straight away.`;
  }

  /* ---------- move and fill (targets use the "inspect" slot, so they are never painted as yellow cells) ---------- */
  function movingProblem(book, mission, want) {
    const sheet = mission.dataSheet;
    const cells = book.sheets[sheet] || {};
    const v = ref => (cells[ref] || {}).v;
    const look = (name, ref) => ((book.styles || {})[name] || {})[ref] || {};
    const holds = list => Object.entries(list).every(([ref, x]) => (x === '' ? v(ref) === undefined || v(ref) === '' : v(ref) === x));
    if (want.prop === 'transpose') return holds({ E6: 'North', F6: 10, E7: 'South', F7: 20, E8: 'East', F8: 30 }) ? null : 'E6:F8 does not hold the turned block yet: copy E3:G4, click E6, then Paste Special > Transpose.';
    if (want.prop === 'autofill') return holds({ F1: 'Feb', G1: 'Mar', H1: 'Apr', I1: 'May', J1: 'Jun' }) ? null : 'F1 to J1 should read Feb to Jun: select E1 and drag the small square at its corner to the right.';
    if (want.prop === 'insertrows') return holds({ A11: '', A12: '', A13: 'Signed off by:' }) ? null : 'There should be exactly two empty rows above "Signed off by:": drag over row numbers 11 and 12, right-click > Insert.';
    if (want.prop === 'insertcells') return holds({ L2: 'K-1', L3: 'K-2', L4: 'K-3', L5: 'K-4', L6: 'K-5' }) && mission.rows.every((r, i) => v('B' + (i + 2)) === r.units) ? null : 'Codes should run K-1 to K-5 in L2:L6, with nothing else moved: right-click L4 > Insert > Shift cells down, then type K-3.';
    if (want.prop === 'deletecells') return holds({ M2: 'T-1', M3: 'T-2', M4: 'T-3', M5: 'T-4', M6: '' }) && mission.rows.every((r, i) => v('B' + (i + 2)) === r.units) ? null : 'Tags should run T-1 to T-4 in M2:M5, with nothing else moved: right-click the second T-2 (M4) > Delete > Shift cells up.';
    if (want.prop === 'painter') return ['H6', 'I6', 'J6'].every(r => look(sheet, r).bold && look(sheet, r).fill) ? null : 'H6:J6 does not look like the top headings yet: click A1, press Format Painter, then drag over H6:J6.';
    if (want.prop === 'unmerge') return !((book.merges || {})[sheet] || []).some(r => r.startsWith('E10')) && v('E10') === 'Weekly rota' ? null : 'E10 is still merged: click it, then Home > Merge & Center to switch the merge off.';
    if (want.prop === 'width') { const w = (((book.widths || {})[sheet]) || {})[1]; return w >= 19.5 && w <= 21 ? null : 'Column A is not 20 wide: right-click the letter A > Column Width > 20.'; }
    return ['North', 'South'].every(name => look(name, 'A1').bold) ? null : 'A1 is not bold on both North and South: click the North tab, Shift+click South, press Bold, then ungroup.';
  }

  /* ---------- finishing touches ---------- */
  const covers = (range, col) => { const [a, b] = corners(range); return a.col <= col && b.col >= col && b.row >= 2 && a.row <= 7; };
  function finishingProblem(book, mission, want) {
    const sheet = mission.dataSheet;
    const rules = (book.formats || {})[sheet] || [];
    const table = (book.tables || {}).STOCK;
    if (want.prop === 'databars') return rules.some(r => r.type === 'dataBar' && r.ranges.some(x => plain(x) === 'C2:C7')) ? null : 'C2:C7 has no data bars: select C2:C7 > Conditional Formatting > Data Bars.';
    if (want.prop === 'clearrules') return rules.some(r => r.ranges.some(x => covers(x, 2))) ? 'The Jan cells are still coloured by a rule: select B2:B7 > Conditional Formatting > Clear Rules > Selected Cells.' : null;
    if (want.prop === 'margins') return ((book.page || {})[sheet] || {}).margin <= 0.3 ? null : 'The margins are not Narrow: Page Layout > Margins > Narrow.';
    if (want.prop === 'note') return /checked/i.test((((book.comments || {})[sheet]) || {}).C2 || '') ? null : 'C2 has no note saying it was checked: right-click C2 > New Note, and type the word Checked.';
    if (want.prop === 'goto') return (((book.view || {})[sheet] || {}).ranges || []).map(plain).includes('E2:E4') ? null : 'The cells named Budget are not selected: press F5, pick Budget, press Enter, then save without clicking.';
    if (!table) return 'The Stock table is missing. Press Ctrl+Z.';
    const columns = (table.columns || []).map(String);
    if (want.prop === 'delcolumn') return !columns.includes('Old') && columns.includes('Code') && columns.includes('Qty') ? null : 'The Old column is still in the table, or another one went: right-click a cell under Old > Delete > Table Columns.';
    return table.totalsRows && table.totals.Qty === 'average' ? null : 'The Total Row should show the average of Qty: Table Design > Total Row, then pick Average in the Qty total cell.';
  }

  /* ---------- fix, delete, copy and move ---------- */
  function oopsProblem(book, mission, want) {
    const cells = book.sheets[mission.dataSheet] || {};
    const v = ref => (cells[ref] || {}).v;
    const empty = list => list.every(r => v(r) === undefined || String(v(r)).trim() === '');
    const holds = list => Object.entries(list).every(([ref, x]) => String(v(ref) === undefined ? '' : v(ref)).trim() === x);
    if (want.prop === 'fixword') return holds({ E1: 'Address' }) ? null : 'E1 should read "Address": double-click it, fix the spelling and press Enter.';
    if (want.prop === 'eraseone') return empty(['G2']) && v('G1') === 'Notes' ? null : 'G2 should be empty and Notes should stay above it: click G2 and press Delete.';
    if (want.prop === 'erasemany') return empty(['I2', 'I3', 'I4']) && v('I1') === 'Draft' ? null : 'I2 to I4 should be empty and Draft should stay: drag over I2:I4 and press Delete.';
    const sizes = ['Sizes', 'Small', 'Medium', 'Large'];
    if (want.prop === 'copyblock') return sizes.every((x, i) => v('K' + (i + 1)) === x && v('M' + (i + 1)) === x) ? null : 'K1:K4 and M1:M4 should both hold the Sizes list: select K1:K4, Ctrl+C, click M1, Ctrl+V.';
    return holds({ E8: 'Contact', E9: 'Dana' }) && empty(['E5', 'E6']) ? null : 'Contact and Dana belong in E8:E9, with E5:E6 left empty: select E5:E6, Ctrl+X, click E8, Ctrl+V.';
  }

  const checker = (key, problem) => ({
    check(book, mission) {
      if (!book.sheets[mission.dataSheet]) return { fatal: `The ${mission.dataSheet} sheet is missing. Download a fresh workbook and try again.` };
      return {
        tasks: mission.tasks.map(task => {
          const text = problem(book, mission, task.targets[0][key]);
          return { id: task.id, ok: !text, right: text ? 0 : 1, total: 1, issues: text ? [{ text, cells: [mission.dataSheet + ' sheet'] }] : [] };
        })
      };
    }
  });
  window.XQCheckers = window.XQCheckers || {};
  window.XQCheckers.names = checker('names', namesProblem);
  window.XQCheckers.tables2 = checker('tables2', tablesProblem);
  window.XQCheckers.charts2 = checker('charts2', chartsProblem);
  window.XQCheckers.inspect = checker('inspect', inspectProblem);
  window.XQCheckers.moving = checker('inspect', movingProblem);
  window.XQCheckers.finishing = checker('inspect', finishingProblem);
  window.XQCheckers.oops = checker('inspect', oopsProblem);

  if (!window.XQTools) return; // the voice-line collector loads the walkthroughs without the game

  const banner = text => `<div class="xl-cfbar xl-status">${text}</div>`;

  /* ---------- names, links and views ---------- */
  // The pretend Excel only needs to add up: =SUM(name or range).
  function total(state, formula) {
    const m = /^=\s*SUM\(\s*([^)]+?)\s*\)$/i.exec(formula);
    if (!m) return null;
    const ref = (state.names || {})[m[1].toUpperCase()] || (/^[A-Z]+\d+(:[A-Z]+\d+)?$/i.test(m[1]) ? m[1].toUpperCase() : null);
    return ref && Math.round(XQMission.cellsOfRange(plain(ref)).reduce((s, r) => s + (Number((state.cells[r] || {}).v) || 0), 0) * 100) / 100;
  }

  XQTools.add({
    skill: 'names',
    buttons: [['defname', '🏷 Define Name…'], ['formula', 'ƒx Type Formula…'], ['link', '🔗 Link…'], ['unlink', 'Remove Hyperlink'], ['title', 'ⓘ Title…'], ['showformulas', 'Show Formulas'], ['layoutview', '▤ Page Layout View'], ['gridlines', '▦ Gridlines']],
    forms: { defname: 'Name:', formula: 'Formula:', link: 'Address:', title: 'Workbook title:' },
    whole: ['title', 'showformulas', 'layoutview', 'gridlines'],
    start(state) {
      state.links = { A1: { location: "'Old list'!A1" } };
    },
    apply(state, { range, refs, tool, argument }) {
      const text = String(argument || '').trim();
      state.names = state.names || {};
      state.links = state.links || {};
      state.view = state.view || {};
      if (tool === 'defname' && /^[A-Za-z_]\w*$/.test(text)) state.names[text.toUpperCase()] = range;
      else if (tool === 'formula') {
        const value = total(state, text);
        if (value !== null) state.cells[refs[0]] = { f: text.slice(1), v: value };
      } else if (tool === 'link' && text) {
        state.links[refs[0]] = { url: text };
        state.cells[refs[0]] = state.cells[refs[0]] || { v: text };
      } else if (tool === 'unlink') refs.forEach(r => delete state.links[r]);
      else if (tool === 'title') state.title = text;
      else if (tool === 'showformulas') state.view.formulas = true;
      else if (tool === 'layoutview') state.view.layout = 'pageLayout';
      else if (tool === 'gridlines') state.view.gridlines = false;
    },
    book(state, sheet, book) {
      Object.assign(book.names, state.names || {});
      book.links = { [sheet]: state.links || {} };
      book.title = state.title || '';
      book.view = { [sheet]: state.view || {} };
    },
    classes: (state, ref) => [state.links && state.links[ref] ? 'linked' : '', state.view && state.view.gridlines === false ? 'nogrid' : ''].join(' '),
    text: (state, ref, text) => state.view && state.view.formulas && state.cells[ref] && state.cells[ref].f ? '=' + state.cells[ref].f : text,
    status: state => banner(`Title: ${esc(state.title || 'none')} · Names: ${esc(Object.keys(state.names || {}).join(', ') || 'none')} · View: ${(state.view || {}).layout === 'pageLayout' ? 'Page Layout' : 'Normal'} · Gridlines: ${(state.view || {}).gridlines === false ? 'off' : 'on'}`)
  });

  /* ---------- tables, part two ---------- */
  // state.tables = [{ name, from: column, to: column, last: row, style, stripes?, first? }]
  const tableAt = (state, p) => (state.tables || []).find(t => p.col >= t.from && p.col <= t.to && p.row <= t.last);
  const main = state => (state.tables || []).find(t => t.from === 1);
  const headings = (state, t) => Array.from({ length: t.to - t.from + 1 }, (_, i) => (state.cells[F.numToCol(t.from + i) + 1] || {}).v);

  XQTools.add({
    skill: 'tables2',
    buttons: [['tablestyle', '🎨 Table Style…'], ['bandcols', 'Banded Columns'], ['firstcol', 'First Column'], ['addrow', '⊕ Add Row…'], ['delrow', '⊖ Delete Table Row'], ['addcol', '⊕ Add Column…'], ['structured', 'ƒx Column Formula…'], ['convert', '⇲ Convert to Range']],
    forms: { tablestyle: 'Style:', addrow: 'New row (commas between):', addcol: 'Heading:', structured: 'Formula:' },
    choices: { tablestyle: ['Light 9', 'Medium 4', 'Medium 7', 'Dark 3'] },
    whole: ['tablestyle', 'bandcols', 'firstcol', 'addrow', 'addcol', 'structured'],
    start(state, mission) {
      const last = mission.rows.length + 1;
      state.tables = [{ name: 'Orders', from: 1, to: 4, last, style: 'Medium 2' }, { name: 'OldCodes', from: 8, to: 9, last: 4, style: 'Medium 2' }];
    },
    apply(state, { range, refs, first, tool, argument }) {
      const orders = main(state);
      if (!orders) return;
      // '=903' means the row whose order number is 903.
      let row = first && first.row;
      if (range.startsWith('=')) row = Number((Object.keys(state.cells).find(r => F.parseCell(r).col === 1 && state.cells[r].v === Number(range.slice(1))) || 'A0').slice(1));
      if (tool === 'tablestyle') orders.style = String(argument || orders.style);
      else if (tool === 'bandcols') orders.stripes = true;
      else if (tool === 'firstcol') orders.first = true;
      else if (tool === 'addrow') {
        const values = String(argument || '').split(',').map(s => s.trim());
        if (!values[0]) return;
        orders.last++;
        values.slice(0, orders.to).forEach((x, i) => { state.cells[F.numToCol(i + 1) + orders.last] = { v: x !== '' && !isNaN(Number(x)) ? Number(x) : x }; });
        // A column formula carries on into the new row.
        const column = headings(state, orders).indexOf('Total');
        const above = column >= 0 && state.cells[F.numToCol(column + 1) + (orders.last - 1)];
        if (above && above.f) state.cells[F.numToCol(column + 1) + orders.last] = { f: above.f, v: (Number(values[2]) || 0) * (Number(values[3]) || 0) };
      } else if (tool === 'delrow') {
        if (row < 2 || row > orders.last) return;
        for (let r = row; r <= orders.last; r++) for (let c = 1; c <= orders.to; c++) {
          const below = r < orders.last && state.cells[F.numToCol(c) + (r + 1)];
          if (below) state.cells[F.numToCol(c) + r] = below; else delete state.cells[F.numToCol(c) + r];
        }
        orders.last--;
      } else if (tool === 'addcol') {
        const name = String(argument || '').trim();
        if (!name || headings(state, orders).includes(name)) return;
        orders.to++;
        state.cells[F.numToCol(orders.to) + 1] = { v: name };
      } else if (tool === 'structured') {
        const column = headings(state, orders).indexOf('Total');
        if (column < 0 || !/^=\s*\[@Units\]\s*\*\s*\[@Price\]$|^=\s*\[@Price\]\s*\*\s*\[@Units\]$/i.test(String(argument || '').trim())) return;
        for (let r = 2; r <= orders.last; r++) state.cells[F.numToCol(column + 1) + r] = { f: String(argument).trim().slice(1), v: ((state.cells['C' + r] || {}).v || 0) * ((state.cells['D' + r] || {}).v || 0) };
      } else if (tool === 'convert') {
        const hit = tableAt(state, F.parseCell(refs[0]));
        if (hit) state.tables = state.tables.filter(t => t !== hit);
      }
    },
    book(state, sheet, book) {
      for (const t of state.tables || []) {
        book.tables[t.name.toUpperCase()] = {
          sheet, ref: `${F.numToCol(t.from)}1:${F.numToCol(t.to)}${t.last}`, totalsRows: 0, totals: {}, columns: headings(state, t),
          style: { name: 'TableStyle' + t.style.replace(' ', ''), firstColumn: !!t.first, columnStripes: !!t.stripes }
        };
      }
    },
    classes(state, ref) {
      const p = F.parseCell(ref), t = tableAt(state, p);
      if (!t) return '';
      const tone = t.style.startsWith('Medium 4') ? 'green' : t.style.startsWith('Medium 7') ? 'orange' : t.style.startsWith('Dark') ? 'dark' : t.style.startsWith('Light') ? 'light' : '';
      if (p.row === 1) return 'head ' + (tone ? 'tone-' + tone : '');
      return [(t.stripes ? (p.col - t.from) % 2 === 0 : p.row % 2 === 0) ? 'band' : '', t.first && p.col === t.from ? 'bold' : ''].join(' ');
    },
    status: state => banner(state.tables ? `Orders table: style ${esc((main(state) || {}).style || '')} · Banded columns: ${(main(state) || {}).stripes ? 'on' : 'off'} · First column: ${(main(state) || {}).first ? 'on' : 'off'} · Tables on the sheet: ${state.tables.length}` : '')
  });

  /* ---------- charts, part two ---------- */
  // state.charts = [{ title, series: [column letters], turned?, legend?, labels?, alt?, style? }], state.chartSheet
  const COLORS = ['#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5'];

  function drawing(state, chart) {
    const last = Math.max(...Object.keys(state.cells).map(r => F.parseCell(r)).filter(p => p.col === 1).map(p => p.row));
    const rows = Array.from({ length: last - 1 }, (_, i) => i + 2);
    const v = ref => (state.cells[ref] || {}).v;
    const months = rows.map(r => v('A' + r));
    const series = chart.turned
      ? rows.map(r => ({ name: v('A' + r), values: chart.series.map(c => v(c + r)) }))
      : chart.series.map(c => ({ name: v(c + 1), values: rows.map(r => v(c + r)) }));
    const groups = chart.turned ? chart.series.map(c => v(c + 1)) : months;
    const top = Math.max(1, ...series.flatMap(s => s.values));
    return `<figure class="mini${chart.style ? ' alt-style' : ''}"><figcaption>${esc(chart.title)}</figcaption>
      <div class="mini-plot">${groups.map((group, g) => `<div class="mini-group"><div class="mini-bars">${series.map((s, i) =>
        `<span style="height:${Math.round(s.values[g] / top * 70)}px;background:${COLORS[i]}">${chart.labels ? `<i>${s.values[g]}</i>` : ''}</span>`).join('')}</div><small>${esc(group)}</small></div>`).join('')}</div>
      ${chart.legend ? `<div class="mini-legend">${series.map((s, i) => `<span><b style="background:${COLORS[i]}"></b>${esc(s.name)}</span>`).join('')}</div>` : ''}
      ${chart.table ? `<table class="mini-table">${series.map(s => `<tr><th>${esc(s.name)}</th>${s.values.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>` : ''}
      ${chart.alt ? `<small class="mini-alt">Alt text: ${esc(chart.alt)}</small>` : ''}</figure>`;
  }

  XQTools.add({
    skill: 'charts2',
    buttons: [['addseries', '⊕ Add Series: Shop'], ['legendbottom', 'Legend: Bottom'], ['datalabels', 'Data Labels'], ['alttext', 'Alt Text…'], ['chartstyle', '🎨 Chart Style'], ['switchrc', '⇄ Switch Row/Column'], ['quicklayout', 'Quick Layout 5'], ['chartsheet', '📄 Chart Sheet (F11)']],
    forms: { alttext: 'Alternative text:' },
    whole: ['addseries', 'legendbottom', 'datalabels', 'alttext', 'chartstyle', 'switchrc', 'chartsheet', 'quicklayout'],
    start(state) {
      state.charts = [{ title: 'Monthly sales', series: ['B'] }, { title: 'Channel by month', series: ['B', 'C'] }];
    },
    // The first six act on the "Monthly sales" chart, except Switch, which acts on the second one.
    apply(state, { tool, argument }) {
      const [chart, other] = state.charts || [];
      if (!chart) return;
      if (tool === 'addseries' && !chart.series.includes('C')) chart.series.push('C');
      else if (tool === 'legendbottom') chart.legend = true;
      else if (tool === 'datalabels') chart.labels = true;
      else if (tool === 'alttext') chart.alt = String(argument || '').trim();
      else if (tool === 'chartstyle') chart.style = true;
      else if (tool === 'switchrc') other.turned = !other.turned;
      else if (tool === 'chartsheet') state.chartSheet = true;
      else if (tool === 'quicklayout') other.table = true;
    },
    book(state, sheet, book) {
      const rows = Object.keys(state.cells).map(F.parseCell).filter(p => p.col === 1).map(p => p.row);
      const last = Math.max(1, ...rows);
      book.charts = (state.charts || []).map(c => ({
        sheet, title: c.title, legend: c.legend ? 'b' : null, style: c.style ? 5 : 2, alt: c.alt || '', dataLabels: !!c.labels, dataTable: !!c.table,
        series: c.turned ? Array.from({ length: last - 1 }, (_, i) => ({ values: `${c.series[0]}${i + 2}:${c.series[c.series.length - 1]}${i + 2}` })) : c.series.map(col => ({ values: `${col}2:${col}${last}` }))
      }));
      book.chartSheets = state.chartSheet ? ['Chart1'] : [];
    },
    status: state => banner(state.charts ? 'The buttons act on "Monthly sales", except Switch Row/Column and Quick Layout, which act on "Channel by month".' : ''),
    below: state => state.charts ? `<div class="mini-row">${state.charts.map(c => drawing(state, c)).join('')}${state.chartSheet ? '<p class="mini-tab">📄 New tab: Chart1</p>' : ''}</div>` : ''
  });

  /* ---------- check before you send ---------- */
  XQTools.add({
    skill: 'inspect',
    buttons: [['replace', '🔍 Replace All…'], ['sparkline', '📈 Sparklines…'], ['split', '⊞ Split'], ['zoom', '🔎 Zoom…'], ['importcsv', '⤓ From Text/CSV'], ['inspect', '🛡 Inspect Document'], ['goto', '➜ Go To…']],
    forms: { replace: 'Find, replace with:', sparkline: 'Data range:', zoom: 'Zoom %:', goto: 'Cell:' },
    whole: ['replace', 'split', 'zoom', 'importcsv', 'inspect', 'goto'],
    start(state) {
      state.view = {};
      state.note = true;
    },
    apply(state, { refs, tool, argument }) {
      const text = String(argument || '').trim();
      state.view = state.view || {};
      if (tool === 'replace') {
        const [from, to] = text.split(',').map(s => s.trim());
        if (!from || to === undefined) return;
        const find = new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        for (const [ref, cell] of Object.entries(state.cells)) if (typeof cell.v === 'string') state.cells[ref] = { ...cell, v: cell.v.replace(find, to) };
      } else if (tool === 'sparkline') {
        const m = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/i.exec(text);
        if (!m) return;
        state.sparks = state.sparks || {};
        refs.forEach((ref, i) => {
          const row = Number(m[2]) + i;
          if (row <= Number(m[4])) state.sparks[ref] = `${m[1].toUpperCase()}${row}:${m[3].toUpperCase()}${row}`;
        });
      } else if (tool === 'split') state.view.split = true;
      else if (tool === 'zoom') state.view.zoom = Number(text.replace('%', '')) || 100;
      else if (tool === 'importcsv') state.imported = true;
      else if (tool === 'inspect') state.cleaned = true;
      else if (tool === 'goto') state.view.selected = [text.toUpperCase()];
    },
    book(state, sheet, book) {
      book.view = { [sheet]: { zoom: 100, ...state.view } };
      book.sparklines = { [sheet]: Object.entries(state.sparks || {}).map(([cell, source]) => ({ cell, source })) };
      book.comments = { [sheet]: state.note && !state.cleaned ? { B2: 'Ask Bo about this number' } : {} };
      book.creator = state.note && !state.cleaned ? 'Old Clerk' : '';
      // The imported list is whatever the mission's file holds.
      if (state.imported) book.imported = true;
    },
    classes: (state, ref) => (ref === 'B2' && state.note && !state.cleaned ? 'noted' : ''),
    text(state, ref, text) {
      const source = state.sparks && state.sparks[ref];
      if (!source) return text;
      const values = XQMission.cellsOfRange(source).map(r => Number((state.cells[r] || {}).v) || 0);
      const low = Math.min(...values), span = Math.max(...values) - low || 1;
      return values.map(n => '▁▃▅▇'[Math.round((n - low) / span * 3)]).join('');
    },
    status: state => (state.view ? banner(`Zoom: ${state.view.zoom || 100}% · Window: ${state.view.split ? 'split' : 'whole'} · Selected: ${esc((state.view.selected || [])[0] || 'where you clicked')} · New sheet: ${state.imported ? 'suppliers' : 'none'} · Comments and author: ${state.cleaned ? 'removed' : 'still inside'}`) : '')
  });

  /* ---------- move and fill ---------- */
  const at = (col, row) => F.numToCol(col) + row;
  const picked = refs => { const p = refs.map(F.parseCell); return { top: Math.min(...p.map(a => a.row)), bottom: Math.max(...p.map(a => a.row)), cols: [...new Set(p.map(a => a.col))] }; };
  // Move what is in one cell, with its look, to another.
  function move(state, from, to) {
    for (const key of ['cells', 'styles']) {
      if (state[key][from]) state[key][to] = state[key][from]; else delete state[key][to];
      delete state[key][from];
    }
  }
  const lastRow = state => Math.max(...Object.keys(state.cells).map(r => F.parseCell(r).row));

  XQTools.add({
    skill: 'moving',
    buttons: [['transpose', '📋 Paste Transposed…'], ['autofill', '⇲ Auto Fill'], ['insertrows', '⤓ Insert Sheet Rows'], ['insertcells', '↓ Insert Cells'], ['deletecells', '↑ Delete Cells'], ['typevalue', '✎ Type…'], ['painter', '🖌 Format Painter…'], ['unmerge', '⇹ Unmerge'], ['colwidth', '↔ Column Width…'], ['groupbold', '▤ Group North + South, Bold']],
    forms: { transpose: 'Copy from:', typevalue: 'Type:', painter: 'Copy the look of:', colwidth: 'Column width:' },
    whole: ['groupbold'],
    start(state) {
      state.merges = ['E10:G10'];
      state.grouped = false;
    },
    apply(state, { refs, first, tool, argument }) {
      const text = String(argument || '').trim();
      if (tool === 'groupbold') { state.grouped = true; return; }
      if (!refs.length) return;
      const box = picked(refs);
      if (tool === 'transpose' && /^[A-Z]+\d+:[A-Z]+\d+$/i.test(text)) {
        const [a, b] = corners(text.toUpperCase());
        for (let r = a.row; r <= b.row; r++) for (let c = a.col; c <= b.col; c++) {
          const cell = state.cells[at(c, r)];
          if (cell) state.cells[at(first.col + (r - a.row), first.row + (c - a.col))] = { ...cell };
        }
      } else if (tool === 'autofill') {
        const names = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
        const start = names.indexOf((state.cells[refs[0]] || {}).v);
        if (start >= 0) refs.forEach((ref, i) => { state.cells[ref] = { v: names[(start + i) % 12] }; });
      } else if (tool === 'insertrows') {
        const count = box.bottom - box.top + 1;
        const all = [...new Set(Object.keys(state.cells).concat(Object.keys(state.styles)))].map(F.parseCell).filter(p => p.row >= box.top).sort((a, b) => b.row - a.row);
        for (const p of all) move(state, at(p.col, p.row), at(p.col, p.row + count));
        state.merges = state.merges.map(range => { const [a, b] = corners(range); return a.row >= box.top ? `${at(a.col, a.row + count)}:${at(b.col, b.row + count)}` : range; });
      } else if (tool === 'insertcells' || tool === 'deletecells') {
        const count = box.bottom - box.top + 1, end = lastRow(state);
        for (const col of box.cols) {
          if (tool === 'insertcells') for (let r = end; r >= box.top; r--) move(state, at(col, r), at(col, r + count));
          else {
            refs.forEach(ref => { delete state.cells[ref]; delete state.styles[ref]; });
            for (let r = box.bottom + 1; r <= end; r++) move(state, at(col, r), at(col, r - count));
          }
        }
      } else if (tool === 'typevalue' && text) state.cells[refs[0]] = { v: isNaN(Number(text)) ? text : Number(text) };
      else if (tool === 'painter' && (state.cells[text.toUpperCase()] || {}).s === 'header') refs.forEach(ref => { state.styles[ref] = { ...state.styles[ref], bold: true, fill: true }; });
      else if (tool === 'unmerge') state.merges = state.merges.filter(range => !XQMission.cellsOfRange(range).some(ref => refs.includes(ref)));
      else if (tool === 'colwidth' && Number(text) > 0) box.cols.forEach(col => { state.widths[col] = Number(text); });
    },
    book(state, sheet, book) {
      for (const name of ['North', 'South']) book.styles[name] = state.grouped ? { A1: { bold: true } } : {};
    },
    status: state => (state.merges && 'grouped' in state ? banner(`Other sheets: North and South · Their headings: ${state.grouped ? 'bold on both' : 'plain'}`) : '')
  });

  /* ---------- fix, delete, copy and move ---------- */
  XQTools.add({
    skill: 'oops',
    buttons: [['retype', '✎ Edit the cell…'], ['erase', '⌫ Delete key'], ['copyfrom', '⧉ Paste a copy of…'], ['movefrom', '✂ Paste what I cut from…']],
    forms: { retype: 'New text:', copyfrom: 'Copied from:', movefrom: 'Cut from:' },
    start() {},
    apply(state, { refs, first, tool, argument }) {
      const text = String(argument || '').trim();
      if (!refs.length) return;
      if (tool === 'retype' && text) state.cells[refs[0]] = { v: isNaN(Number(text)) ? text : Number(text) };
      else if (tool === 'erase') refs.forEach(ref => { delete state.cells[ref]; });
      else if ((tool === 'copyfrom' || tool === 'movefrom') && /^[A-Z]+\d+(:[A-Z]+\d+)?$/i.test(text)) {
        const [a, b] = corners(text.toUpperCase());
        const held = [];
        for (let r = a.row; r <= b.row; r++) for (let c = a.col; c <= b.col; c++) {
          const cell = state.cells[at(c, r)];
          if (cell) held.push([first.col + (c - a.col), first.row + (r - a.row), { ...cell }]);
          if (tool === 'movefrom') delete state.cells[at(c, r)];
        }
        for (const [c, r, cell] of held) state.cells[at(c, r)] = cell;
      }
    },
    book() {}
  });

  /* ---------- finishing touches ---------- */
  const inStock = (state, p) => state.stock && p.col >= 7 && p.col < 7 + state.stock.columns.length && p.row <= (state.stock.average ? 6 : 5);

  XQTools.add({
    skill: 'finishing',
    buttons: [['databars', '▰ Data Bars'], ['clearrules', '⌫ Clear Rules'], ['margins', '▭ Narrow Margins'], ['note', '🗒 New Note…'], ['delcolumn', '✂ Delete Table Column'], ['totalavg', 'Σ Total Row: Average'], ['gotoname', '➜ Go To…']],
    forms: { note: 'Note:', gotoname: 'Name:' },
    whole: ['margins', 'totalavg', 'gotoname'],
    start(state) {
      state.stock = { columns: ['Code', 'Old', 'Qty'], average: false };
      state.rules = [{ type: 'colorScale', range: 'B2:B7' }];
      state.selected = null;
    },
    apply(state, { range, refs, first, tool, argument }) {
      const text = String(argument || '').trim();
      // Walkthrough sheets start without these.
      state.stock = state.stock || { columns: ['Code', 'Old', 'Qty'], average: false };
      state.rules = state.rules || [];
      if (tool === 'databars') state.rules.push({ type: 'dataBar', range });
      else if (tool === 'clearrules') state.rules = state.rules.filter(r => !XQMission.cellsOfRange(r.range).some(ref => refs.includes(ref)));
      else if (tool === 'margins') state.page.margin = 0.25;
      else if (tool === 'note' && text && refs.length) state.comments[refs[0]] = text;
      else if (tool === 'delcolumn') {
        const index = first && first.col - 7;
        if (!(index >= 0 && index < state.stock.columns.length)) return;
        for (let r = 1; r <= 6; r++) for (let c = 7 + index; c < 7 + state.stock.columns.length; c++) move(state, at(c + 1, r), at(c, r));
        state.stock.columns.splice(index, 1);
      } else if (tool === 'totalavg') {
        const column = state.stock.columns.indexOf('Qty');
        if (column < 0 || state.stock.average) return;
        const values = [2, 3, 4, 5].map(r => Number((state.cells[at(7 + column, r)] || {}).v) || 0);
        state.cells.G6 = { v: 'Total' };
        state.cells[at(7 + column, 6)] = { v: values.reduce((a, b) => a + b, 0) / values.length };
        state.stock.average = true;
      } else if (tool === 'gotoname') state.selected = text.toLowerCase() === 'budget' ? 'E2:E4' : null;
    },
    book(state, sheet, book) {
      book.formats = { [sheet]: (state.rules || []).map(r => ({ type: r.type, ranges: [r.range] })) };
      const s = state.stock;
      if (s) book.tables.STOCK = { sheet, ref: `G1:${at(6 + s.columns.length, s.average ? 6 : 5)}`, columns: s.columns, totalsRows: s.average ? 1 : 0, totals: s.average ? { Qty: 'average' } : {} };
      book.view = { [sheet]: { ranges: state.selected ? [state.selected] : [] } };
    },
    classes(state, ref) {
      const p = F.parseCell(ref);
      const shade = (state.rules || []).find(r => XQMission.cellsOfRange(r.range).includes(ref));
      return [shade ? (shade.type === 'dataBar' ? 'has-bar' : 'has-scale') : '', inStock(state, p) ? (p.row === 1 ? 'head' : p.row % 2 === 0 ? 'band' : '') : '', state.selected === 'E2:E4' && p.col === 5 && p.row >= 2 && p.row <= 4 ? 'range' : ''].join(' ');
    },
    status: state => (state.stock ? banner(`Margins: ${(state.page || {}).margin ? 'Narrow' : 'Normal'} · Selected by name: ${state.selected ? 'Budget' : 'nothing'} · Total Row: ${state.stock.average ? 'average' : 'off'}`) : '')
  });
})();
