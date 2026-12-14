/* MISSION CONTENT: Check it before it goes out. All words, data and tasks live here. */
(function () {
  'use strict';

  const ROWS = 8;
  const ITEMS = ['Gadgit stand', 'Cable', 'Gadgit case', 'Charger', 'Gadgit strap', 'Speaker', 'Gadgit pouch', 'Mouse', 'Lamp', 'Webcam'];
  const FIRMS = ['Northwind', 'Bluebird', 'Harbor', 'Summit', 'Juniper', 'Copperfield', 'Lantern', 'Meadow'];
  const CITIES = ['Leeds', 'Porto', 'Austin', 'Cork', 'Lyon', 'Tucson', 'Bergen', 'Kyoto'];

  function generate(random) {
    // Four misspelled items, always, plus four others.
    const bad = ITEMS.filter(n => n.startsWith('Gadgit')), good = random.shuffle(ITEMS.filter(n => !n.startsWith('Gadgit'))).slice(0, ROWS - bad.length);
    return random.shuffle(bad.concat(good)).map(item => ({ item, jan: random.int(5, 60), feb: random.int(5, 60), mar: random.int(5, 60), trend: '' }));
  }

  // The second download: a small list of suppliers to bring into the workbook.
  function importFile(random) {
    const cities = random.shuffle(CITIES);
    const rows = [['Supplier', 'City', 'Days'], ...random.shuffle(FIRMS).slice(0, 5).map((f, i) => [f, cities[i], random.int(2, 20)])];
    return { name: 'suppliers.csv', text: rows.map(r => r.join(',')).join('\r\n') + '\r\n', rows };
  }

  const job = (top, prop, extra, op, text, hints, steps) => ({
    cells: { ['A' + (top + 1)]: { v: text, s: 'note' } },
    targets: [{ cell: 'A' + top, inspect: { prop, ...extra }, fix: [op] }],
    place: 'Log sheet',
    text, hints, steps
  });

  const replace = guided => ({ top }) => job(top, 'replace', {}, ['A1', 'replace', 'Gadgit, Gadget'],
    'Every "Gadgit" on the Log sheet is spelled wrong. Replace them all with "Gadget" in one go.',
    ['Do not edit the cells one at a time.', 'Press Ctrl+H, type Gadgit and Gadget, then Replace All.'],
    guided ? ['Press [[Ctrl]] + [[H]].', 'Find what: Gadgit. Replace with: Gadget.', 'Click Replace All.'] : undefined);

  const sparklines = guided => ({ top }) => job(top, 'sparklines', {}, [`E2:E${ROWS + 1}`, 'sparkline', `B2:D${ROWS + 1}`],
    'In the Trend column, draw a tiny line chart for each item, showing Jan to Mar.',
    ['A chart that lives inside a cell is called a sparkline.', `Select E2:E${ROWS + 1}, then Insert > Sparklines > Line, with data range B2:D${ROWS + 1}.`],
    guided ? [`Select E2 to E${ROWS + 1}.`, 'Insert > Sparklines > Line.', `Data range: B2:D${ROWS + 1}, then OK.`] : undefined);

  const split = guided => ({ top }) => job(top, 'split', {}, ['A5', 'split'],
    'Split the Log sheet window, so two parts of it can be scrolled on their own.',
    ['It is on the View tab, next to Freeze Panes.', 'Click a cell in the middle of the list, then View > Split.'],
    guided ? ['Click cell A5.', 'View > Split.'] : undefined);

  const zoom = percent => guided => ({ top }) => job(top, 'zoom', { value: percent }, ['A1', 'zoom', String(percent)],
    `Set the Log sheet's zoom to ${percent}%.`,
    ['Zoom changes how big the sheet looks, not the sheet.', `View > Zoom > type ${percent}.`],
    guided ? [`View > Zoom, choose Custom, type ${percent}.`] : undefined);

  const importCsv = guided => ({ top }) => job(top, 'import', {}, ['A1', 'importcsv'],
    'Download suppliers.csv (the button next to the workbook download) and bring its list into this workbook on a new sheet.',
    ['Do not copy and type. Excel reads the file for you.', 'Data > From Text/CSV, pick suppliers.csv, then Load.'],
    guided ? ['Download suppliers.csv from the game.', 'In Excel: Data > From Text/CSV.', 'Pick the file, then click Load.'] : undefined);

  const inspect = guided => ({ top }) => job(top, 'inspect', {}, ['A1', 'inspect'],
    'Before this file leaves the shop, remove the comments and the personal information hidden inside it.',
    ['Excel can search the file for hidden things and remove them.', 'File > Info > Check for Issues > Inspect Document. Remove Comments, and Document Properties and Personal Information. Leave the rest.'],
    guided ? ['Save first.', 'File > Info > Check for Issues > Inspect Document > Inspect.', 'Remove All next to Comments, and next to Document Properties and Personal Information only.'] : undefined);

  const goTo = guided => ({ top, random }) => {
    const cell = 'H' + random.int(30, 60);
    return job(top, 'goto', { cell }, ['A1', 'goto', cell],
      `Do this one LAST: jump straight to cell ${cell} on the Log sheet, leave it selected, and save.`,
      ['There is a box that takes you to any cell.', `Press F5 (or Ctrl+G), type ${cell}, press Enter, then Ctrl+S.`],
      guided ? [`Press [[F5]], type ${cell}, press [[Enter]].`, 'Press [[Ctrl]] + [[S]] without clicking anywhere else.'] : undefined);
  };

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'inspect',
    topic: 'Check before you send',
    icon: 'format',
    title: 'It leaves the building at five',
    exams: ['MO-210'],
    objective: 'MO-210 · Find and replace, sparklines, window views, importing text files, inspecting a workbook, Go To',
    checker: 'inspect',
    fileName: 'Before-sending',
    note: 'Do all the work in this workbook. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Nadia, Electronics shop',
      messages: [
        'Head office gets our stock log at five. Someone spelled Gadget wrong all the way down.',
        'They want little trend lines, the supplier list added, and no private notes left in the file.',
        'Make it fit to leave the building.'
      ],
      button: 'Show me how to check a file.'
    },

    lesson: [
      { title: 'Change them all', text: 'Find and Replace fixes every copy of a mistake at once.', formula: 'Ctrl + H' },
      { title: 'Charts in a cell', text: 'Sparklines draw a tiny trend inside one cell, one for each row.', formula: 'Insert > Sparklines' },
      { title: 'Your window', text: 'Split and Zoom change how you see the sheet. F5 jumps to any cell.' },
      { title: 'Bring data in', text: 'Data > From Text/CSV reads a text file into a sheet, so nothing is retyped.' },
      { title: 'Check what you send', text: 'Inspect Document finds comments, names and other hidden things before anyone else does. What it removes may not come back, so save a copy first.', formula: 'File > Info > Check for Issues' }
    ],

    data: {
      sheetName: 'Log',
      noFreeze: true,
      properties: { creator: 'Old Clerk' },
      comments: [{ cell: 'B2', text: 'Ask Bo about this number' }],
      columns: [
        { key: 'item', header: 'Item', width: 16 },
        { key: 'jan', header: 'Jan', width: 8 },
        { key: 'feb', header: 'Feb', width: 8 },
        { key: 'mar', header: 'Mar', width: 8 },
        { key: 'trend', header: 'Trend', width: 14 }
      ],
      generate,
      importFile
    },

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: seven checks, no clock',
      colWidths: [110],
      tasks: [
        { id: 'g1', title: 'Fix the spelling', demo: 'replace', build: replace(true) },
        { id: 'g2', title: 'Trend lines', demo: 'sparkline', build: sparklines(true) },
        { id: 'g3', title: 'Split the window', demo: 'split', build: split(true) },
        { id: 'g4', title: 'Zoom in', demo: 'zoom', build: zoom(150)(true) },
        { id: 'g5', title: 'Bring in the suppliers', demo: 'import', build: importCsv(true) },
        { id: 'g6', title: 'Nothing private', demo: 'inspect', build: inspect(true) },
        { id: 'g7', title: 'Jump to a cell', demo: 'goto', build: goTo(true) }
      ]
    },

    challenge: {
      timeLimit: 540,
      heading: 'Send it by five',
      sheetName: 'Send',
      sheetTitle: 'Get the stock log ready to send',
      colWidths: [110],
      tasks: [
        { id: 'c1', title: 'Bring in the suppliers', build: importCsv(false) },
        { id: 'c2', title: 'Fix the spelling', build: replace(false) },
        { id: 'c3', title: 'Trend lines', build: sparklines(false) },
        { id: 'c4', title: 'Zoom in', build: zoom(125)(false) },
        { id: 'c5', title: 'Split the window', build: split(false) },
        { id: 'c6', title: 'Nothing private', build: inspect(false) },
        { id: 'c7', title: 'Jump to a cell', build: goTo(false) }
      ]
    },

    reactions: {
      win: 'Nadia: "Clean, clear and nothing embarrassing inside. Sent."',
      late: 'Nadia: "Perfect. Head office had gone home."',
      fail: 'Nadia: "Not sending it yet. Look at this bit."'
    }
  });
})();
