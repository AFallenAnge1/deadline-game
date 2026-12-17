/* MISSION CONTENT: Move, fill and tidy cells. All words, data and tasks live here. */
(function () {
  'use strict';

  const ITEMS = ['Mugs', 'Candles', 'Frames', 'Cushions', 'Vases', 'Baskets', 'Clocks', 'Rugs', 'Lamps', 'Trays'];

  const generate = random => random.shuffle(ITEMS).slice(0, 6).map(item => ({ item, units: random.int(3, 40), price: random.int(4, 30) }));

  // Small blocks beside the list, one for each job.
  const extraCells = {
    E1: 'Jan',
    E3: 'North', F3: 'South', G3: 'East', E4: 10, F4: 20, G4: 30,
    H6: 'Day', I6: 'Shift', J6: 'Staff',
    E10: 'Weekly rota',
    A11: 'Signed off by:',
    L1: 'Codes', L2: 'K-1', L3: 'K-2', L4: 'K-4', L5: 'K-5',
    M1: 'Tags', M2: 'T-1', M3: 'T-2', M4: 'T-2', M5: 'T-3', M6: 'T-4'
  };

  const other = (name, a, b) => ({ name, cols: [14, 10], cells: { A1: { v: name + ' sales' }, A2: { v: a, s: 'plain' }, A3: { v: b, s: 'plain' } } });

  const job = (prop, fix, text, hints, steps) => guided => ({ top }) => ({
    cells: { ['A' + (top + 1)]: { v: text, s: 'note' } },
    targets: [{ cell: 'A' + top, inspect: { prop }, fix }],
    place: 'Stock sheet',
    text, hints, steps: guided ? steps : undefined
  });

  const transpose = job('transpose', [['E6', 'transpose', 'E3:G4']],
    'Turn the block in E3:G4 on its side: copy it and paste it transposed, starting at E6.',
    ['Paste Special can swap rows and columns.', 'Copy E3:G4, click E6, then Home > Paste > Transpose.'],
    ['Select E3 to G4 and press [[Ctrl]] + [[C]].', 'Click E6.', 'Home > Paste, then the Transpose button.']);
  const autofill = job('autofill', [['E1:J1', 'autofill']],
    'E1 says Jan. Fill the months across to June without typing them.',
    ['Excel knows the order of the months.', 'Click E1 and drag the fill handle right to J1.'],
    ['Click E1.', 'Drag the small square at its bottom corner right, to J1.']);
  const insertRows = job('insertrows', [['A11:A12', 'insertrows']],
    'Insert two empty rows, both at once, above "Signed off by:".',
    ['Select two rows and Excel inserts two.', 'Drag over row numbers 11 and 12, right-click > Insert.'],
    ['Drag down the row numbers 11 and 12.', 'Right-click them, then Insert.']);
  const insertCells = job('insertcells', [['L4', 'insertcells'], ['L4', 'typevalue', 'K-3']],
    'Code K-3 is missing from the Codes list in column L. Insert one cell (not a row) where it belongs and type it.',
    ['Only column L should move.', 'Right-click L4 > Insert, choose Shift cells down, OK. Then type K-3.'],
    ['Click L4.', 'Right-click > Insert, choose Shift cells down, then OK.', 'Type K-3 and press [[Enter]].']);
  const deleteCells = job('deletecells', [['M4', 'deletecells']],
    'Tag T-2 is listed twice in column M. Delete the extra cell (not the row) so the tags below move up.',
    ['Only column M should move.', 'Right-click M4 > Delete, choose Shift cells up, OK.'],
    ['Click M4.', 'Right-click > Delete, choose Shift cells up, then OK.']);
  const painter = job('painter', [['H6:J6', 'painter', 'A1']],
    'Make the headings in H6:J6 look like the headings at the top of the sheet, by copying the look, not by picking colors.',
    ['There is a paintbrush on the Home tab.', 'Click A1, press Format Painter, then drag over H6:J6.'],
    ['Click A1.', 'Home > Format Painter.', 'Drag across H6 to J6.']);
  const unmerge = job('unmerge', [['E10', 'unmerge']],
    'The title "Weekly rota" in E10 was merged across three cells. Unmerge it.',
    ['The button that merges also unmerges.', 'Click E10, then Home > Merge & Center.'],
    ['Click the merged title.', 'Home > Merge & Center, to switch it off.']);
  const width = job('width', [['A1', 'colwidth', '20']],
    'Set the width of column A to 20.',
    ['Width belongs to the whole column.', 'Right-click the letter A > Column Width > 20.'],
    ['Right-click the column letter A.', 'Column Width, type 20, OK.']);
  const group = job('group', [['A1', 'groupbold']],
    'Make A1 bold on both the North sheet and the South sheet, in one go.',
    ['Group the two sheets first, then format once.', 'Click the North tab, Shift+click South, press Ctrl+B, then click another tab to ungroup.'],
    ['Click the North tab.', 'Hold [[Shift]] and click the South tab.', 'Click A1 and press [[Ctrl]] + [[B]].', 'Click the Stock tab to ungroup.']);

  const list = [
    ['transpose', 'Turn a block', transpose], ['autofill', 'Fill the months', autofill], ['insertrows', 'Two rows at once', insertRows],
    ['insertcells', 'A missing code', insertCells], ['deletecells', 'A double tag', deleteCells], ['painter', 'Copy the look', painter],
    ['unmerge', 'Unmerge the title', unmerge], ['width', 'A wider column', width], ['group', 'Two sheets at once', group]
  ];

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'moving',
    topic: 'Move, fill and tidy cells',
    icon: 'table',
    title: 'Shuffle the stock sheet',
    exams: ['MO-210'],
    objective: 'MO-210 · Special paste, Auto Fill, insert and delete cells and rows, Format Painter, unmerge, column width, grouped sheets',
    checker: 'moving',
    fileName: 'Stock-shuffle',
    note: 'Do all the work in this workbook. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Omar, Homeware shop',
      messages: [
        'My stock sheet grew sideways, upside down and in the wrong order.',
        'Please move things where they belong without retyping any of it.'
      ],
      button: 'Show me how to move things.'
    },

    lesson: [
      { title: 'Paste it your way', text: 'Paste Special pastes just the values, or turns rows into columns.', formula: 'Home > Paste > Transpose' },
      { title: 'Let Excel fill', text: 'Drag the fill handle to carry on months, days or numbers.' },
      { title: 'Cells, not just rows', text: 'You can insert or delete single cells and choose which way the others move.', formula: 'Right-click > Insert or Delete' },
      { title: 'Copy a look', text: 'Format Painter copies the formatting of one cell onto others.' },
      { title: 'Many sheets at once', text: 'Shift+click sheet tabs to group them. What you format on one happens on all.' }
    ],

    data: {
      sheetName: 'Stock',
      noFreeze: true,
      columns: [
        { key: 'item', header: 'Item', width: 12 },
        { key: 'units', header: 'Units', width: 8 },
        { key: 'price', header: 'Price', width: 8 }
      ],
      widths: [12, 8, 8, 8, 9, 9, 9, 9, 9, 9, 8, 9, 9],
      merges: ['E10:G10'],
      extraSheets: [other('North', 120, 140), other('South', 90, 110)],
      extraCells,
      generate
    },

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: nine jobs, no clock',
      colWidths: [110],
      tasks: list.map(([demo, title, build], i) => ({ id: 'g' + (i + 1), title, demo, build: build(true) }))
    },

    challenge: {
      timeLimit: 600,
      heading: 'Put it all in its place',
      sheetName: 'Jobs',
      sheetTitle: 'Tidy up the stock sheet',
      colWidths: [110],
      tasks: [6, 0, 1, 3, 4, 2, 5, 7, 8].map((n, i) => ({ id: 'c' + (i + 1), title: list[n][1], build: list[n][2](false) }))
    },

    reactions: {
      win: 'Omar: "Everything is where my eyes expect it. Thank you!"',
      late: 'Omar: "All correct. The shop had opened, but I will live."',
      fail: 'Omar: "Nearly. Something is still out of place."'
    }
  });
})();
