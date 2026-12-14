/* MISSION CONTENT: Rows, cells and layout. All words, data and tasks live here. */
(function () {
  'use strict';

  const ITEMS = ['Hex bolts', 'Wall plugs', 'Wood glue', 'Sandpaper', 'Paint rollers', 'Masking tape', 'Cable ties', 'Drill bits', 'Door hinges', 'Work gloves'];
  const NOTES = ['Order again before the end of the month', 'Kept on the top shelf behind the counter', 'Supplier changes the box size in spring', 'Sells fastest on Saturday mornings', 'Check the seal before putting on display'];

  function generate(random) {
    return random.shuffle(ITEMS).slice(0, 8).map((item, i) => {
      const units = random.int(2, 40), price = random.int(4, 60) / 4;
      return { item, units, old: 'X-' + random.int(100, 999), price, total: Math.round(units * price * 100) / 100, stock: 'Yes', notes: random.pick(NOTES) };
    });
  }

  // One job on the Stock sheet. Cells are named by their heading, because rows and columns move.
  const job = (top, prop, op, text, hints, steps) => ({
    cells: { ['A' + (top + 1)]: { v: text, s: 'note' } },
    targets: [{ cell: 'A' + top, layout: { prop }, fix: [op] }],
    place: 'Stock sheet',
    text, hints, steps
  });

  const make = (prop, op, text, hints, steps) => guided => ({ top }) => job(top, prop, op, text, hints, guided ? steps : undefined);

  const insertRow = make('insertrow', ['A1', 'insertrow'],
    'On the Stock sheet, insert one empty row above the headings, to leave room for a title.',
    ['Do not move cells by hand. Excel can make room.', 'Right-click row number 1, then Insert.'],
    ['Open the Stock sheet at the bottom.', 'Right-click the row number 1.', 'Click Insert.']);

  const deleteColumn = make('delcol', ['@col:Old code', 'delcol'],
    'Delete the whole Old code column. Nobody uses it any more.',
    ['Emptying the cells leaves a gap. Remove the column itself.', 'Right-click the letter above Old code, then Delete.'],
    ['Right-click the column letter above Old code.', 'Click Delete.']);

  const insertColumn = make('inscol', ['@after:Item', 'insertcol'],
    'Insert an empty column just to the right of Item, ready for shelf numbers.',
    ['New columns appear to the LEFT of the one you right-click.', 'Right-click the letter of the column after Item, then Insert.'],
    ['Right-click the column letter just after Item.', 'Click Insert.']);

  const rowHeight = make('rowheight', ['@head', 'rowheight', '30'],
    'Make the heading row taller: set its row height to 30.',
    ['Row height has its own box, under Format on the Home tab.', 'Right-click the heading row\'s number > Row Height > 30.'],
    ['Right-click the row number of the headings.', 'Choose Row Height.', 'Type 30 and press OK.']);

  const wrap = make('wrap', ['@Notes', 'wrap'],
    'The notes run off the screen. Wrap the text in the Notes column.',
    ['Do not split the sentence into two cells.', 'Select the notes, then Home > Wrap Text.'],
    ['Select the cells under Notes.', 'On the Home tab, click Wrap Text.']);

  const indent = make('indent', ['@Item', 'indent'],
    'Indent the item names by one step.',
    ['Do not type spaces in front of the names.', 'Select the names, then Home > Increase Indent.'],
    ['Select the cells under Item.', 'On the Home tab, click Increase Indent.']);

  const angle = make('angle', ['@head', 'angle'],
    'Tilt the headings: angle their text.',
    ['The button is next to the alignment buttons on the Home tab.', 'Select the headings, then Home > Orientation > Angle Counterclockwise.'],
    ['Select all the headings.', 'Home > Orientation > Angle Counterclockwise.']);

  const goodStyle = make('style', ['@In stock', 'cellstyle', 'Good'],
    'Give the cells under In stock the built-in cell style called Good.',
    ['Excel has ready-made looks with names. Picking a green fill yourself is not the same.', 'Select the cells, then Home > Cell Styles > Good.'],
    ['Select the cells under In stock.', 'On the Home tab, click Cell Styles.', 'Pick Good.']);

  const clear = make('clear', ['@Units', 'clearfmt'],
    'Someone painted the Units numbers. Clear the formatting and keep the numbers.',
    ['There is one button that strips looks and leaves values.', 'Select the numbers, then Home > Clear > Clear Formats.'],
    ['Select the cells under Units.', 'On the Home tab, click Clear (the eraser).', 'Choose Clear Formats.']);

  const values = make('values', ['@Total', 'pastevalues'],
    'The supplier must not see the formulas. Turn the Total column into plain numbers.',
    ['Copy the totals, then paste something other than the formulas.', 'Select the totals, Ctrl+C, then Home > Paste > Paste Values, onto the same cells.'],
    ['Select the cells under Total and press [[Ctrl]] + [[C]].', 'Home > Paste arrow > Values.']);

  window.XQ_LEVELS = window.XQ_LEVELS || [];
  window.XQ_LEVELS.push({
    id: 'layout',
    topic: 'Rows, cells and layout',
    icon: 'format',
    title: 'The stock list is a squeeze',
    exams: ['MO-210'],
    objective: 'MO-210 · Insert and delete, wrap text, alignment, row height, cell styles, clear formats, paste special',
    checker: 'layout',
    fileName: 'Rows-and-layout',
    note: 'Do all the work on the Stock sheet. Save (Ctrl+S), then upload in the game.',

    story: {
      from: 'Omar, Hardware shop',
      messages: [
        'This stock list is going to the supplier and it looks like a drawer of loose screws.',
        'There is no room for a title, notes run off the edge and someone went wild with paint.',
        'Sort out the rows and cells for me. Do not retype a thing.'
      ],
      button: 'Show me how to reshape a sheet.'
    },

    lesson: [
      { title: 'Rows and columns move', text: 'Right-click a row number or column letter to Insert or Delete. Excel shifts everything else along for you.' },
      { title: 'Fit the words', text: 'Wrap Text keeps a long note inside its cell. Indent and Orientation change how text sits. Row Height sets how tall a row is.', formula: 'Home > Wrap Text, Orientation, Format' },
      { title: 'Named looks', text: 'Cell Styles are ready-made looks with names, such as Good, Bad and Heading 2.', formula: 'Home > Cell Styles' },
      { title: 'Wipe the looks', text: 'Clear Formats removes colour and bold but keeps every value. It removes number formats too, so money loses its $ and a date turns into a plain number.', formula: 'Home > Clear > Clear Formats' },
      { title: 'Paste Values', text: 'Copy a formula and paste it as a value: the number stays, the formula is gone.', formula: 'Ctrl+C, then Paste > Values' }
    ],

    data: {
      sheetName: 'Stock',
      noFreeze: true,
      columns: [
        { key: 'item', header: 'Item', width: 16 },
        { key: 'units', header: 'Units', width: 9, style: 'header' },
        { key: 'old', header: 'Old code', width: 11 },
        { key: 'price', header: 'Price', width: 10, style: 'money' },
        { key: 'total', header: 'Total', width: 11, style: 'money', formula: row => `B${row}*D${row}` },
        { key: 'stock', header: 'In stock', width: 10 },
        { key: 'notes', header: 'Notes', width: 20 }
      ],
      generate
    },

    guided: {
      sheetName: 'Warm-up',
      sheetTitle: 'Warm-up: ten jobs on the Stock sheet, no clock',
      colWidths: [100],
      tasks: [
        { id: 'g1', title: 'Room for a title', demo: 'insertrow', build: insertRow(true) },
        { id: 'g2', title: 'Remove a column', demo: 'delcol', build: deleteColumn(true) },
        { id: 'g3', title: 'A new column', demo: 'inscol', build: insertColumn(true) },
        { id: 'g4', title: 'Taller headings', demo: 'rowheight', build: rowHeight(true) },
        { id: 'g5', title: 'Wrap the notes', demo: 'wrap', build: wrap(true) },
        { id: 'g6', title: 'Indent the names', demo: 'indent', build: indent(true) },
        { id: 'g7', title: 'Angle the headings', demo: 'angle', build: angle(true) },
        { id: 'g8', title: 'A named look', demo: 'style', build: goodStyle(true) },
        { id: 'g9', title: 'Wipe the paint', demo: 'clear', build: clear(true) },
        { id: 'g10', title: 'Numbers, not formulas', demo: 'values', build: values(true) }
      ]
    },

    challenge: {
      timeLimit: 540,
      heading: 'Send it to the supplier',
      sheetName: 'Supplier',
      sheetTitle: 'Get the Stock sheet ready to send',
      colWidths: [100],
      tasks: [
        { id: 'c1', title: 'Numbers, not formulas', build: values(false) },
        { id: 'c2', title: 'Remove a column', build: deleteColumn(false) },
        { id: 'c3', title: 'Wipe the paint', build: clear(false) },
        { id: 'c4', title: 'Wrap the notes', build: wrap(false) },
        { id: 'c5', title: 'A named look', build: goodStyle(false) },
        { id: 'c6', title: 'Indent the names', build: indent(false) },
        { id: 'c7', title: 'Angle the headings', build: angle(false) },
        { id: 'c8', title: 'Room for a title', build: insertRow(false) },
        { id: 'c9', title: 'A new column', build: insertColumn(false) },
        { id: 'c10', title: 'Taller headings', build: rowHeight(false) }
      ]
    },

    reactions: {
      win: 'Omar: "Tidy, roomy and not a formula in sight. It goes out tonight."',
      late: 'Omar: "Just how I wanted it. The supplier can have it in the morning."',
      fail: 'Omar: "Closer. This bit still is not right."'
    }
  });
})();
