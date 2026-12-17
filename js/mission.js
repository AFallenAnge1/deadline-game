/* Turns a level's content plus a random seed into a mission and its practice workbook. */
(function () {
  'use strict';

  function rng(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
    next.pick = list => list[Math.floor(next() * list.length)];
    next.shuffle = list => {
      const a2 = list.slice();
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    };
    return next;
  }

  // Excel stores dates as days since 1899-12-30.
  const excelDate = (y, m, d) => (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000;

  const cellsOfRange = ref => {
    const [a, b] = ref.split(':').map(XQFormula.parseCell);
    const out = [];
    for (let r = a.row; r <= (b || a).row; r++) for (let c = a.col; c <= (b || a).col; c++) out.push(XQFormula.numToCol(c) + r);
    return out;
  };

  // The cells an answer fills: one, or a block when the formula spills a list.
  const spillCells = t => !t.spill ? [t.cell] : cellsOfRange(t.cell + ':' + XQFormula.numToCol(XQFormula.parseCell(t.cell).col + t.spill[1] - 1) + (XQFormula.parseCell(t.cell).row + t.spill[0] - 1));

  function create(level, mode, seed) {
    const part = level[mode];
    const random = rng(seed);
    // Beginner missions have no separate sheet of records.
    const data = level.data;
    const rows = data ? data.generate(random, { excelDate }) : [];
    const columns = data ? data.columns : [];
    const taskSheet = part.sheetName;

    const cells = {
      A1: { v: part.sheetTitle, s: 'title' },
      A2: { v: level.note || 'Fill the yellow cells with formulas. Point at cells; don\'t type words or numbers into formulas. Save (Ctrl+S), then upload in the game.', s: 'note' }
    };
    const fixed = {};
    const tasks = [];
    let row = 4;

    part.tasks.forEach((task, index) => {
      const block = task.build({ top: row, rows, random, excelDate });
      cells['A' + row] = { v: `Task ${index + 1}: ${task.title}`, s: 'label' };
      for (const [ref, cell] of Object.entries(block.cells)) {
        cells[ref] = cell;
        fixed[ref] = cell.v;
      }
      // Formatting tasks point at cells that already hold data; formula tasks get empty yellow cells.
      for (const target of block.targets) if (!target.rule && !target.pivot && !target.chart && !target.look && !target.list && !target.page && !target.layout && !target.names && !target.tables2 && !target.charts2 && !target.inspect) for (const ref of spillCells(target)) cells[ref] = { s: target.format === 'number' ? 'answerNumber' : target.format === 'percent' ? 'answerPct' : target.format === 'date' ? 'answerDate' : 'answer' };
      // A task's wording can depend on the numbers and cells it was built with.
      tasks.push({ id: task.id, title: task.title, text: block.text || task.text, hints: block.hints || task.hints, steps: block.steps || task.steps, demo: task.demo, fromHints: block.fromHints, targets: block.targets, place: block.place });
      const used = [...Object.keys(block.cells), ...block.targets.flatMap(spillCells)].map(r => XQFormula.parseCell(r).row);
      row = Math.max(...used) + 2;
    });

    const dataCells = {};
    columns.forEach((col, i) => {
      const L = XQFormula.numToCol(i + 1);
      dataCells[L + 1] = { v: col.header, s: 'header' };
      rows.forEach((r, n) => { dataCells[L + (n + 2)] = { v: r[col.key], s: col.style || 'plain', ...(col.formula ? { f: col.formula(n + 2) } : {}) }; });
    });

    // Things the records sheet arrives with besides the records.
    const extraCells = (data && data.extraCells) || {};
    for (const [ref, v] of Object.entries(extraCells)) dataCells[ref] = { v, s: 'plain' };

    // A second download, for the missions that import a file.
    const extraFile = data && data.importFile ? data.importFile(random) : null;

    const mission = { extraCells, extraFile, dataSheet: data ? data.sheetName : null, taskSheet, columns, rows, fixed, tasks, checker: level.checker };
    const id = `${level.id}|${mode}|${seed}`;
    return {
      ...mission,
      taskCells: cells,
      id,
      fileName: `${level.fileName}-${mode}-${seed}.xlsx`,
      workbook: () => XQXlsxWrite.build({
        hiddenNames: { XQ_ID: id },
        properties: data && data.properties,
        names: data && data.names,
        sheets: [
          { name: taskSheet, cols: part.colWidths, cells },
          ...(data ? [{ name: data.sheetName, cols: data.widths || columns.map(c => c.width), cells: dataCells, freezeRow: !data.noFreeze, links: data.links, tables: data.tables, charts: data.charts, comments: data.comments, merges: data.merges, shaded: data.shaded }, ...(data.extraSheets || [])] : [])
        ]
      })
    };
  }

  // Read an upload and grade it against this mission.
  async function grade(level, mission, buffer) {
    const book = await XQXlsxRead.read(buffer);
    const id = (book.names.XQ_ID || '').replace(/^"|"$/g, '');
    if (!id) return { fatal: 'This isn\'t a mission workbook from this game. Download the workbook here, work in that file, and upload it.' };
    if (id !== mission.id) {
      const [lvl, mode] = id.split('|');
      const [wantLevel, wantMode] = mission.id.split('|');
      if (lvl !== wantLevel || mode !== wantMode) return { fatal: `That is the ${mode} workbook. Upload the ${wantMode} one (${mission.fileName}).` };
      return { fatal: `That workbook is from an earlier attempt. The numbers have changed: use ${mission.fileName}.` };
    }
    // The cells come back too, so Pip can explain a mistake on the player's own sheet.
    return { ...XQCheckers[level.checker].check(book, mission), book };
  }

  window.XQMission = { spillCells, create, grade, rng, excelDate, cellsOfRange };
})();
