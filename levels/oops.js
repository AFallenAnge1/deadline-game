/* MISSION CONTENT: Oops, fix it. Editing, deleting, copying and moving. All words, data and tasks live here. */
(function () {
  'use strict';

  const ITEMS = ['Mugs', 'Candles', 'Frames', 'Cushions', 'Vases', 'Baskets', 'Clocks', 'Rugs', 'Lamps', 'Trays'];
  const generate = random => random.shuffle(ITEMS).slice(0, 6).map(item => ({ item, units: random.int(3, 40), price: random.int(4, 30) }));

  // One small block beside the list for each job.
  const extraCells = {
    E1: 'Adress', E5: 'Contact', E6: 'Dana',
    G1: 'Notes', G2: 'TEST ENTRY',
    I1: 'Draft', I2: 'old 1', I3: 'old 2', I4: 'old 3',
    K1: 'Sizes', K2: 'Small', K3: 'Medium', K4: 'Large'
  };

  const job = (prop, fix, text, hints, steps) => guided => ({ top }) => ({
    cells: { ['A' + (top + 1)]: { v: text, s: 'note' } },
    targets: [{ cell: 'A' + top, inspect: { prop }, fix }],
    place: 'Stock sheet',
    text, hints, steps: guided ? steps : undefined
  });

  const fixWord = job('fixword', [['E1', 'retype', 'Address']],
    'E1 has a spelling mistake. Make it read: Address',
    ['You do not need to delete it first.', 'Double-click E1 (or press F2), fix the letters, then press Enter.'],
    ['Click E1.', 'Press [[F2]] and add the missing d.', 'Press [[Enter]].']);
  const eraseOne = job('eraseone', [['G2', 'erase']],
    'G2 holds a test entry that should not be there. Empty the cell. Keep the heading above it.',
    ['Empty the cell, do not remove it.', 'Click G2 and press Delete.'],
    ['Click G2.', 'Press [[Delete]].']);
  const eraseMany = job('erasemany', [['I2:I4', 'erase']],
    'The three old entries under Draft are finished with. Empty all three at once.',
    ['Select them all first.', 'Drag from I2 to I4, then press Delete.'],
    ['Drag from I2 down to I4.', 'Press [[Delete]].']);
  const copyBlock = job('copyblock', [['M1', 'copyfrom', 'K1:K4']],
    'The Sizes list in K1:K4 is needed twice. Put a copy at M1:M4 and leave the first one where it is.',
    ['Copying leaves the original alone.', 'Select K1:K4, press Ctrl+C, click M1, press Ctrl+V.'],
    ['Drag from K1 down to K4 and press [[Ctrl]] + [[C]].', 'Click M1.', 'Press [[Ctrl]] + [[V]].']);
  const moveBlock = job('moveblock', [['E8', 'movefrom', 'E5:E6']],
    'The contact details in E5:E6 are in the wrong place. Move them to E8:E9, leaving E5:E6 empty.',
    ['Moving takes them away from the old spot.', 'Select E5:E6, press Ctrl+X, click E8, press Ctrl+V.'],
    ['Drag from E5 down to E6 and press [[Ctrl]] + [[X]].', 'Click E8.', 'Press [[Ctrl]] + [[V]].']);

  const list = [
    ['fixword', 'Fix a spelling', fixWord], ['eraseone', 'Clear a mistake', eraseOne], ['erasemany', 'Clear several at once', eraseMany],
    ['copyblock', 'Copy a list', copyBlock], ['moveblock', 'Move the contact', moveBlock]
  ];

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'oops',
    topic: 'Fix, delete, copy and move',
    icon: 'table',
    title: 'Oops, fix it',
    exams: [],
    objective: 'Everyday Excel · Edit a cell, delete entries, copy and move a block',
    checker: 'oops',
    fileName: 'Oops-fix-it',
    note: 'Do all the work on the Stock sheet. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Omar, Homeware shop',
      messages: [
        'Everybody makes mistakes. Mine are all on one sheet.',
        'Please tidy them up. If you slip, Ctrl+Z takes it back.'
      ],
      button: 'Show me how to fix things.'
    },

    lesson: [
      { title: 'Change what is there', text: 'Typing over a cell replaces it. To change only part, press F2 or double-click the cell.', formula: 'F2, edit, Enter' },
      { title: 'Delete means empty', text: 'The Delete key empties the cells you selected. The cells stay where they are.' },
      { title: 'Take it back', text: 'Ctrl+Z undoes your last step. Press it again to go further back. Ctrl+Y puts it back.' },
      { title: 'Copy or move', text: 'Ctrl+C copies and leaves the original. Ctrl+X cuts, so the original goes when you paste. Ctrl+V pastes.', formula: 'Ctrl+C or Ctrl+X, then Ctrl+V' }
    ],

    data: {
      sheetName: 'Stock',
      noFreeze: true,
      columns: [
        { key: 'item', header: 'Item', width: 12 },
        { key: 'units', header: 'Units', width: 8 },
        { key: 'price', header: 'Price', width: 8 }
      ],
      widths: [12, 8, 8, 4, 14, 4, 13, 4, 9, 4, 10, 4, 10],
      extraCells,
      generate
    },

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: five fixes, no clock',
      colWidths: [110],
      tasks: list.map(([demo, title, build], i) => ({ id: 'g' + (i + 1), title, demo, build: build(true) }))
    },

    challenge: {
      timeLimit: 300,
      heading: 'Clean up the sheet',
      sheetName: 'Jobs',
      sheetTitle: 'Fix the stock sheet',
      colWidths: [110],
      tasks: [3, 0, 4, 2, 1].map((n, i) => ({ id: 'c' + (i + 1), title: list[n][1], build: list[n][2](false) }))
    },

    reactions: {
      win: 'Omar: "Clean as new. Thank you!"',
      late: 'Omar: "All fixed, if a bit slowly."',
      fail: 'Omar: "Nearly. One mistake is still there."'
    }
  });
})();
