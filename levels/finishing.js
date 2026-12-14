/* MISSION CONTENT: Finishing touches on a report. All words, data and tasks live here. */
(function () {
  'use strict';

  const ITEMS = ['Espresso', 'Latte', 'Mocha', 'Tea', 'Juice', 'Scone', 'Muffin', 'Bagel', 'Soup', 'Salad'];

  const generate = random => random.shuffle(ITEMS).slice(0, 6).map(item => ({ item, jan: random.int(20, 200), feb: random.int(20, 200) }));

  const extraCells = {
    E1: 'Budget', E2: 500, E3: 650, E4: 800,
    G1: 'Code', H1: 'Old', I1: 'Qty',
    G2: 'S-1', H2: 'x1', I2: 12, G3: 'S-2', H3: 'x2', I3: 30, G4: 'S-3', H4: 'x3', I4: 8, G5: 'S-4', H5: 'x4', I5: 22
  };

  const job = (prop, fix, text, hints, steps) => guided => ({ top }) => ({
    cells: { ['A' + (top + 1)]: { v: text, s: 'note' } },
    targets: [{ cell: 'A' + top, inspect: { prop }, fix }],
    place: 'Report sheet',
    text, hints, steps: guided ? steps : undefined
  });

  const databars = job('databars', [['C2:C7', 'databars']],
    'Draw data bars in the Feb numbers, C2:C7.',
    ['It is one of the built-in kinds of conditional formatting.', 'Select C2:C7 > Home > Conditional Formatting > Data Bars.'],
    ['Select C2 to C7.', 'Home > Conditional Formatting > Data Bars, pick one.']);
  const clearRules = job('clearrules', [['B2:B7', 'clearrules']],
    'Someone colored the Jan numbers with a conditional formatting rule. Remove that rule.',
    ['Clear Formats is not the same as clearing a rule.', 'Select B2:B7 > Conditional Formatting > Clear Rules > Clear Rules from Selected Cells.'],
    ['Select B2 to B7.', 'Home > Conditional Formatting > Clear Rules > from Selected Cells.']);
  const margins = job('margins', [['A1', 'margins']],
    'Give the Report sheet Narrow page margins.',
    ['Margins are on the Page Layout tab.', 'Page Layout > Margins > Narrow.'],
    ['On the Report sheet, open Page Layout.', 'Margins > Narrow.']);
  const note = job('note', [['C2', 'note', 'Checked']],
    'Add a note to cell C2 with the word Checked.',
    ['Notes are on the right-click menu.', 'Right-click C2 > New Note, type Checked, then click another cell.'],
    ['Right-click C2.', 'New Note, type Checked, click away.']);
  const delColumn = job('delcolumn', [['H2', 'delcolumn']],
    'Delete the Old column from the small table that starts at G1.',
    ['Delete a column of the table, not of the whole sheet.', 'Right-click a cell under Old > Delete > Table Columns.'],
    ['Right-click a cell under Old.', 'Delete > Table Columns.']);
  const average = job('totalavg', [['G2', 'totalavg']],
    'Give that table a Total Row that shows the average of Qty.',
    ['The total cell has its own little list.', 'Table Design > Total Row, then in the Qty total cell pick Average.'],
    ['Click in the table.', 'Table Design > tick Total Row.', 'Click the total under Qty, open its arrow, pick Average.']);
  const goTo = job('goto', [['A1', 'gotoname', 'Budget']],
    'Do this one LAST: jump to the range named Budget, leave it selected, and save.',
    ['A name takes you straight to its cells.', 'Press F5 (or use the Name Box), choose Budget, press Enter, then Ctrl+S.'],
    ['Press [[F5]], double-click Budget.', 'Press [[Ctrl]] + [[S]] without clicking anywhere else.']);

  const list = [
    ['databars', 'Bars in the numbers', databars], ['clearrules', 'Remove the coloring', clearRules], ['margins', 'Narrow margins', margins],
    ['note', 'Leave a note', note], ['delcolumn', 'Drop a table column', delColumn], ['totalavg', 'Average in the Total Row', average], ['goto', 'Jump to a name', goTo]
  ];

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'finishing',
    topic: 'Finishing touches',
    icon: 'format',
    title: 'The report before the meeting',
    exams: ['MO-210'],
    objective: 'MO-210 · Data bars, clearing rules, margins, notes, table columns and totals, going to named ranges, saving in other formats',
    checker: 'finishing',
    fileName: 'Meeting-report',
    note: 'Do all the work in this workbook. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Dee, Café manager',
      messages: [
        'The owners meet in an hour and my report still looks half done.',
        'Bars here, no color there, smaller margins, and a note so they know it was checked.'
      ],
      button: 'Show me the finishing touches.'
    },

    lesson: [
      { title: 'Rules on and off', text: 'Conditional formatting colors cells by their values. Clear Rules takes it away again.', formula: 'Home > Conditional Formatting' },
      { title: 'On paper', text: 'Margins decide how much white edge a page has.', formula: 'Page Layout > Margins' },
      { title: 'Go by name', text: 'Press F5 and pick a name to jump to it, even on another sheet.' },
      { title: 'Save it another way', text: 'File > Save As (or Export) makes a PDF for reading, or a CSV of one sheet for other programs. Keep your .xlsx too.' },
      { title: 'Two the game cannot check', text: 'Data > From Web imports a table from a web address. The Quick Access Toolbar is the row of small buttons at the top: File > Options > Quick Access Toolbar adds or removes them. Try both in real Excel before the exam.' }
    ],

    data: {
      sheetName: 'Report',
      noFreeze: true,
      columns: [
        { key: 'item', header: 'Item', width: 14 },
        { key: 'jan', header: 'Jan', width: 9 },
        { key: 'feb', header: 'Feb', width: 9 }
      ],
      widths: [14, 9, 9, 6, 9, 6, 9, 9, 9],
      shaded: ['B2:B7'],
      tables: [{ name: 'Stock', ref: 'G1:I5', columns: ['Code', 'Old', 'Qty'] }],
      names: { Budget: "'Report'!$E$2:$E$4" },
      extraCells,
      generate
    },

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: seven touches, no clock',
      colWidths: [110],
      tasks: list.map(([demo, title, build], i) => ({ id: 'g' + (i + 1), title, demo, build: build(true) }))
    },

    challenge: {
      timeLimit: 480,
      heading: 'Ready for the meeting',
      sheetName: 'Jobs',
      sheetTitle: 'Finish the report',
      colWidths: [110],
      tasks: [2, 0, 4, 5, 1, 3, 6].map((n, i) => ({ id: 'c' + (i + 1), title: list[n][1], build: list[n][2](false) }))
    },

    reactions: {
      win: 'Dee: "That looks like someone meant it. Into the meeting!"',
      late: 'Dee: "Right, but they started without it."',
      fail: 'Dee: "Close. One touch is still missing."'
    }
  });
})();
